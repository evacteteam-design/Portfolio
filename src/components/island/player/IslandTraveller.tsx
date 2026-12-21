"use client";

import type { SailMotion } from "@/lib/island/world/channels";
import type { PierFrame } from "@/lib/island/world/pier-shot";
import { glideAxis, shortestTurn } from "@/lib/island/game/movement";
import { useFrame } from "@react-three/fiber";
import { useEffect, useRef, useMemo, useState, type RefObject } from "react";
import * as THREE from "three";
import { sculptTraveller } from "./puppet";

export type TravellerStatus = { state: "loading" } | { state: "ready" } | { state: "error"; error: Error };

export interface TravellerMove {
  /** Positions and direction are in the traveller group's parent coordinates. */
  current: THREE.Vector3;
  proposed: THREE.Vector3;
  direction: THREE.Vector3;
  delta: number;
  running: boolean;
}

export interface IslandTravellerProps {
  enabled?: boolean;
  /** Fade for close camera shots, sampled without re-rendering React. */
  visibility?: () => number;
  /** Sample a reversible walk-to-seat pose without moving the collision body. */
  seat?: RefObject<PierFrame>;
  reducedMotion?: boolean;
  initialPosition?: [number, number, number];
  autopilot?: (at: THREE.Vector3, dt: number, steering: boolean) => THREE.Vector3 | null;
  sailing?: RefObject<SailMotion>;
  touchInput?: RefObject<{ x: number; z: number }>;
  transformDirection?: (direction: THREE.Vector3) => THREE.Vector3;
  walkSpeed?: number;
  runSpeed?: number;
  resolveMovement?: (move: TravellerMove) => {
    position: THREE.Vector3;
    locomotion?: "walk" | "run" | "stairs";
  };
  onStatus?: (status: TravellerStatus) => void;
  /** Move the traveller to a new spot (fast travel). Supply a new key for each jump. */
  teleport?: { key: number; position: [number, number, number] } | null;
  /** Called after accepted movement; avoid driving React state here each frame. */
  onMove?: (position: THREE.Vector3) => void;
}

const KEYS = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowLeft",
  "ArrowDown",
  "ArrowRight",
  "ShiftLeft",
  "ShiftRight",
]);

function interactive(target: EventTarget | null): boolean {
  return (
    target instanceof Element &&
    !!target.closest(
      "input, textarea, select, button, a, [contenteditable]:not([contenteditable='false']), [role='textbox'], [role='button'], [role='slider']",
    )
  );
}

