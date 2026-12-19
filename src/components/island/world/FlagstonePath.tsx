"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { islandHeight, pathCentre } from "@/lib/island/world/island-layout";

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise(x: number, y: number) {
  const i = Math.floor(x), j = Math.floor(y);
  const u = THREE.MathUtils.smoothstep(x - i, 0, 1), v = THREE.MathUtils.smoothstep(y - j, 0, 1);
  const a = THREE.MathUtils.lerp(hash(i, j), hash(i + 1, j), u);
  const b = THREE.MathUtils.lerp(hash(i, j + 1), hash(i + 1, j + 1), u);
  return THREE.MathUtils.lerp(a, b, v);
}

function stonePaint() {
  const size = 256, data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const wash = noise(u * 7, v * 7), grain = noise(u * 34, v * 34);
    const line = Math.abs(Math.sin(u * 8 + v * 11 + wash * 2.4 + grain * 0.18));
    const vein = 1 - THREE.MathUtils.smoothstep(line, 0.02, 0.12);
    const value = Math.min(248, 160 + wash * 50 + grain * 24 + hash(x, y) * 8 + vein * 22);
    data.set([value + 7, value + 4, value, 255], 4 * (y * size + x));
  }
  const map = new THREE.DataTexture(data, size, size);
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

function flagstones() {
  const positions: number[] = [], colors: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let i = 0; i < 10; i++) {
    const z = -0.8 + i * 1.7, x = pathCentre(z) + Math.sin(i * 2) * 0.2, ground = islandHeight(x, z);
    const tint = new THREE.Color(["#e9d8bd", "#d2d7cd", "#ead2b6", "#d4c9bd"][i % 4]);
    const start = positions.length / 3, sides = 14, yaw = (hash(i, 3) - 0.5) * 0.8;
    for (const [radius, height, light] of [[0.92, -0.045, 0.55], [1, 0.035, 0.76], [0.87, 0.093, 1]]) {
      for (let j = 0; j < sides; j++) {
        const angle = j / sides * 2 * Math.PI, edge = radius * (0.85 + hash(i, j) * 0.22);
        const u = Math.cos(angle) * edge, v = Math.sin(angle) * edge;
        const dx = u * (0.84 + hash(i, 20) * 0.22), dz = v * (0.52 + hash(i, 21) * 0.15);
        positions.push(x + dx * Math.cos(yaw) - dz * Math.sin(yaw), ground + height + hash(i, j) * 0.018, z + dx * Math.sin(yaw) + dz * Math.cos(yaw));
        uvs.push(0.5 + u * 0.44, 0.5 + v * 0.44);
        colors.push(tint.r * light, tint.g * light, tint.b * light);
      }
    }
    for (let j = 0; j < sides; j++) {
      const k = (j + 1) % sides;
      for (let ring = 0; ring < 2; ring++) {
        const base = start + ring * sides;
        indices.push(base + j, base + j + sides, base + k, base + k, base + j + sides, base + k + sides);
      }
      if (j > 0 && j < sides - 1) indices.push(start + 2 * sides, start + 2 * sides + k, start + 2 * sides + j);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function FlagstonePath() {
  const geometry = useMemo(() => flagstones(), []);
  const map = useMemo(() => stonePaint(), []);
  useEffect(() => () => { geometry.dispose(); map.dispose(); }, [geometry, map]);
  return <mesh receiveShadow geometry={geometry}><meshLambertMaterial vertexColors map={map} /></mesh>;
}
