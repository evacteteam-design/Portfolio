"use client";
import { useEffect, useMemo } from "react";
import * as T from "three";
import { night } from "@/lib/island/world/night";
import { buildings, seabed, trails } from "@/lib/island/world/channels";
import { pathCentre, PIP_PERCH } from "@/lib/island/world/island-layout";
import { pathLamps } from "./IslandLights";
import { clayStock, randomSequence } from "./clay";
import { orchard, trailDistance } from "@/lib/island/world/grove";

export function terrainMesh() {
  const grid = 1,
    width = 168,
    height = 148,
    minX = -84,
    minZ = -99;
  const geometry = new T.PlaneGeometry(width, height, width * grid, height * grid);
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, 0, minZ + height / 2);
  const v = geometry.attributes.position;
  const colors = new T.BufferAttribute(new Float32Array(v.count * 3), 3);
  const shadow = new Float32Array(v.count),
    rng = randomSequence(882);
  function shade(x: number, z: number, r: number, opacity = 0.55) {
    const u = (x - minX) * grid,
      k = (z - minZ) * grid,
      reach = r * grid;
    for (let row = Math.max(0, Math.floor(k - reach)); row <= Math.min(height * grid, k + reach); row++)
      for (let col = Math.max(0, Math.floor(u - reach)); col <= Math.min(width * grid, u + reach); col++) {
        const index = row * (width * grid + 1) + col;
        const d = ((col - u) ** 2 + (row - k) ** 2) / reach ** 2;
        shadow[index] = Math.max(shadow[index], opacity * (1 - T.MathUtils.smoothstep(d, 0, 1)));
      }
  }
  for (const t of orchard) shade(t.x + 0.18 * t.h, t.z - 0.11 * t.h, t.h * 0.62);
  for (const b of buildings) shade(b.x, b.z, b.radius * 1.78, 0.7);
  for (let x = -9; x <= 9; x++) shade(x, -2.65, 1.5, 0.65);
  for (const p of pathLamps) shade(p.x, p.z, 0.55);
  shade(PIP_PERCH.x, PIP_PERCH.z, 0.66);
  const sea = new T.Color("#0a92ab"),
    grass = new T.Color("#6cae26"),
    sun = new T.Color("#c4cf31");
  const sand = new T.Color("#ffdd94"),
    trail = new T.Color("#fac05b"),
    shadeColor = new T.Color();
  const { sin, cos, abs } = Math;
  for (let i = 0; i < v.count; i++) {
    const x = v.getX(i),
      z = v.getZ(i),
      y = seabed(x, z);
    v.setY(i, y);
    const variation = 0.44 + 0.24 * sin(x * 0.68 + z * 0.28) + 0.17 * cos(z * 0.59) + 0.12 * sin(x * 2 + z);
    const beach = T.MathUtils.smoothstep(y, -0.12, 0.055);
    const d = Math.min(
      z > -2.7 && z < 21 ? abs(x - pathCentre(z)) : Infinity,
      abs(x) < 78 && z < 10 ? trailDistance(x, z, trails) : Infinity,
    );
    shadeColor
      .copy(grass)
      .lerp(sun, variation)
      .lerp(sand, 1 - beach);
    shadeColor.lerp(
      trail,
      (1 - T.MathUtils.smoothstep(d + 0.09 * sin(z * 2 + x), 1.02, 1.72)) * T.MathUtils.smoothstep(y, -0.19, 0.035),
    );
    shadeColor.lerp(sea, T.MathUtils.smoothstep(-y, 0.42, 1.55));
    shadeColor.multiplyScalar((1 - shadow[i]) * (0.95 + rng() * 0.095));
    colors.setXYZ(i, shadeColor.r, shadeColor.g, shadeColor.b);
  }
  geometry.setAttribute("color", colors);
  geometry.computeVertexNormals();
  return geometry;
}
export function IslandGround() {
  const { material, geometry } = useMemo(() => {
    const material = clayStock().material;
    const base = material.onBeforeCompile;
    material.customProgramCacheKey = () => "clay-coast";
    material.onBeforeCompile = (s, renderer) => {
      base.call(material, s, renderer);
      s.uniforms.dusk = night;
      s.uniforms.lamps = { value: pathLamps.slice(0, 4).map(({ x, z }) => new T.Vector2(x, z)) };
      s.fragmentShader =
        "uniform float dusk;uniform vec2 lamps[4];\n" +
        s.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
       float pool=0.;
       for(int i=0;i<4;i++){
        vec2 d=clayPos.xz-lamps[i];
        pool+=exp(-dot(d,d)*.54)+exp(-dot(d,d)*6.);
       }
       outgoingLight+=pool*dusk*vec3(.92,.42,.058)*(.11+diffuseColor.g);
       #include <opaque_fragment>
     `,
        );
    };
    return { material, geometry: terrainMesh() };
  }, []);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return <mesh receiveShadow geometry={geometry} material={material} />;
}
