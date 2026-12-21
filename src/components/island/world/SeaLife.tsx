"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useEffect, useRef } from "react";
import * as T from "three";
import { WATER_LEVEL } from "@/lib/island/world/island-layout";
import { night } from "@/lib/island/world/night";
import { Clay, type XYZ, randomSequence } from "./clay";

const { PI, sin, cos } = Math;
const ink = "#094c72",
  fin = "#267db6",
  milk = "#ebfcff";

function makeRay() {
  const body = new Clay();
  const random = randomSequence(431);
  for (const sign of [-1, 1]) {
    const vertex = (a: number, b: number): XYZ => [
      a * 1.68 * sign,
      0.065 + 0.18 * (1 - a) * sin(PI * b) + 0.14 * a * a,
      0.68 - b * 1.76 * (1 - a ** 0.82) - 0.6 * a ** 2,
    ];
    for (let i = 0; i < 18; i++)
      for (let j = 0; j < 12; j++) {
        const a = i / 18,
          b = j / 12;
        body.sheet(
          j === 0 || j === 11 ? milk : i > 13 ? fin : ink,
          vertex(a, b),
          vertex(a + 1 / 18, b),
          vertex(a + 1 / 18, b + 1 / 12),
          vertex(a, b + 1 / 12),
        );
      }
    for (let i = 0; i < 41; i++) {
      const [x, y, z] = vertex(0.86 * random(), 0.13 + random() * 0.74);
      body.bead("#cbfdff", x, y + 0.008, z, 0.016 + 0.012 * random(), 0.012, 0.024);
    }
    body.bead(ink, 0.23 * sign, 0.167, 0.545, 0.1, 0.073, 0.128);
    body.bead(milk, 0.23 * sign, 0.21, 0.57, 0.051);
    body.bead("#032648", 0.23 * sign, 0.225, 0.592, 0.036);
  }
  for (let i = 0; i < 15; i++)
    body.line(ink, 0.043 - i * 0.0025, [0, 0.075, -0.9 - i * 0.131], [0, 0.075, -0.9 - (i + 1) * 0.131]);
  return body.geometry();
}
function makeShark() {
  const w = new Clay();
  const blue = "#165278";
  w.bead(blue, 0, 0, 0.14, 0.54, 0.51, 1.95);
  w.bead("#99ddee", 0, -0.21, 0.23, 0.534, 0.362, 1.76);
  w.sheet(blue, [0, 0.4, 0.35], [0, 0.41, -0.72], [0, 0.83, -0.59], [0, 1.22, -0.68]);
  w.line("#4fb1bf", 0.032, [0, 0.4, 0.35], [0, 1.22, -0.68]);
  w.bead(blue, 0, 0.04, -1.48, 0.205, 0.2, 0.86);
  for (const sign of [-1, 1]) {
    w.sheet(blue, [0, 0.09, 0.64], [sign * 1.16, 0.037, -0.39], [sign * 1.38, 0.09, -0.61], [0, 0, -0.3]);
    w.bead("#082f49", sign * 0.32, 0.075, 1.53, 0.064);
    w.sheet(blue, [0, 0.08, -1.78], [0, 0.87 * sign, -2.75], [0, 0.27 * sign, -2.49], [0, 0, -2.25]);
  }
  return w.geometry();
}
function birds() {
  const bird = new Clay();
  bird.bead(milk, 0, 0, 0.05, 0.077, 0.076, 0.34);
  bird.bead(milk, 0, 0.055, 0.3, 0.081);
  bird.line("#ff9232", 0.036, [0, 0.055, 0.31], [0, 0.032, 0.48]);
  for (const s of [-1, 1]) {
    bird.sheet(milk, [0, 0, 0.146], [0.53 * s, 0.25, 0.16], [0.51 * s, 0.22, -0.1], [0, 0, -0.16]);
    bird.sheet(
      milk,
      [0.53 * s, 0.25, 0.16],
      [0.91 * s, 0.113, -0.055],
      [1.08 * s, 0.08, -0.29],
      [0.51 * s, 0.22, -0.1],
    );
  }
  return bird.geometry();
}

