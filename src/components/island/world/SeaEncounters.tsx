"use client";
import * as T from "three";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { attack, cameraBlend, leap, sceneAt, seaScenes, type Encounter } from "@/lib/island/world/encounters";
import { WRECK, LAGOON } from "@/lib/island/world/channels";
import { WATER_LEVEL } from "@/lib/island/world/island-layout";
import { dolphin, galleon, monster } from "./ocean-models";
import { clayStock } from "./clay";
import { seaCue } from "@/lib/island/game/audio";
import { night } from "@/lib/island/world/night";

const { sin, cos, PI } = Math;
const count = 54,
  arms = 8;
function cast() {
  const ghost = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    transparent: true,
    emissive: "#0d938e",
    emissiveIntensity: 0.61,
  });
  const scale = new T.SphereGeometry(1, 10, 7);
  const flukes = clayStock().material;
  const time = { value: 0 };
  const finish = flukes.onBeforeCompile;
  flukes.customProgramCacheKey = () => "dolphin-swim";
  flukes.onBeforeCompile = (shader, renderer) => {
    finish.call(flukes, shader, renderer);
    shader.uniforms.motionTime = time;
    shader.vertexShader =
      "uniform float motionTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
     #include <begin_vertex>
     float beat=motionTime*6.7+position.x*1.45+modelMatrix[3].z*.81;
     transformed.y+=.24*smoothstep(.36,1.96,-position.x)*sin(beat);
     transformed.z+=.044*smoothstep(.22,1.84,-position.x)*cos(beat);
   `,
      );
  };
  ghost.customProgramCacheKey = () => "ghost-sails";
  ghost.onBeforeCompile = (shader) => {
    shader.uniforms.motionTime = time;
    shader.vertexShader =
      "uniform float motionTime;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
     #include <begin_vertex>
     float wind=sin(motionTime*3.1+position.y*2.3+position.z);
     transformed.x+=.16*wind*smoothstep(3.,6.,position.y);
   `,
      );
  };
  return {
    ghost,
    scale,
    flukes,
    time,
    hull: galleon(),
    pod: dolphin(),
    kraken: monster(),
    clay: clayStock().material,
    skin: new T.MeshStandardMaterial({ color: "#d63842", roughness: 0.88 }),
    cups: new T.MeshStandardMaterial({ color: "#ff9971", roughness: 0.86 }),
    spray: new T.MeshBasicMaterial({ color: "#e2ffff", transparent: true, opacity: 0.86 }),
  };
}
type Props = { player: RefObject<T.Vector3>; aboard: boolean; cruising: boolean; calm: boolean; paused: boolean };
export function SeaEncounters({ player, aboard, cruising, calm, paused }: Props) {
  const art = useMemo(() => cast(), []);
  const pods = useRef<T.Group>(null),
    attackGroup = useRef<T.Group>(null);
  const ship = useRef<T.Mesh>(null),
    head = useRef<T.Mesh>(null);
  const tentacles = useRef<T.InstancedMesh>(null),
    cups = useRef<T.InstancedMesh>(null),
    foam = useRef<T.InstancedMesh>(null);
  const scene = useRef<{
    key: Encounter | null;
    age: number;
    clock: number;
    override: boolean;
    weight: number;
    attackTime: number;
  }>({ key: null, age: 0, clock: 0, override: false, weight: 0, attackTime: 1.28 });
  const rig = useMemo(
    () => ({
      eye: new T.Vector3(),
      aim: new T.Vector3(),
      q: new T.Quaternion(),
      frame: new T.Matrix4(),
      stamp: new T.Object3D(),
    }),
    [],
  );
  useEffect(
    () => () => {
      Object.values(art).forEach((o) => {
        if ("dispose" in o) o.dispose();
      });
    },
    [art],
  );
  useEffect(() => {
    const cancel = (e: Event) => {
      if (e.target instanceof HTMLCanvasElement) scene.current.override = true;
    };
    window.addEventListener("pointerdown", cancel);
    window.addEventListener("wheel", cancel, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", cancel);
      window.removeEventListener("wheel", cancel);
    };
  }, []);
  useFrame(({ camera }, delta) => {
    if (
      !pods.current ||
      !attackGroup.current ||
      !head.current ||
      !ship.current ||
      !tentacles.current ||
      !cups.current ||
      !foam.current
    )
      return;
    const state = scene.current,
      here = player.current;
    const dt = paused || calm ? 0 : Math.min(0.064, delta);
    const near = aboard ? sceneAt(here) : null;
    if (state.key !== near) {
      state.key = near;
      state.age = 0;
      state.override = false;
    }
    state.age += dt;
    state.clock += dt;
    if (near && dt) {
      const cue = near === "kraken" ? state.attackTime + dt : state.age % 9;
      const crossed = (time: number) => cue >= time && cue - dt < time;
      if (near === "dolphins") {
        if (crossed(1.46) || crossed(2.47)) seaCue("whistle", -0.3);
        if (crossed(3.18) || crossed(3.89) || crossed(4.6)) seaCue("splash", 0.44);
      } else {
        if (crossed(2.33) || crossed(4.98)) seaCue("timber");
        if (crossed(2.01) || crossed(6.89) || crossed(7.44)) seaCue("splash");
      }
    }
    const { stamp, eye, aim, q, frame } = rig;
    const moving = state.clock;
    art.time.value = moving;
    art.ghost.emissiveIntensity = 0.59 + 0.19 * sin(moving * 1.86) + night.value * 0.31;
    const t = calm ? 2.4 : near === "dolphins" ? state.age % 9 : moving % 10.4;
    let drops = 0;
    const splash = (x: number, z: number, age: number, r: number) => {
      if (age < 0 || age > 1.28) return;
      for (let i = 0; i < 21; i++) {
        const a = i * 2.4,
          f = age * 0.81,
          h = 4 * f * (1 - f);
        const w = 0.095 * r * (1 - f);
        stamp.scale.set(w, w * (1.12 + sin(i * i) * 0.42), w);
        stamp.position.set(
          x + cos(a) * r * (0.25 + f * 1.63),
          WATER_LEVEL + 0.11 + h * (i % 3 ? 0.19 : 1.24) * r,
          z + sin(a) * r * (0.28 + f * 1.94),
        );
        stamp.updateMatrix();
        foam.current!.setMatrixAt(drops++, stamp.matrix);
      }
    };
    pods.current.visible = Math.hypot(here.x - LAGOON.x, here.z - LAGOON.z) < 71;
    if (pods.current.visible)
      pods.current.children.forEach((m, i) => {
        const arc = leap(t, i);
        m.visible = arc.t > -0.12 && arc.t < 1.12;
        m.position.set(arc.x, arc.y, arc.z);
        m.rotation.z = arc.pitch;
        m.rotation.x = 0.21 * sin(arc.t * PI + i);
        splash(LAGOON.x - 4.3 - i * 0.81, LAGOON.z + arc.z, arc.t * 2.24, 0.85);
        splash(LAGOON.x + 6.3 - i * 0.81, LAGOON.z + arc.z, (arc.t - 1) * 2.24, 1.11);
      });
    // Let an attack finish if the sailor crosses the trigger while watching it.
    if (near === "kraken" || state.attackTime !== 1.28) {
      state.attackTime += dt;
      if (state.attackTime >= 16.88) state.attackTime = 1.28;
    }
    const age = calm ? 4.4 : state.attackTime;
    const { grab, rise, sink, opacity } = attack(age);
    attackGroup.current.visible = here.x < -12;
    if (attackGroup.current.visible) {
      ship.current.position.set(
        2.6 - grab * 1.25,
        0.12 * sin(moving * 1.86) + grab * 0.33 - sink * 11.3,
        2 - grab * 2,
      );
      ship.current.scale.setScalar(1 - 0.57 * sink);
      ship.current.rotation.set(
        0.09 * sin(2 * moving) + 0.66 * sink,
        0.24 * sin(moving * 0.51),
        -0.04 + 0.31 * grab * sin(moving * 2.41) + sink * 0.57,
      );
      art.ghost.opacity = opacity;
      ship.current.visible = opacity > 0.015;
      head.current.position.y = -6.27 * (1 - rise) + 1.07 * rise + 0.19 * sin(moving * 2.37);
      head.current.rotation.x = 0.136 * sin(moving * 1.52);
      head.current.visible = rise > 0.01;
      tentacles.current.visible = cups.current.visible = rise > 0.035;
      if (rise > 0.035) {
        for (let i = 0; i < arms; i++) {
          const a = (i * 2 * PI) / arms + 0.36;
          for (let j = 0; j < count; j++) {
            const u = j / (count - 1),
              v = a + u * 0.67 + 0.27 * sin(moving * 1.62 + i + u * 3.1);
            const curl = grab * (1 - sink * 0.5);
            const r = 4.4 + u * 4.47 + sin(PI * u) * 1.62 - curl * 6.8 * u ** 3;
            const x = r * cos(v),
              z = r * sin(v),
              y =
                -0.81 +
                rise * u * (7.32 + 1.88 * sin(i * 4.63) + 1.23 * cos(u * 3.18 + moving * 2 + i)) -
                u ** 4 * curl * 3.56 -
                rise * sink * u * 4.89;
            const size = (1.06 - 0.77 * u) * (0.52 + 0.48 * rise);
            stamp.position.set(x, y, z);
            stamp.scale.set(size, size * 1.12, size);
            stamp.updateMatrix();
            tentacles.current.setMatrixAt(i * count + j, stamp.matrix);
            stamp.position.set(x - size * 0.84 * cos(v), y, z - size * 0.84 * sin(v));
            stamp.scale.setScalar(size * 0.415);
            stamp.updateMatrix();
            cups.current.setMatrixAt(i * count + j, stamp.matrix);
          }
          splash(WRECK.x + 4.7 * cos(a), WRECK.z + 4.7 * sin(a), age - 1.27 - i * 0.14, 1.61);
          splash(WRECK.x + 3.8 * cos(a), WRECK.z + 3.8 * sin(a), age - 6.56 - i * 0.19, 1.58);
        }
        tentacles.current.instanceMatrix.needsUpdate = cups.current.instanceMatrix.needsUpdate = true;
      }
    }
    foam.current.count = drops;
    foam.current.instanceMatrix.needsUpdate = true;
    art.spray.opacity = 0.89 - night.value * 0.48;
    // Manual steering and camera drags always win. The orbit camera keeps tracking
    // underneath the cutaway so it can be blended back without changing the helm.
    if (!aboard || calm) {
      state.weight = 0;
      return;
    }
    if (paused) return;
    if (!near || !cruising || state.override) {
      // Keep the final shot as the source while the helm is already responding.
      state.weight = T.MathUtils.damp(state.weight, 0, 10, dt);
      if (state.weight > 0.001) {
        camera.position.lerp(eye, state.weight);
        camera.quaternion.slerp(q, state.weight);
      }
      return;
    }
    const a = state.age,
      weight = (state.weight = cameraBlend(a, seaScenes[near].length));
    if (!weight) return;
    const portrait = camera instanceof T.PerspectiveCamera && camera.aspect < 1;
    if (near === "dolphins") {
      eye.set(LAGOON.x - 5 + a * 1.61, 2.54 - 0.15 * a, LAGOON.z + (portrait ? 14 : 10) + 1.27 * cos(a));
      aim.set(LAGOON.x - 2.2 + 0.68 * a, 1.18, LAGOON.z);
    } else {
      eye.set(WRECK.x + (portrait ? 24 : 18) + 0.41 * a, 5.71 + 1.34 * sin(a * 0.66), WRECK.z + 9 - a * 1.56);
      aim.set(WRECK.x, 3.15 - sink * 1.56, WRECK.z);
    }
    q.setFromRotationMatrix(frame.lookAt(eye, aim, camera.up));
    camera.position.lerp(eye, weight);
    camera.quaternion.slerp(q, weight);
  });
  return (
    <>
      <group ref={pods} position={[LAGOON.x, WATER_LEVEL, LAGOON.z]}>
        {[1, 1.1, 0.78].map((scale, i) => (
          <mesh
            key={i}
            scale={scale}
            geometry={art.pod}
            material={art.flukes}
            onUpdate={(o) => o.layers.enable(4)}
          />
        ))}
      </group>
      <group ref={attackGroup} position={[WRECK.x, WATER_LEVEL, WRECK.z]}>
        <mesh ref={head} geometry={art.kraken} material={art.clay} />
        <mesh ref={ship} geometry={art.hull} material={art.ghost} />
        <instancedMesh ref={tentacles} args={[art.scale, art.skin, arms * count]} frustumCulled={false} />
        <instancedMesh ref={cups} args={[art.scale, art.cups, arms * count]} frustumCulled={false} />
      </group>
      <instancedMesh ref={foam} args={[art.scale, art.spray, 21 * 22]} frustumCulled={false} />
    </>
  );
}
