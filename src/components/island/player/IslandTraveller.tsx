"use client";

import type { PierFrame } from "@/lib/island/world/pier-shot";
import { glideAxis, shortestTurn } from "@/lib/island/game/movement";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

type Locomotion = "idle" | "walk" | "run" | "stairs";
type Gesture = "sit" | "wave";
type ActionResult = "completed" | "interrupted" | "skipped";

export type TravellerStatus =
  | { state: "loading" }
  | { state: "ready" }
  | { state: "error"; error: Error };

export interface TravellerMove {
  /** Positions and direction are in the traveller group's parent coordinates. */
  current: THREE.Vector3;
  proposed: THREE.Vector3;
  direction: THREE.Vector3;
  delta: number;
  running: boolean;
}

export interface IslandTravellerProps {
  /** A publicly served URL; the source GLB is deliberately not imported or copied. */
  modelUrl: string;
  enabled?: boolean;
  /** Screen-door fade for close camera shots, sampled without re-rendering React. */
  visibility?: () => number;
  /** Sample a reversible walk-to-seat pose without moving the collision body. */
  seat?: RefObject<PierFrame>;
  reducedMotion?: boolean;
  initialPosition?: [number, number, number];
  /** Rotation of the model's forward direction relative to +Z, in radians. */
  modelYawOffset?: number;
  targetHeight?: number;
  touchInput?: RefObject<{ x: number; z: number }>;
  transformDirection?: (direction: THREE.Vector3) => THREE.Vector3;
  walkSpeed?: number;
  runSpeed?: number;
  /**
   * Resolve a proposed step against the world. Return the accepted parent-space
   * position and optionally choose the locomotion clip, e.g. "stairs". The
   * stairs clip plays once and holds its end until locomotion changes.
   * Without this callback there is no collision, gravity, or ground snapping.
   */
  resolveMovement?: (move: TravellerMove) => {
    position: THREE.Vector3;
    locomotion?: "walk" | "run" | "stairs";
  };
  /** Supply a new key to request a gesture again. Clearing the action or walking releases the pose. */
  action?: { name: Gesture; key: string | number; yaw?: number } | null;
  onActionEnd?: (name: Gesture, result: ActionResult) => void;
  onStatus?: (status: TravellerStatus) => void;
  /** Move the traveller to a new spot (fast travel). Supply a new key for each jump. */
  teleport?: { key: number; position: [number, number, number] } | null;
  /** Called after accepted movement; avoid driving React state here each frame. */
  onMove?: (position: THREE.Vector3) => void;
}

const CLIPS: Record<Locomotion | Gesture, string> = {
  idle: "idle.001",
  walk: "walk.001",
  run: "run.001",
  stairs: "run_upstairs.001",
  sit: "sit.001",
  wave: "wave_goodbye_01.001",
};

const KEYS = new Set([
  "KeyW", "KeyA", "KeyS", "KeyD",
  "ArrowUp", "ArrowLeft", "ArrowDown", "ArrowRight",
  "ShiftLeft", "ShiftRight",
]);

function interactive(target: EventTarget | null): boolean {
  return target instanceof Element && !!target.closest(
    "input, textarea, select, button, a, [contenteditable]:not([contenteditable='false']), [role='textbox'], [role='button'], [role='slider']",
  );
}

function disposeGLTF(gltf: GLTF) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  const skeletons = new Set<THREE.Skeleton>();
  const images = new Set<{ close: () => void }>();
  gltf.scenes.forEach((scene) => scene.traverse((object) => {
    const mesh = object as THREE.Mesh;
    if (mesh.isMesh) {
      geometries.add(mesh.geometry);
      (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((material) => materials.add(material));
    }
    if ((object as THREE.SkinnedMesh).isSkinnedMesh) skeletons.add((object as THREE.SkinnedMesh).skeleton);
  }));
  materials.forEach((material) => {
    Object.values(material).forEach((value) => {
      if (value && (value as THREE.Texture).isTexture) textures.add(value as THREE.Texture);
    });
    material.dispose();
  });
  textures.forEach((texture) => {
    const image = texture.source?.data as { close?: () => void } | undefined;
    if (image && typeof image.close === "function") images.add(image as { close: () => void });
    texture.dispose();
  });
  images.forEach((image) => image.close());
  geometries.forEach((geometry) => geometry.dispose());
  skeletons.forEach((skeleton) => skeleton.dispose());
}