export function IslandTraveller({
  enabled = true,
  initialPosition = [0, 0, 0],
  teleport,
  onMove,
  onStatus,
  autopilot,
  sailing,
  transformDirection,
  touchInput,
  walkSpeed = 3,
  runSpeed = 5,
  visibility,
  seat,
  reducedMotion,
  resolveMovement,
}: IslandTravellerProps) {
  const art = useMemo(() => sculptTraveller(), []);
  const keys = useRef(new Set<string>());
  const [start] = useState(initialPosition);
  const root = useRef<THREE.Group>(null),
    facing = useRef<THREE.Group>(null),
    head = useRef<THREE.Mesh>(null),
    body = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]),
    arms = useRef<(THREE.Mesh | null)[]>([]);
  const stride = useRef({ vx: 0, vz: 0, yaw: Math.PI, step: 0, bend: 0, lean: 0, idle: 0, jump: -1 });
  const delta = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => {
    onStatus?.({ state: "ready" });
    return () => Object.values(art).forEach((p) => p.dispose());
  }, [art, onStatus]);
  useEffect(() => {
    const held = keys.current;
    const velocity = stride.current;
    const reset = () => {
      held.clear();
      velocity.vx = velocity.vz = 0;
    };
    if (!enabled) {
      reset();
      return;
    }
    const down = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        !(event.target instanceof Element && event.target.closest("[data-island-controls]")) ||
        interactive(document.activeElement)
      ) {
        reset();
        return;
      }
      if (!KEYS.has(event.code)) return;
      held.add(event.code);
      if (!event.code.startsWith("Shift")) event.preventDefault();
    };
    const up = (event: KeyboardEvent) => {
      held.delete(event.code);
    };
    const focus = (event: FocusEvent) => {
      if (interactive(event.target)) reset();
    };
    const visibility = () => {
      if (document.hidden) reset();
    };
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
  }, [enabled]);

  useFrame((_, elapsed) => {
    if (!root.current || !facing.current || !body.current || !head.current) return;
    const current = root.current.position,
      puppet = facing.current,
      m = stride.current;
    const dt = Math.min(0.064, elapsed);
    const held = keys.current;
    if (teleport && teleport.key !== m.jump) {
      m.jump = teleport.key;
      m.vx = m.vz = m.bend = m.lean = 0;
      current.set(...teleport.position);
      puppet.rotation.y = m.yaw = sailing?.current.heading ?? Math.PI;
      onMove?.(current);
    }
    art.mat.opacity = visibility?.() ?? 1;
    root.current.visible = art.mat.opacity > 0.01;
    let speed = 0;
    const sit = seat?.current.sit ?? (sailing ? 1 : 0);
    if (seat) {
      puppet.position.subVectors(seat.current.position, current);
      const toward = Math.atan2(puppet.position.x, puppet.position.z);
      const approach =
        m.yaw + shortestTurn(toward - m.yaw) * THREE.MathUtils.smootherstep(seat.current.progress, 0, 0.09);
      puppet.rotation.y =
        approach + shortestTurn(-approach) * THREE.MathUtils.smootherstep(seat.current.progress, 0.09, 0.21);
      speed = Math.sin(seat.current.step * Math.PI) * 2.6;
    } else if (enabled) {
      puppet.position.setScalar(0);
      const x =
        Number(held.has("KeyD") || held.has("ArrowRight")) - Number(held.has("KeyA") || held.has("ArrowLeft"));
      const z = Number(held.has("KeyS") || held.has("ArrowDown")) - Number(held.has("KeyW") || held.has("ArrowUp"));
      delta.set(x + (touchInput?.current.x ?? 0), 0, z + (touchInput?.current.z ?? 0));
      const strength = Math.min(1, delta.length());
      const guided = sailing && autopilot?.(current, dt, strength > 0.01);
      if (guided) {
        m.yaw = Math.atan2(guided.x - current.x, guided.z - current.z);
        speed = guided.distanceTo(current) / Math.max(0.001, dt);
        m.vx = Math.sin(m.yaw) * speed;
        m.vz = Math.cos(m.yaw) * speed;
        current.copy(guided);
        onMove?.(current);
      } else {
        if (strength && transformDirection) delta.copy(transformDirection(delta)).normalize();
        const sprint =
          x || z
            ? Number(held.has("ShiftLeft") || held.has("ShiftRight"))
            : THREE.MathUtils.smoothstep(strength, 0.75, 1);
        const target = strength * THREE.MathUtils.lerp(walkSpeed, runSpeed, sprint);
        const reversing = delta.x * m.vx + delta.z * m.vz < 0;
        const rate = sailing ? (strength ? 6.3 : 5.2) : !strength || reversing ? 31 : 19;
        const axis = (v: number, d: number) =>
          reducedMotion ? { velocity: d * target, distance: d * target * dt } : glideAxis(v, d * target, dt, rate);
        const dx = axis(m.vx, delta.x),
          dz = axis(m.vz, delta.z);
        m.vx = dx.velocity;
        m.vz = dz.velocity;
        delta.set(dx.distance, 0, dz.distance);
        if (delta.lengthSq() > 1e-8) {
          const proposed = current.clone().add(delta);
          const next =
            resolveMovement?.({ current, proposed, direction: delta.normalize(), delta: dt, running: sprint > 0.5 })
              ?.position ?? proposed;
          if (next.x === current.x) m.vx = 0;
          if (next.z === current.z) m.vz = 0;
          speed = Math.hypot(next.x - current.x, next.z - current.z) / Math.max(0.001, dt);
          if (speed > 0.01) {
            if (strength && speed > 0.12) m.yaw = Math.atan2(next.x - current.x, next.z - current.z);
            current.copy(next);
            onMove?.(current);
          }
        }
      }
      const turn = shortestTurn(m.yaw - puppet.rotation.y);
      puppet.rotation.y += reducedMotion ? turn : turn * (1 - Math.exp(-(sailing ? 6 : 18) * dt));
      m.lean = THREE.MathUtils.damp(
        m.lean,
        reducedMotion ? 0 : THREE.MathUtils.clamp(-turn * speed * 0.023, -0.126, 0.126),
        11,
        dt,
      );
      if (sailing) {
        sailing.current.heading = puppet.rotation.y;
        sailing.current.speed = speed;
      }
    }
    // Follow the same displacement as the hull without changing the navigation plane.
    if (sailing) puppet.position.y = sailing.current.heave;
    if (!enabled && !seat) return;
    const t = (m.idle += reducedMotion ? 0 : dt);
    const strideAngle = (m.step += speed * dt * 2.88);
    const intensity = (m.bend = THREE.MathUtils.damp(m.bend, Math.min(1, speed * 0.225), 15, dt));
    const step = reducedMotion ? 0 : intensity * (1 - sit);
    puppet.rotation.order = "YXZ";
    puppet.rotation.z = sailing?.current.roll ?? m.lean * (1 - sit);
    puppet.rotation.x = sailing?.current.pitch ?? 0;
    body.current.position.y =
      0.634 +
      step * 0.057 * Math.abs(Math.sin(strideAngle)) +
      0.009 * Math.sin(2.48 * t) -
      (sailing ? 0.466 : 0.292) * sit;
    head.current.rotation.x = -0.35 * (seat?.current.sky ?? 0) + 0.027 * Math.sin(t * 1.8);
    head.current.rotation.y = 0.082 * Math.sin(0.72 * t) * (1 - intensity);
    for (let j = 0; j < 2; j++) {
      const phase = strideAngle + j * Math.PI,
        swing = Math.sin(phase) * step;
      const knee = Math.max(0, Math.cos(phase)) * step;
      const leg = legs.current[j]!,
        arm = arms.current[j]!;
      leg.rotation.x = -swing * 0.72 - knee * 0.31 - 1.43 * sit;
      leg.children[1].rotation.x = knee * 0.78 + sit * 1.21;
      arm.rotation.x = 0.66 * swing - 0.96 * sit - 0.068;
    }
  });
  return (
    <group ref={root} position={start}>
      {!sailing && !seat && (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.036, 0]}>
          <circleGeometry args={[0.36, 24]} />
          <meshBasicMaterial color="#332016" transparent opacity={0.26} depthWrite={false} />
        </mesh>
      )}
      <group ref={facing} rotation-y={Math.PI}>
        <group ref={body}>
          <mesh geometry={art.torso} material={art.mat} />
          <mesh ref={head} position={[0, 0.781, 0]} geometry={art.head} material={art.mat} />
          {[-1, 1].map((s, j) => (
            <group key={s}>
              <mesh
                ref={(el) => {
                  arms.current[j] = el;
                }}
                position={[s * 0.293, 0.352, 0]}
                rotation-z={s * 0.14}
                geometry={art.arm}
                material={art.mat}
              />
              <group
                ref={(el) => {
                  legs.current[j] = el;
                }}
                position={[s * 0.139, 0, 0]}
              >
                <mesh geometry={art.leg} material={art.mat} />
                <mesh position={[0, -0.302, 0]} geometry={art.shin} material={art.mat} />
              </group>
            </group>
          ))}
        </group>
      </group>
    </group>
  );
}
