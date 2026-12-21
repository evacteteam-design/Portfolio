"use client";
import { useEffect, useMemo } from "react";
import * as T from "three";
import { landmarks } from "@/lib/island/world/landmarks";
import { seabed } from "@/lib/island/world/channels";
import { Clay, clayStock, cedar, honey } from "./clay";

const signs = [
  ...landmarks.map((p) => ({
    label: p.title,
    x: p.x,
    y: p.y + 4.17,
    z: p.z - (p.id === "mill" ? 0.72 : 0.68),
    wide: p.id === "studio" ? 4.49 : 3.19,
    post: false,
  })),
  { label: "←  Library", x: -2.58, y: 1.45 + seabed(-2.58, 4), z: 4, wide: 2.17, post: true },
  { label: "Workshop  →", x: 2.58, y: 1.45 + seabed(2.58, 4), z: 4, wide: 2.17, post: true },
  { label: "←  Windmill", x: -31, y: 1.63 + seabed(-31, 2.48), z: 2.48, wide: 2.59, post: true },
  { label: "Studio  →", x: 30, y: 1.63 + seabed(30, 2.5), z: 2.5, wide: 2.59, post: true },
  { label: "Lighthouse", x: -2.3, y: 1.68 + seabed(-2.3, -24), z: -24, wide: 2.73, post: true },
];
function lettering() {
  const g = new Clay(),
    letters = new T.BufferGeometry();
  const xyz: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  const canvas = document.createElement("canvas");
  const width = 512,
    height = 112;
  canvas.width = width;
  canvas.height = height * signs.length;
  const ctx = canvas.getContext("2d")!;
  const font = getComputedStyle(document.body).getPropertyValue("--type-primary").trim() || "system-ui";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  signs.forEach(({ x, y, z, wide, label, post }, i) => {
    const h = post ? 0.53 : 0.78;
    if (post) g.drum(cedar, x, y - 0.86, z, 0.085, 0.107, 1.84, 10);
    g.soft("#8f4523", x, y, z, wide + 0.094, h + 0.099, 0.218);
    g.soft("#07585b", x, y, z + 0.105, wide, h, 0.19);
    for (const s of [-1, 1]) g.bead(honey, x + s * (wide * 0.5 - 0.102), y, z + 0.213, 0.044);
    ctx.font = "700 " + Math.floor((((80 * h) / 0.78) * 3.2) / wide) + "px " + font;
    ctx.fillStyle = "#fff0bf";
    ctx.fillText(label, width * 0.5, (i + 0.51) * height, width * 0.89);
    const a = i * 4,
      d = 0.435 * wide,
      b = 0.45 * h;
    xyz.push(x - d, y - b, z + 0.21, x + d, y - b, z + 0.21, x + d, y + b, z + 0.21, x - d, y + b, z + 0.21);
    const low = 1 - (i + 1) / signs.length,
      high = 1 - i / signs.length;
    uv.push(0, low, 1, low, 1, high, 0, high);
    index.push(a, a + 1, a + 2, a, a + 2, a + 3);
  });
  letters.setAttribute("position", new T.Float32BufferAttribute(xyz, 3));
  letters.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  letters.setIndex(index);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return { planks: g.geometry(), paint: clayStock().material, texture, letters };
}
export function Wayfinding() {
  const art = useMemo(() => lettering(), []);
  useEffect(() => () => Object.values(art).forEach((x) => x.dispose()), [art]);
  return (
    <>
      <mesh geometry={art.planks} material={art.paint} />
      <mesh geometry={art.letters}>
        <meshBasicMaterial map={art.texture} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </>
  );
}