function validateGLTF(gltf: GLTF, failedUrls: string[]) {
  if (failedUrls.length) throw new Error("A traveller model resource or texture failed to load.");
  let skinned = false;
  let textured = false;
  gltf.scene.traverse((object) => {
    if ((object as THREE.SkinnedMesh).isSkinnedMesh) skinned = true;
    const mesh = object as THREE.Mesh;
    if (!mesh.isMesh) return;
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    if (materials.some((material) => (material as THREE.MeshStandardMaterial).map)) textured = true;
  });
  if (!skinned) throw new Error("The traveller model has no skinned mesh.");
  if (!textured) throw new Error("The traveller model is missing its base-color texture.");
  const missing = Object.values(CLIPS).filter((name) =>
    !gltf.animations.some((clip) => clip.name === name && clip.duration > 0 && clip.tracks.length > 0),
  );
  if (missing.length) throw new Error(`The traveller model is missing animation clips: ${missing.join(", ")}.`);
}

interface LoadedModel {
  url: string;
  gltf: GLTF;
  mixer: THREE.AnimationMixer;
  head?: THREE.Object3D;
  actions: Record<Locomotion | Gesture, THREE.AnimationAction>;
  scale: number;
}

/**
 * Renders inside an R3F Canvas. Keyboard movement uses parent-space X/Z axes
 * (W/up is -Z); the caller owns camera, touch UI, collision and accessibility UI.
 */
export function IslandTraveller(props: IslandTravellerProps) {
  return <TravellerInstance key={props.modelUrl} {...props} />;
}