function shoal() {
  const fish = new Clay();
  const random = randomSequence(82);
  for (let j = 0; j < 16; j++) {
    const x = (random() - 0.5) * 4,
      y = -0.03 - random() * 0.23,
      z = (random() - 0.5) * 3;
    const col = j % 2 ? "#ff8419" : "#ffd442";
    fish.rock(col, x, y, z, 0.076, 0.146, 0.29);
    fish.bead("#ffffff", x, y, z + 0.092, 0.084, 0.14, 0.039);
    fish.sheet(col, [x, y, z - 0.14], [x, y + 0.146, z - 0.38], [x, y - 0.146, z - 0.38], [x, y - 0.03, z - 0.19]);
  }
  return fish.geometry();
}

// A distant flotilla moving across the open horizon beyond the playable channel.
function cutter() {
  const ship = new Clay();
  ship.rock("#9e4626", 0, 0.43, 0, 1.54, 0.99, 4.4);
  ship.rock("#ffe1ab", 0, 1.04, 0, 1.68, 0.42, 4.29);
  ship.box("#c46734", 0, 1.41, 0, 2.17, 0.32, 6.12);
  ship.line("#ab542d", 0.104, [0, 1.31, 0.21], [0, 9.52, 0.21]);
  for (const sign of [-1, 1]) {
    const sail = (u: number, v: number): XYZ => [
      0.62 * sin(u * PI) * (1 - v) + u * 0.46 * sign * (1 - v),
      1.94 + v * (sign === 1 ? 5.82 : 6.99),
      0.2 + sign * (0.17 + 3.89 * u) * (1 - v),
    ];
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 8; j++) {
        const u = i / 7,
          v = j / 8;
        ship.sheet(
          j === 2 ? "#ff7234" : "#fff8d4",
          sail(u, v),
          sail(u + 1 / 7, v),
          sail(u + 1 / 7, v + 0.125),
          sail(u, v + 0.125),
        );
      }
  }
  ship.sheet("#fb4d22", [0, 9.5, 0.2], [0, 9.31, -2.06], [0, 9.12, -1.41], [0, 8.9, 0.2]);
  return ship.geometry();
}

type Species = "cutter" | "ray" | "shark" | "gull" | "fish";
// Distinct paths run through the narrows, reef, outer channel and southern coves.
const schools: [Species, number, number, number, number, number, number][] = [
  ["ray", 4, 32, 2.4, 4, 0.42, 0.92],
  ["ray", -9, 36, 5, 4, 0.26, 1.06],
  ["ray", 41, 36, 9, 6, 0.22, 1.15],
  ["shark", -79, 8, 5, 12, 0.27, 1.1],
  ["shark", 2, 75, 17, 7, 0.2, 1.15],
  ["shark", 80, -29, 4, 13, 0.24, 1.12],
  ["fish", -6, 32, 4, 4, 0.48, 0.78],
  ["fish", 8, 34, 4, 3, 0.45, 0.82],
  ["fish", 73, -12, 4, 7, 0.44, 0.91],
  ["fish", -76, -17, 4, 5, 0.31, 0.99],
  ["fish", 32, 41, 6, 5, 0.35, 0.96],
];
for (let j = 0; j < 14; j++)
  schools.push([
    "gull",
    j < 6 ? 0 : 40 * sin(j),
    j < 6 ? 22 : 36 * cos(j),
    14 + (j % 3) * 6,
    8 + (j % 6),
    0.16 + (j % 5) * 0.037,
    0.73 + (j % 3) * 0.14,
  ]);

for (let i = 0; i < 5; i++)
  schools.push([
    "cutter",
    0,
    0,
    153 + (i % 3) * 6,
    153 + (i % 3) * 6,
    i % 2 ? 0.019 : -0.015,
    0.72 + (i % 4) * 0.13,
  ]);

