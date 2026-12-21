"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as T from "three";
import { playBowWash } from "@/lib/island/game/audio";
import { WATER_LEVEL } from "@/lib/island/world/island-layout";
import type { Port, SailMotion } from "@/lib/island/world/channels";
import { night } from "@/lib/island/world/night";
import { clayStock, Clay, type XYZ } from "./clay";

const { sin, cos, PI } = Math;
const honey = "#ffb52e",
  cedar = "#8e4123",
  trim = "#f78a35",
  ink = "#47252a";

function skiff() {
  const h = new Clay(),
    sail = new Clay(),
    pennant = new Clay(),
    wake = new Clay();
  const rim = (a: number, f: number): XYZ => [
    1.01 * cos(a) * f,
    0.84 * f * f - 0.17 + 0.28 * sin(a) ** 4,
    (2.07 * f + 0.27) * sin(a) + 0.18,
  ];
  for (let i = 0; i < 36; i++) {
    const a = (i * PI) / 18,
      b = ((i + 1) * PI) / 18;
    for (let j = 0; j < 5; j++) {
      const r = 0.4 + 0.12 * j;
      const color = ["#703331", "#c25929", "#783a24", "#af5427", "#c97438"][j];
      h.sheet(color, rim(a, r), rim(a, r + 0.12), rim(b, r + 0.12), rim(b, r));
      h.line(cedar, 0.013, rim(a, r), rim(b, r));
    }
    h.line(honey, 0.052, rim(a, 1), rim(b, 1));
    h.line(ink, 0.045, rim(a, 0.98), rim(b, 0.98));
    if (i % 3 === 0) h.line(trim, 0.038, rim(a, 0.67), rim(a, 1));
  }
  h.bead("#984b26", 0, 0.34, 0.18, 0.88, 0.14, 2.04);
  for (let j = -4; j < 5; j++)
    h.box(j % 2 ? "#c37942" : "#b36233", j * 0.164, 0.44, 0.18, 0.157, 0.07, 3.7 * Math.sqrt(1 - (j * 0.19) ** 2));
  h.box(cedar, 0, 0.654, -0.14, 1.85, 0.15, 0.5);
  h.box(trim, 0, 0.74, -0.14, 1.89, 0.045, 0.56);
  h.line(honey, 0.076, [0, 0.18, -1.58], [0, 1.04, -2.21]);
  h.ring(honey, 0, 1.07, -2.2, 0.124, 0.036);
  h.line(ink, 0.059, [0.74, 0.57, -0.87], [0.81, 1.64, -1.02]);
  h.line(honey, 0.029, [0.81, 1.64, -1.02], [1.15, 1.54, -1.02]);
  h.drum(ink, 1.15, 1.47, -1.02, 0.041, 0.2, 0.155);
  h.drum(honey, 1.15, 1.15, -1.02, 0.21, 0.17, 0.08);
  for (let j = 0; j < 6; j++) {
    const x = 1.15 + 0.17 * cos((j * PI) / 3),
      z = -1.02 + 0.17 * sin((j * PI) / 3);
    h.line(cedar, 0.012, [x, 1.15, z], [x, 1.43, z]);
  }
  h.ring(cedar, 1.15, 1.27, -1.02, 0.174, 0.011, PI / 2);
  for (let j = 0; j < 4; j++) h.ring("#ecd1a0", 0.4, 0.48 + 0.036 * j, -1.06, 0.22 - 0.018 * j, 0.031, PI / 2);
  // A curved mast and a sewn belly in the sail. Its lower edge clears the helm.
  const mast = (v: number): XYZ => [0.08 + v * v * 0.39, 0.46 + v * 3.87, 0.95 - 0.3 * v];
  for (let i = 0; i < 12; i++) h.line(cedar, 0.066, mast(i / 12), mast((i + 1) / 12));
  h.bead(honey, ...mast(1), 0.115);
  const cloth = (u: number, v: number): XYZ => {
    const [x, y, z] = mast(v * 0.73 + 0.22);
    return [
      x - 2.12 * u * (1 - v ** 1.65),
      y + 0.25 * sin(PI * u) * (1 - v),
      z + (0.63 * u + 0.37 * sin(PI * u)) * (1 - v),
    ];
  };
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      const u = i / 16,
        v = j / 16,
        a = cloth(u, v),
        b = cloth(u + 1 / 16, v),
        c = cloth(u + 1 / 16, v + 1 / 16),
        d = cloth(u, v + 1 / 16);
      sail.sheet(j >= 7 && j <= 9 ? "#13bace" : j === 0 || j === 15 ? "#ffb03c" : "#fff5d6", a, b, c, d);
      if (i === 15) sail.line(trim, 0.027, b, c);
      if (!j) sail.line(cedar, 0.033, a, b);
      if (i === 1 || i === 14) sail.line("#e0a45d", 0.008, a, d, 4);
    }
  // A little two-tone spotted ray stitched onto the canvas.
  const stitch = (u: number, v: number): XYZ => {
    const p = cloth(u, v);
    p[2] -= 0.025;
    return p;
  };
  for (const sign of [-1, 1])
    for (let i = 0; i < 18; i++) {
      const tip = (t: number, top: boolean) =>
        stitch(0.53 + sign * t * 0.292, 0.258 + 0.054 * t + (top ? 0.111 : -0.069) * (1 - t) ** 1.36);
      sail.sheet(
        i < 14 ? "#008e98" : "#085e80",
        tip(i / 18, false),
        tip(i / 18, true),
        tip((i + 1) / 18, true),
        tip((i + 1) / 18, false),
      );
      if (i === 4 || i === 8) sail.bead("#fff5b2", ...stitch(0.53 + sign * i * 0.016, 0.276), 0.018);
    }
  sail.line("#008587", 0.017, stitch(0.53, 0.219), stitch(0.57, 0.14));
  sail.line("#008587", 0.012, stitch(0.57, 0.14), stitch(0.53, 0.087));
  for (const v of [0.22, 0.45, 0.67, 0.95]) h.ring("#ffe4a3", ...mast(v), 0.081, 0.027, PI / 2);
  h.line("#ffe2a8", 0.019, mast(0.94), [0, 0.96, 2.4]);
  sail.line("#ffda8d", 0.016, cloth(1, 0), [-0.9, 0.68, 0.76]);

  for (let j = 0; j < 26; j++) {
    const edge = (f: number, side: number): XYZ => [
      f,
      0.115 * sin(8 * f) - side * 0.24 * (1 - 0.32 * f),
      0.13 * sin(6 * f),
    ];
    pennant.sheet(
      j < 2 ? "#ffc641" : "#ff4614",
      edge(j / 26, 0),
      edge((j + 1) / 26, 0),
      edge((j + 1) / 26, 1),
      edge(j / 26, 1),
    );
  }
  const fabric = clayStock();
  const base = fabric.material.onBeforeCompile;
  fabric.material.customProgramCacheKey = () => "boat-wind";
  fabric.material.onBeforeCompile = (shader, renderer) => {
    base.call(fabric.material, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      "clayPos=position;",
      `
      clayPos=position;
      transformed.z+=.17*position.x*sin(position.x*7.-uWind*4.);
      transformed.y+=.13*position.x*cos(position.x*6.-uWind*5.);
    `,
    );
  };
  // The wake is made of tapering curls of whitewater.
  for (const side of [-1, 1])
    for (let band = 0; band < 2; band++) {
      const edge = (f: number, e: number): XYZ => [
        side *
          (0.61 +
            f * (1.37 + band * 0.53) +
            0.09 * sin(f * 12 + band) +
            e * 0.17 * sin(PI * f) * (0.72 + 0.37 * cos(f * 19))),
        0.08 + 0.05 * band + 0.035 * sin(f * 20) + e * 0.07,
        1 - f * (5.6 - band * 1.31),
      ];
      for (let i = 0; i < 22; i++)
        wake.sheet(
          band === 1 ? "#81e5ec" : "#fffbed",
          edge(i / 22, 0),
          edge(i / 22, 1),
          edge((i + 1) / 22, 1),
          edge((i + 1) / 22, 0),
        );
    }
  const canvas = clayStock();
  const clothBase = canvas.material.onBeforeCompile;
  canvas.material.customProgramCacheKey = () => "skiff-sail";
  canvas.material.onBeforeCompile = (shader, renderer) => {
    clothBase.call(canvas.material, shader, renderer);
    shader.vertexShader = shader.vertexShader.replace(
      "clayPos=position;",
      `
      clayPos=position;
      float belly = smoothstep(.0,.7,-position.x+.1);
      transformed.z += belly * (.083*sin(uWind*2.5+position.y*1.48)+.038*sin(uWind*4.26+position.x*3.8));
    `,
    );
  };
  return {
    billow: canvas.breeze,
    linen: canvas.material,
    wind: fabric.breeze,
    fabric: fabric.material,
    hull: h.geometry(),
    cloth: sail.geometry(),
    flag: pennant.geometry(),
    wake: wake.geometry(),
    clay: clayStock().material,
  };
}
interface Props {
  paused: boolean;
  aboard: boolean;
  port: Port;
  player: RefObject<T.Vector3>;
  motion: RefObject<SailMotion>;
  reducedMotion: boolean;
}
export function SailingBoat({ paused, aboard, port, player, motion, reducedMotion }: Props) {
  const art = useMemo(() => skiff(), []);
  const root = useRef<T.Group>(null),
    bow = useRef<T.Group>(null);
  const sail = useRef<T.Mesh>(null),
    flag = useRef<T.Mesh>(null),
    foam = useRef<T.Mesh>(null);
  const lantern = useRef<T.PointLight>(null);
  const t = useRef(0);
  useEffect(
    () => () =>
      Object.values(art).forEach((part) => {
        if ("dispose" in part) part.dispose();
      }),
    [art],
  );
  useFrame((_, dt) => {
    if (!root.current || !bow.current || !flag.current || !sail.current || !foam.current) return;
    const p = aboard ? player.current : port.boat;
    const state = motion.current;
    if (aboard && !paused) playBowWash(state.speed);
    const time = (t.current += reducedMotion ? 0 : Math.min(0.05, dt));
    art.wind.value = art.billow.value = time;
    if (lantern.current)
      lantern.current.intensity = night.value * (3.1 + 0.17 * cos(time * 3.1) + 0.12 * sin(time * 6.3));
    const turn = aboard ? state.heading : port.yaw;
    root.current.position.set(p.x, WATER_LEVEL, p.z);
    root.current.rotation.y = turn;
    state.heave =
      0.057 * sin(0.88 * p.x + 0.71 * p.z + time * 1.62) + 0.029 * sin(1.46 * p.z - 0.64 * p.x - time * 2.1);
    state.pitch = sin(time * 1.64) * 0.024;
    state.roll = sin(time * 1.11) * 0.042;
    bow.current.position.y = state.heave;
    bow.current.rotation.set(state.pitch, 0, state.roll);
    sail.current.rotation.y = 0.018 * sin(time * 1.24);
    flag.current.rotation.y = 0.35 * sin(time * 4.7) + 0.21 * cos(time * 3.1);
    flag.current.rotation.z = 0.12 * cos(time * 5);
    foam.current.visible = aboard && state.speed > 0.1;
    foam.current.position.y = bow.current.position.y * 0.5;
    foam.current.scale.z = Math.min(1, state.speed * 0.2) * (1 + 0.066 * sin(time * 4.5));
    foam.current.scale.x = 1 + 0.046 * sin(time * 2.7);
    art.clay.emissive.setRGB(0.024, 0.011, 0.001).multiplyScalar(1 + night.value);
  });
  return (
    <group ref={root}>
      <group ref={bow}>
        <mesh geometry={art.hull} material={art.clay} />
        <mesh ref={sail} geometry={art.cloth} material={art.linen} />
        <mesh ref={flag} geometry={art.flag} material={art.fabric} position={[0.48, 4.26, 0.65]} />
        <pointLight
          ref={lantern}
          position={[1.15, 1.31, -1.02]}
          color="#ffb648"
          intensity={0}
          distance={3.7}
          decay={1.7}
        />
        <mesh position={[1.15, 1.28, -1.02]}>
          <sphereGeometry args={[0.17, 10, 7]} />
          <meshBasicMaterial color="#ffe477" toneMapped={false} />
        </mesh>
      </group>
      <mesh renderOrder={4} ref={foam} geometry={art.wake}>
        <meshBasicMaterial vertexColors side={T.DoubleSide} transparent opacity={0.78} depthWrite={false} />
      </mesh>
    </group>
  );
}