function TravellerInstance({
  modelUrl,
  enabled = true,
  visibility,
  seat,
  reducedMotion = false,
  initialPosition = [0, 0, 0],
  modelYawOffset = 0,
  targetHeight,
  touchInput,
  transformDirection,
  walkSpeed = 1.4,
  runSpeed = 2.8,
  resolveMovement,
  action,
  onActionEnd,
  onStatus,
  teleport,
  onMove,
}: IslandTravellerProps) {
  const root = useRef<THREE.Group>(null);
  const [coverage] = useState(() => new THREE.Uniform(1));
  const shadow = useRef<THREE.ShaderMaterial>(null);
  const seatYaw = useRef<number | null>(null);
  const [headPose] = useState(() => new THREE.Quaternion());
  const stride = useRef({ speed: 0, yaw: Math.PI, lean: 0, vx: 0, vz: 0 });
  const facing = useRef<THREE.Group>(null);
  const [loaded, setLoaded] = useState<LoadedModel | null>(null);
  const callbacks = useRef({ onStatus, onActionEnd, onMove });
  const keys = useRef(new Set<string>());
  const currentAnimation = useRef<Locomotion | Gesture | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const gestureFinished = useRef(false);
  const consumedAction = useRef<string | number | null>(null);
  const consumedTeleport = useRef<number | null>(null);
  const [startPosition] = useState(initialPosition);

  useEffect(() => {
    callbacks.current = { onStatus, onActionEnd, onMove };
  }, [onStatus, onActionEnd, onMove]);

  useEffect(() => {
    let cancelled = false;
    let owned: LoadedModel | undefined;
    const failures: string[] = [];
    const manager = new THREE.LoadingManager();
    manager.onError = (url) => { failures.push(url); };
    callbacks.current.onStatus?.({ state: "loading" });
    currentAnimation.current = null;
    gesture.current = null;
    gestureFinished.current = false;
    consumedAction.current = null;
    new GLTFLoader(manager).load(modelUrl, (gltf) => {
      if (cancelled) {
        disposeGLTF(gltf);
        return;
      }
      try {
        validateGLTF(gltf, failures);
        const bounds = new THREE.Box3().setFromObject(gltf.scene);
        const size = bounds.getSize(new THREE.Vector3());
        if (bounds.isEmpty() || !Number.isFinite(size.y) || size.y <= 0) throw new Error("The traveller model has invalid bounds.");
        const center = bounds.getCenter(new THREE.Vector3());
        if (targetHeight !== undefined) gltf.scene.position.set(-center.x, -bounds.min.y, -center.z);
        gltf.scene.traverse(child => {
          if (!(child instanceof THREE.Mesh)) return;
          child.receiveShadow = true;
          // A soft rim separates the traveller's silhouette from the darker foliage.
          for (const material of [child.material].flat()) {
            if (!(material instanceof THREE.MeshStandardMaterial)) continue;
            material.onBeforeCompile = shader => {
              // A single threshold per pixel keeps the hair, skin and clothes
              // occluding each other throughout the dissolve.
              shader.uniforms.coverage = coverage;
              shader.fragmentShader = "uniform float coverage;\n" + shader.fragmentShader.replace("#include <opaque_fragment>", `
                if (coverage < 1. && fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .005837)))) >= coverage) discard;
                float rim = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 3.);
                outgoingLight += vec3(.16, .29, .43) * rim * smoothstep(-.5, .75, normal.y);
                #include <opaque_fragment>`);
            };
          }
        });
        const mixer = new THREE.AnimationMixer(gltf.scene);
        const actions = {} as Record<Locomotion | Gesture, THREE.AnimationAction>;
        for (const name of Object.keys(CLIPS) as (Locomotion | Gesture)[]) {
          const clip = gltf.animations.find((item) => item.name === CLIPS[name])!;
          actions[name] = mixer.clipAction(clip);
          if (name === "sit" || name === "wave" || name === "stairs") {
            actions[name].setLoop(THREE.LoopOnce, 1);
            actions[name].clampWhenFinished = true;
          }
        }
        mixer.addEventListener("finished", (event) => {
          const active = gesture.current;
          if (!active || event.action !== actions[active]) return;
          gestureFinished.current = true;
          callbacks.current.onActionEnd?.(active, "completed");
          if (active === "wave") gesture.current = null;
        });
        const head = gltf.scene.getObjectByName("mixamorigHead");
        owned = { url: modelUrl, gltf, mixer, head, actions, scale: targetHeight === undefined ? 1 : targetHeight / size.y };
        setLoaded(owned);
        callbacks.current.onStatus?.({ state: "ready" });
      } catch (error) {
        disposeGLTF(gltf);
        callbacks.current.onStatus?.({ state: "error", error: error instanceof Error ? error : new Error(String(error)) });
      }
    }, undefined, (error) => {
      if (!cancelled) {
        callbacks.current.onStatus?.({ state: "error", error: error instanceof Error ? error : new Error(String(error)) });
      }
    });
    return () => {
      cancelled = true;
      if (owned) {
        owned.mixer.stopAllAction();
        owned.mixer.uncacheRoot(owned.gltf.scene);
        disposeGLTF(owned.gltf);
      }
    };
  }, [modelUrl, targetHeight, coverage]);

  useEffect(() => {
    const held = keys.current;
    const velocity = stride.current;
    const reset = () => {
      held.clear();
      velocity.vx = velocity.vz = 0;
    };
    if (!enabled || !loaded || loaded.url !== modelUrl) {
      reset();
      return;
    }
    const down = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey
        || !(event.target instanceof Element && event.target.closest("[data-island-controls]")) || interactive(document.activeElement)) {
        reset();
        return;
      }
      if (!KEYS.has(event.code)) return;
      held.add(event.code);
      if (!event.code.startsWith("Shift")) event.preventDefault();
    };
    const up = (event: KeyboardEvent) => { held.delete(event.code); };
    const focus = (event: FocusEvent) => { if (interactive(event.target)) reset(); };
    const visibility = () => { if (document.hidden) reset(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", reset);
    document.addEventListener("focusin", focus);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      reset();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", reset);
      document.removeEventListener("focusin", focus);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [enabled, loaded, modelUrl]);

  useFrame((_, elapsed) => {
    if (!root.current || !facing.current || !loaded || loaded.url !== modelUrl) return;
    coverage.value = visibility?.() ?? 1;
    if (shadow.current) shadow.current.uniforms.coverage.value = coverage.value;
    root.current.visible = coverage.value > 0;
    const dt = Math.min(Math.max(elapsed, 0), 0.05);
    if (teleport && teleport.key !== consumedTeleport.current) {
      consumedTeleport.current = teleport.key;
      stride.current.vx = stride.current.vz = stride.current.speed = stride.current.lean = 0;
      root.current.position.set(...teleport.position);
      callbacks.current.onMove?.(root.current.position.clone());
    }
    // Remove the previous frame's additive look before sampling the baked clip.
    if (seatYaw.current !== null) loaded.head?.quaternion.copy(headPose);
    if (seat) {
      const { position, step, sit, progress } = seat.current;
      const { idle, walk, sit: seated } = loaded.actions;
      if (seatYaw.current === null) {
        seatYaw.current = facing.current.rotation.y;
        stride.current.speed = stride.current.lean = stride.current.vx = stride.current.vz = 0;
        loaded.mixer.stopAllAction();
        idle.reset().play();
        walk.reset().play().paused = true;
        seated.reset().play().paused = true;
      }
      const body = facing.current;
      body.position.subVectors(position, root.current.position);
      const direction = Math.atan2(body.position.x, body.position.z);
      const approach = seatYaw.current + shortestTurn(direction + modelYawOffset - seatYaw.current)
        * THREE.MathUtils.smoothstep(progress, 0, .09);
      body.rotation.set(0, approach + shortestTurn(modelYawOffset - approach)
        * THREE.MathUtils.smootherstep(progress, .1, .21), 0, "YXZ");
      // The GLB's sit clip starts already seated. Blend into it after the
      // last footfall. The first part is upright, the rest leans forward.
      const moving = THREE.MathUtils.smoothstep(step, 0, .18) * (1 - THREE.MathUtils.smoothstep(step, .72, 1));
      idle.setEffectiveWeight((1 - moving) * (1 - sit));
      walk.setEffectiveWeight(moving * (1 - sit));
      walk.time = body.position.length() / 2.2;
      seated.setEffectiveWeight(sit);
      seated.time = .15 + 1.45 * THREE.MathUtils.smootherstep(progress, .23, .92);
      if (shadow.current) shadow.current.uniforms.coverage.value = 1 - step;
      loaded.mixer.update(reducedMotion ? 0 : dt);
      if (loaded.head) {
        headPose.copy(loaded.head.quaternion);
        const look = THREE.MathUtils.smootherstep(progress, .47, .85);
        // This rig faces local +X with +Y up. Lead the camera toward the crescent.
        loaded.head.rotateY(.16 * look);
        loaded.head.rotateZ(.32 * look);
      }
      return;
    }
    if (seatYaw.current !== null) {
      facing.current.position.setScalar(0);
      facing.current.rotation.y = stride.current.yaw = seatYaw.current;
      seatYaw.current = null;
      loaded.actions.walk.stop();
      loaded.actions.sit.stop();
      loaded.actions.idle.setEffectiveWeight(1);
      currentAnimation.current = "idle";
    }
    const held = keys.current;
    const x = Number(held.has("KeyD") || held.has("ArrowRight")) - Number(held.has("KeyA") || held.has("ArrowLeft"));
    const z = Number(held.has("KeyS") || held.has("ArrowDown")) - Number(held.has("KeyW") || held.has("ArrowUp"));
    const direction = new THREE.Vector3(x + (touchInput?.current?.x ?? 0), 0, z + (touchInput?.current?.z ?? 0));
    const pressure = Math.min(1, direction.length());
    if (pressure > 0) {
      direction.normalize();
      if (transformDirection) direction.copy(transformDirection(direction)).normalize();
    }
    const stick = !x && !z;
    const sprint = stick ? THREE.MathUtils.smoothstep(pressure, .76, 1) : Number(held.has("ShiftLeft") || held.has("ShiftRight"));
    const goalSpeed = pressure * THREE.MathUtils.lerp(walkSpeed, runSpeed, sprint);
    const motion = stride.current;
    const rate = pressure ? 16 : 22;
    const dx = glideAxis(motion.vx, direction.x * goalSpeed, dt, rate);
    const dz = glideAxis(motion.vz, direction.z * goalSpeed, dt, rate);
    motion.vx = enabled ? (reducedMotion ? direction.x * goalSpeed : dx.velocity) : 0;
    motion.vz = enabled ? (reducedMotion ? direction.z * goalSpeed : dz.velocity) : 0;
    motion.speed = Math.hypot(motion.vx, motion.vz);
    const running = motion.speed > walkSpeed + (runSpeed - walkSpeed) * (currentAnimation.current === "run" ? .26 : .48);
    if (reducedMotion) direction.multiplyScalar(goalSpeed * dt);
    else direction.set(dx.distance, 0, dz.distance);
    let locomotion: Locomotion = "idle";

    if (!action && consumedAction.current !== null) {
      if (gesture.current && !gestureFinished.current) callbacks.current.onActionEnd?.(gesture.current, "interrupted");
      gesture.current = null;
      consumedAction.current = null;
      gestureFinished.current = false;
    } else if (action && action.key !== consumedAction.current) {
      consumedAction.current = action.key;
      if (gesture.current && !gestureFinished.current) callbacks.current.onActionEnd?.(gesture.current, "interrupted");
      gesture.current = null;
      gestureFinished.current = false;
      if (action.yaw !== undefined) stride.current.yaw = facing.current.rotation.y = action.yaw + modelYawOffset;
      if (reducedMotion && action.name !== "sit") callbacks.current.onActionEnd?.(action.name, "skipped");
      else {
        if (currentAnimation.current === action.name) {
          loaded.actions[action.name].stop();
          currentAnimation.current = null;
        }
        gesture.current = action.name;
      }
    }

    if (reducedMotion && gesture.current && gesture.current !== "sit") {
      if (!gestureFinished.current) callbacks.current.onActionEnd?.(gesture.current, "skipped");
      gesture.current = null;
      gestureFinished.current = false;
    }

    if (enabled && (pressure || motion.speed > .06) && direction.lengthSq() > 0) {
      if (gesture.current && !gestureFinished.current) callbacks.current.onActionEnd?.(gesture.current, "interrupted");
      gesture.current = null;
      gestureFinished.current = false;
      const current = root.current.position.clone();
      const proposed = current.clone().add(direction);
      direction.normalize();
      const result = resolveMovement?.({ current: current.clone(), proposed: proposed.clone(), direction: direction.clone(), delta: dt, running });
      const next = result?.position ?? proposed;
      if (Number.isFinite(next.x) && Number.isFinite(next.y) && Number.isFinite(next.z)) {
        root.current.position.copy(next);
        if (next.distanceToSquared(current) > 1e-12) {
          locomotion = result?.locomotion ?? (running ? "run" : "walk");
          if (pressure) motion.yaw = Math.atan2(next.x - current.x, next.z - current.z) + modelYawOffset;
          callbacks.current.onMove?.(next.clone());
        }
      }
    }

    if (locomotion === "idle") motion.vx = motion.vz = motion.speed = 0;
    const yawError = motion.yaw - facing.current.rotation.y;
    const turn = shortestTurn(yawError);
    facing.current.rotation.y += reducedMotion ? turn : turn * (1 - Math.exp(-17 * dt));
    motion.lean = reducedMotion || gesture.current ? 0 :
      THREE.MathUtils.damp(motion.lean, THREE.MathUtils.clamp(-turn * motion.speed * .045, -.14, .14), 10, dt);
    facing.current.rotation.set(0, facing.current.rotation.y, motion.lean, "YXZ");
    const target = gesture.current ?? (reducedMotion ? "idle" : locomotion);
    if (currentAnimation.current !== target) {
      const previous = currentAnimation.current && loaded.actions[currentAnimation.current];
      const next = loaded.actions[target];
      next.reset().setEffectiveTimeScale(1).setEffectiveWeight(1).play();
      if (previous) {
        if (reducedMotion) previous.stop();
        else previous.crossFadeTo(next, 0.2, false);
      }
      currentAnimation.current = target;
    }
    if (target === "walk" || target === "run") {
      loaded.actions[target].timeScale = THREE.MathUtils.clamp(motion.speed / Math.max(.01, target === "walk" ? walkSpeed : runSpeed), .32, 1.35);
    }
    loaded.mixer.update(reducedMotion ? 0 : dt);
  });

  return (
    <group ref={root} position={startPosition}>
      {loaded && !action && <mesh rotation-x={-Math.PI / 2} position={[.09, .115, -.04]}>
        <planeGeometry args={[1.85, 1.28]} />
        <shaderMaterial ref={shadow} transparent depthWrite={false} uniforms={{ coverage }}
          vertexShader="varying vec2 tc; void main(){tc=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}"
          fragmentShader="uniform float coverage; varying vec2 tc; void main(){vec2 p=tc*2.-1.; float r=dot(p,p); gl_FragColor=vec4(.035,.046,.09,coverage*(.46*exp(-4.*r)+.27*exp(-15.*r)));}" />
      </mesh>}
      <group ref={facing}>
        {loaded?.url === modelUrl && <group scale={loaded.scale}><primitive object={loaded.gltf.scene} dispose={null} /></group>}
      </group>
    </group>
  );
}