export function wildlife(kind: Species) {
  const geo = { cutter, ray: makeRay, shark: makeShark, gull: birds, fish: shoal }[kind]();
  const time = { value: 0 };
  const material = new T.MeshLambertMaterial({ vertexColors: true, emissive: "#153043", side: T.DoubleSide });
  material.customProgramCacheKey = () => kind;
  const motion = {
    cutter: "transformed.x+=.21*smoothstep(7.,9.,position.y)*sin(4.*t+position.z*3.);",
    ray: "transformed.y+=.38*pow(abs(position.x)*.6,1.6)*sin(2.6*t-1.42*abs(position.x)); transformed.x+=.36*smoothstep(1.,3.,-position.z)*sin(t*3.+position.z*2.);",
    shark: "transformed.x+=.49*smoothstep(0.,2.8,-position.z)*sin(t*4.+position.z*1.23);",
    gull: "transformed.y+=abs(position.x)*.51*sin(8.5*t-abs(position.x))*(.18+.82*smoothstep(-.2,.75,sin(t*1.5)));",
    fish: "transformed.x+=.061*sin(t*13.+position.z*13.); transformed.y+=.11*sin(t*4.+position.x*4.);",
  };
  material.onBeforeCompile = (s) => {
    s.uniforms.elapsed = time;
    s.vertexShader =
      "uniform float elapsed;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float t=elapsed+modelMatrix[3].x*.076;
      ${motion[kind]}
    `,
      );
  };
  return { geo, material, time };
}
export function SeaLife({ calm }: { calm: boolean }) {
  const models = useMemo(
    () => ({
      cutter: wildlife("cutter"),
      ray: wildlife("ray"),
      shark: wildlife("shark"),
      gull: wildlife("gull"),
      fish: wildlife("fish"),
    }),
    [],
  );
  const group = useRef<T.Group>(null),
    elapsed = useRef(0);
  useEffect(
    () => () =>
      Object.values(models).forEach((m) => {
        m.geo.dispose();
        m.material.dispose();
      }),
    [models],
  );
  useFrame(({ camera }, dt) => {
    const time = (elapsed.current += calm ? 0 : Math.min(0.085, dt));
    for (const m of Object.values(models)) {
      m.time.value = time;
      m.material.color.setScalar(1 - 0.59 * night.value);
    }
    group.current?.children.forEach((obj, j) => {
      const [kind, cx, cz, rx, rz, speed] = schools[j];
      const angle = time * speed + j * 12.24 + 0.32;
      const x = cx + rx * cos(angle),
        z = cz + rz * sin(angle);
      obj.visible =
        (camera.position.x - x) ** 2 + (camera.position.z - z) ** 2 <
        (kind === "cutter" ? 140 : kind === "gull" ? 130 : 56) ** 2;
      if (!obj.visible) return;
      const y =
        kind === "cutter"
          ? WATER_LEVEL - 0.41 + 0.076 * sin(time * 1.7 + j)
          : kind === "gull"
            ? 10 + sin(time * 0.62 + j) * 1.8 + cos(j) * 3
            : WATER_LEVEL +
              (kind === "ray"
                ? -0.163 + 0.17 * cos(time * 1.2 + j)
                : kind === "shark"
                  ? -0.55 + 0.19 * sin(time * 1.74 + j)
                  : -0.01);
      obj.position.set(x, y, z);
      obj.rotation.set(
        0.07 * cos(time + j),
        Math.atan2(-rx * sin(angle), rz * cos(angle)),
        0.115 * sin(angle * 3),
        "YXZ",
      );
    });
  });
  return (
    <group ref={group}>
      {schools.map(([kind, , , , , , scale], i) => (
        <mesh key={i} geometry={models[kind].geo} material={models[kind].material} scale={scale} />
      ))}
    </group>
  );
}
