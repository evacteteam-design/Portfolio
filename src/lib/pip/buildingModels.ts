import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { BuildingKind } from "./knowledge";
import { mergeParts, transform, type Part } from "./geometry";

export interface Palette {
  wall: THREE.Color;
  roof: THREE.Color;
  accent: THREE.Color;
  trim: string;
  dark: string;
}

export function paletteFor(hue: number, variant = 0): Palette {
  const h = ((hue + variant * 14) % 360) / 360;
  return {
    wall: new THREE.Color().setHSL(h, 0.62, 0.8),
    roof: new THREE.Color().setHSL(((h + 0.04) % 1), 0.66, 0.55),
    accent: new THREE.Color().setHSL(((h + 0.5) % 1), 0.7, 0.62),
    trim: "#fff4e4",
    dark: "#4a3a78",
  };
}

const box = (w: number, h: number, d: number, r = 0.16) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
const cyl = (rt: number, rb: number, h: number, seg = 20) => new THREE.CylinderGeometry(rt, rb, h, seg);
const cone = (r: number, h: number, seg = 20) => new THREE.ConeGeometry(r, h, seg);
const sphere = (r: number) => new THREE.SphereGeometry(r, 24, 16);
const torus = (r: number, t: number) => new THREE.TorusGeometry(r, t, 10, 28);

/** A glowing window panel on a +Z-facing wall. */
function windowPart(x: number, y: number, z: number, w = 0.55, h = 0.75): Part {
  return { geometry: box(w, h, 0.12, 0.08), color: "#ffffff", emit: 1, matrix: transform(x, y, z) };
}

function windowRow(count: number, spacing: number, y: number, z: number, w = 0.55, h = 0.75): Part[] {
  return Array.from({ length: count }, (_, i) => windowPart((i - (count - 1) / 2) * spacing, y, z, w, h));
}

/** Two sloped slabs and a ridge: a gabled roof along the x axis. */
function gable(width: number, depth: number, rise: number, y: number, color: THREE.ColorRepresentation, trim: string): Part[] {
  const run = width / 2 + 0.25;
  const slope = Math.atan2(rise, width / 2);
  const length = Math.hypot(run, rise) + 0.1;
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, rise);
  shape.closePath();
  const prism = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: false, curveSegments: 1 });
  prism.translate(0, 0, -depth / 2);
  return [
    { geometry: prism, color: trim, matrix: transform(0, y - 0.02, 0) },
    { geometry: box(length, 0.3, depth + 0.5, 0.12), color, matrix: transform(-run / 2 + 0.05, y + rise / 2, 0, 0, 0, slope) },
    { geometry: box(length, 0.3, depth + 0.5, 0.12), color, matrix: transform(run / 2 - 0.05, y + rise / 2, 0, 0, 0, -slope) },
    { geometry: cyl(0.16, 0.16, depth + 0.6, 10), color: trim, matrix: transform(0, y + rise + 0.05, 0, Math.PI / 2, 0, 0) },
  ];
}

function door(x: number, w = 0.9, h = 1.5, z = 0): Part[] {
  return [
    { geometry: box(w + 0.3, h + 0.2, 0.16, 0.1), color: "#fff4e4", matrix: transform(x, h / 2 + 0.2, z) },
    { geometry: box(w, h, 0.2, 0.1), color: "#5a3f7a", matrix: transform(x, h / 2 + 0.12, z + 0.05) },
  ];
}

function columns(count: number, span: number, h: number, z: number, y0: number, r = 0.2): Part[] {
  return Array.from({ length: count }, (_, i) => ({
    geometry: cyl(r, r * 1.1, h, 14),
    color: "#fff4e4",
    matrix: transform((i - (count - 1) / 2) * (span / Math.max(1, count - 1)), y0 + h / 2, z),
  }));
}

function crates(): Part[] {
  const colors = ["#ffb35c", "#ff8aa8", "#ffd86a"];
  return [
    { geometry: box(0.9, 0.9, 0.9, 0.1), color: colors[0], matrix: transform(0, 0.45, 0) },
    { geometry: box(0.8, 0.8, 0.8, 0.1), color: colors[1], matrix: transform(0.95, 0.4, 0.2, 0, 0.3, 0) },
    { geometry: box(0.7, 0.7, 0.7, 0.1), color: colors[2], matrix: transform(0.4, 1.25, 0.1, 0, -0.2, 0) },
  ];
}

const move = (parts: Part[], x: number, y: number, z: number, ry = 0): Part[] =>
  parts.map((part) => ({ ...part, matrix: transform(x, y, z, 0, ry, 0).multiply(part.matrix ?? new THREE.Matrix4()) }));

type Builder = (p: Palette) => Part[];

const builders: Record<BuildingKind, Builder> = {
  townhall: (p) => [
    { geometry: box(7, 0.45, 5.4, 0.2), color: p.trim, matrix: transform(0, 0.22, 0) },
    { geometry: box(6, 2.9, 4.2), color: p.wall, matrix: transform(0, 1.9, -0.2) },
    { geometry: box(6.5, 0.4, 4.7, 0.2), color: p.roof, matrix: transform(0, 3.55, -0.2) },
    { geometry: cone(3.6, 1.5, 4), color: p.roof, matrix: transform(0, 4.5, -0.2, 0, Math.PI / 4, 0, 1, 1, 0.78) },
    { geometry: box(1.9, 3.4, 1.9), color: p.wall, matrix: transform(0, 5.0, 0.6) },
    { geometry: cone(1.55, 1.5, 4), color: p.accent, matrix: transform(0, 7.4, 0.6, 0, Math.PI / 4) },
    { geometry: cyl(0.62, 0.62, 0.14, 24), color: "#fff9ee", matrix: transform(0, 5.6, 1.6, Math.PI / 2, 0, 0) },
    { geometry: box(0.1, 0.45, 0.1, 0.03), color: p.dark, matrix: transform(0, 5.78, 1.7) },
    { geometry: box(0.34, 0.1, 0.1, 0.03), color: p.dark, matrix: transform(0.12, 5.6, 1.7) },
    { geometry: cyl(0.05, 0.05, 1.1, 6), color: p.trim, matrix: transform(0, 8.7, 0.6) },
    { geometry: box(0.7, 0.4, 0.06, 0.03), color: p.accent, matrix: transform(0.38, 9.0, 0.6) },
    ...columns(4, 4.2, 2.8, 2.35, 0.45),
    ...door(0, 1.1, 1.6, 1.95),
    ...windowRow(3, 1.4, 2.9, 1.92),
    ...windowRow(2, 3.2, 2.1, 1.92),
  ],
  campus: (p) => [
    { geometry: box(7.4, 0.4, 5.4, 0.2), color: p.trim, matrix: transform(0, 0.2, 0) },
    { geometry: box(2.7, 2.5, 3.4), color: p.wall, matrix: transform(-2.4, 1.65, 0) },
    { geometry: box(2.7, 2.5, 3.4), color: p.wall, matrix: transform(2.4, 1.65, 0) },
    { geometry: box(3.2, 3.2, 3.6), color: p.wall, matrix: transform(0, 2.0, 0) },
    { geometry: cyl(1.55, 1.7, 1.0, 24), color: p.trim, matrix: transform(0, 4.1, 0) },
    { geometry: new THREE.SphereGeometry(1.65, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), color: p.roof, matrix: transform(0, 4.6, 0, 0, 0, 0, 1, 0.9, 1) },
    { geometry: cyl(0.3, 0.3, 0.5, 12), color: p.trim, matrix: transform(0, 6.2, 0) },
    { geometry: sphere(0.22), color: p.accent, matrix: transform(0, 6.6, 0) },
    ...columns(5, 3.2, 2.8, 2.0, 0.4, 0.17),
    ...door(0, 1.1, 1.7, 1.85),
    ...windowRow(2, 1.2, 2.4, 1.72, 0.5, 0.8),
    ...windowRow(2, 1.2, 1.9, 1.75).map((w) => ({ ...w, matrix: transform(-2.4, 0, 0).multiply(w.matrix!) })),
    ...windowRow(2, 1.2, 1.9, 1.75).map((w) => ({ ...w, matrix: transform(2.4, 0, 0).multiply(w.matrix!) })),
  ],
  tower: (p) => [
    { geometry: box(3.4, 1.3, 3.2, 0.2), color: p.wall, matrix: transform(0, 0.65, 0) },
    ...windowRow(3, 0.95, 0.75, 1.62, 0.5, 0.5),
    { geometry: cyl(0.78, 1.0, 3.6, 24), color: p.wall, matrix: transform(0, 3.1, 0) },
    { geometry: torus(0.9, 0.12), color: p.accent, matrix: transform(0, 2.3, 0, Math.PI / 2, 0, 0) },
    { geometry: torus(0.8, 0.12), color: p.accent, matrix: transform(0, 3.4, 0, Math.PI / 2, 0, 0) },
    { geometry: cyl(1.55, 1.1, 1.1, 24), color: p.trim, matrix: transform(0, 5.4, 0) },
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return { geometry: box(0.55, 0.5, 0.12, 0.05), color: "#fff", emit: 1, matrix: transform(Math.sin(a) * 1.5, 5.45, Math.cos(a) * 1.5, 0, a, 0) } as Part;
    }),
    { geometry: cone(1.75, 0.7, 24), color: p.roof, matrix: transform(0, 6.3, 0) },
    { geometry: cyl(0.05, 0.05, 1.1, 6), color: p.trim, matrix: transform(0, 7.2, 0) },
    { geometry: sphere(0.16), color: "#ff6a8a", emit: 1, matrix: transform(0, 7.8, 0) },
  ],
  lab: (p) => [
    { geometry: box(5.2, 2.8, 3.6), color: p.wall, matrix: transform(0, 1.4, 0) },
    { geometry: box(5.7, 0.4, 4.1, 0.18), color: p.roof, matrix: transform(0, 3.0, 0) },
    ...windowRow(4, 1.2, 1.9, 1.84),
    ...door(0, 1.0, 1.4, 1.86).map((part) => ({ ...part, matrix: transform(0, 0, 0).multiply(part.matrix!) })),
    { geometry: cyl(0.34, 0.34, 1.0, 14), color: p.trim, matrix: transform(1.2, 3.7, 0) },
    { geometry: sphere(0.95), color: p.accent, matrix: transform(1.2, 4.6, 0) },
    { geometry: sphere(0.6), color: "#ffffff", emit: 1, matrix: transform(1.2, 4.35, 0.5, 0, 0, 0, 0.5, 0.5, 0.3) },
    { geometry: cyl(0.28, 0.28, 0.9, 12), color: p.dark, matrix: transform(-1.6, 3.6, -0.6) },
    { geometry: cyl(0.28, 0.28, 0.9, 12), color: p.dark, matrix: transform(-0.7, 3.6, -0.6) },
  ],
  civic: (p) => [
    { geometry: box(7, 0.4, 5.2, 0.2), color: p.trim, matrix: transform(0, 0.2, 0) },
    { geometry: box(6, 3.0, 3.8), color: p.wall, matrix: transform(0, 1.9, -0.3) },
    { geometry: box(6.5, 0.35, 4.3, 0.16), color: p.trim, matrix: transform(0, 3.55, -0.3) },
    ...gable(5.8, 3.9, 1.5, 3.7, p.roof, p.trim).map((part) => ({ ...part, matrix: transform(0, 0, 0.45).multiply(part.matrix!) })),
    ...columns(5, 4.8, 2.9, 2.0, 0.4),
    ...door(0, 1.0, 1.7, 1.55),
    ...windowRow(2, 3.4, 2.3, 1.58, 0.6, 0.9),
    { geometry: cyl(0.06, 0.06, 1.0, 6), color: p.trim, matrix: transform(0, 6.0, 0.75) },
    { geometry: box(0.6, 0.34, 0.05, 0.02), color: p.accent, matrix: transform(0.34, 6.3, 0.75) },
  ],
  modules: (p) => [
    { geometry: box(4.6, 0.4, 4.6, 0.2), color: p.trim, matrix: transform(0, 0.2, 0) },
    { geometry: box(3.6, 2.2, 3.6, 0.35), color: p.wall, matrix: transform(0, 1.5, 0) },
    { geometry: box(2.8, 1.8, 2.8, 0.35), color: new THREE.Color(p.accent), matrix: transform(0.5, 3.4, -0.2, 0, 0.25, 0) },
    { geometry: box(2.0, 1.5, 2.0, 0.3), color: p.roof, matrix: transform(-0.3, 5.0, 0.2, 0, -0.2, 0) },
    { geometry: torus(0.6, 0.12), color: p.trim, matrix: transform(-0.3, 6.1, 0.2, Math.PI / 2, 0, 0) },
    ...windowRow(2, 1.3, 1.6, 1.82, 0.7, 0.8),
    ...windowRow(2, 1.0, 3.4, 1.42, 0.5, 0.6).map((w) => ({ ...w, matrix: transform(0.5, 0, 0).multiply(w.matrix!) })),
    ...door(0, 0.9, 1.1, 1.82),
  ],
  shop: (p) => [
    { geometry: box(4.0, 2.5, 3.2), color: p.wall, matrix: transform(0, 1.25, 0) },
    ...gable(4.0, 3.2, 1.5, 2.5, p.roof, p.trim),
    ...windowRow(2, 2.0, 1.55, 1.64, 0.9, 0.9),
    ...door(1.4, 0.8, 1.3, 1.62),
    { geometry: box(2.4, 0.12, 1.0, 0.05), color: p.accent, matrix: transform(-0.9, 2.15, 2.0, 0.35, 0, 0) },
    { geometry: box(0.6, 0.12, 1.0, 0.05), color: "#fff4e4", matrix: transform(-1.6, 2.15, 2.0, 0.35, 0, 0) },
    { geometry: box(0.6, 0.12, 1.0, 0.05), color: "#fff4e4", matrix: transform(-0.2, 2.15, 2.0, 0.35, 0, 0) },
    { geometry: cyl(0.07, 0.07, 2.2, 8), color: p.dark, matrix: transform(2.4, 1.1, 2.0) },
    { geometry: box(1.2, 0.8, 0.12, 0.06), color: p.trim, matrix: transform(2.4, 2.3, 2.0) },
    { geometry: sphere(0.2), color: p.accent, emit: 1, matrix: transform(2.4, 2.3, 2.1) },
  ],
  lighthouse: (p) => [
    { geometry: sphere(1.8), color: "#9a8fc8", matrix: transform(0, 0.3, 0, 0, 0, 0, 1, 0.5, 1) },
    { geometry: cyl(0.8, 1.2, 6.0, 28), color: p.wall, matrix: transform(0, 3.2, 0) },
    ...[1.6, 3.2, 4.8].map((y) => ({ geometry: cyl(0.88 - y * 0.06, 0.95 - y * 0.065, 0.8, 28), color: p.accent, matrix: transform(0, y + 0.7, 0) }) as Part),
    { geometry: cyl(1.25, 1.1, 0.25, 28), color: p.trim, matrix: transform(0, 6.3, 0) },
    { geometry: cyl(0.65, 0.65, 0.95, 24), color: "#ffffff", emit: 1, matrix: transform(0, 6.9, 0) },
    { geometry: new THREE.SphereGeometry(0.85, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), color: p.roof, matrix: transform(0, 7.35, 0) },
    ...door(0, 0.7, 1.1, 1.16).map((part) => ({ ...part, matrix: transform(0, 0, 0).multiply(part.matrix!) })),
  ],
  observatory: (p) => [
    { geometry: cyl(2.3, 2.5, 2.4, 32), color: p.wall, matrix: transform(0, 1.2, 0) },
    { geometry: new THREE.SphereGeometry(2.35, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), color: p.roof, matrix: transform(0, 2.4, 0) },
    { geometry: box(0.9, 2.3, 0.5, 0.1), color: p.dark, matrix: transform(0, 4.0, 1.7, -0.7, 0, 0) },
    { geometry: cyl(0.32, 0.4, 2.8, 14), color: p.trim, matrix: transform(0, 4.4, 2.1, 0.9, 0, 0) },
    { geometry: torus(2.4, 0.14), color: p.trim, matrix: transform(0, 2.45, 0, Math.PI / 2, 0, 0) },
    ...door(0, 0.9, 1.3, 2.3).map((part) => ({ ...part, matrix: transform(0, 0, 0).multiply(part.matrix!) })),
    { geometry: sphere(0.28), color: p.accent, emit: 1, matrix: transform(0, 4.95, 0) },
    ...[-1.2, 1.2].map((x) => windowPart(x, 1.4, 2.12, 0.5, 0.6)),
  ],
  workshop: (p) => [
    { geometry: box(5.4, 2.5, 3.6), color: p.wall, matrix: transform(0, 1.25, 0) },
    ...[-1.8, 0, 1.8].map((x) => ({ geometry: box(1.6, 0.3, 3.9, 0.1), color: p.roof, matrix: transform(x, 3.0, 0, 0, 0, -0.45) }) as Part),
    ...[-1.8, 0, 1.8].map((x) => ({ geometry: box(0.3, 1.0, 3.9, 0.08), color: p.wall, matrix: transform(x - 0.65, 2.9, 0) }) as Part),
    { geometry: cyl(0.4, 0.45, 1.9, 14), color: p.dark, matrix: transform(2.2, 3.4, -1.0) },
    { geometry: torus(0.75, 0.2), color: p.accent, matrix: transform(-2.2, 3.7, 1.0, Math.PI / 2, 0, 0) },
    ...Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      return { geometry: box(0.32, 0.3, 0.4, 0.05), color: p.accent, matrix: transform(-2.2 + Math.cos(a) * 0.95, 3.7 + Math.sin(a) * 0.95, 1.0, 0, 0, a) } as Part;
    }),
    ...windowRow(3, 1.5, 1.7, 1.84, 0.8, 0.8),
    ...door(1.9, 0.9, 1.3, 1.82).map((part) => ({ ...part, matrix: transform(0, 0, 0).multiply(part.matrix!) })),
    ...move(crates(), -2.8, 0, 2.2),
  ],
  library: (p) => [
    { geometry: box(5.0, 2.7, 3.4), color: p.wall, matrix: transform(0, 1.35, 0) },
    ...gable(5.0, 3.4, 2.1, 2.7, p.roof, p.trim),
    ...[-1.7, -0.57, 0.57, 1.7].map((x) => windowPart(x, 1.7, 1.74, 0.62, 1.3)),
    ...door(0, 1.0, 1.1, 1.72).map((part) => ({ ...part, matrix: transform(0, 0, 0).multiply(part.matrix!) })),
    { geometry: box(0.9, 0.22, 0.6, 0.05), color: "#ff8aa8", matrix: transform(-2.9, 0.15, 2.1) },
    { geometry: box(0.9, 0.22, 0.6, 0.05), color: "#6bd0ff", matrix: transform(-2.9, 0.37, 2.1, 0, 0.2, 0) },
    { geometry: box(0.9, 0.22, 0.6, 0.05), color: "#ffd86a", matrix: transform(-2.9, 0.59, 2.1, 0, -0.1, 0) },
    { geometry: sphere(0.25), color: p.accent, emit: 1, matrix: transform(0, 4.95, 0) },
  ],
  warehouse: (p) => [
    { geometry: box(6.6, 2.3, 3.8), color: p.wall, matrix: transform(0, 1.15, 0) },
    { geometry: cyl(2.1, 2.1, 6.9, 28), color: p.roof, matrix: transform(0, 2.3, 0, 0, 0, Math.PI / 2, 1, 1, 0.6) },
    { geometry: box(3.0, 1.9, 0.2, 0.08), color: p.dark, matrix: transform(0, 1.05, 1.92) },
    ...Array.from({ length: 5 }, (_, i) => ({ geometry: box(2.8, 0.07, 0.1, 0.02), color: "#7a65b0", matrix: transform(0, 0.5 + i * 0.35, 2.03) }) as Part),
    ...windowRow(3, 1.4, 2.0, 1.92, 0.5, 0.3).map((w) => ({ ...w, matrix: transform(0, 0.55, 0).multiply(w.matrix!) })),
    ...move(crates(), 3.8, 0, 2.0),
    ...move(crates(), -4.0, 0, 1.4, 0.7),
  ],
  arcade: (p) => [
    { geometry: box(5.2, 2.8, 3.6), color: p.wall, matrix: transform(0, 1.4, 0) },
    ...[-2.6, 2.6].flatMap((x) => [
      { geometry: cyl(0.95, 1.05, 4.0, 20), color: p.wall, matrix: transform(x, 2.0, -0.5) } as Part,
      { geometry: cone(1.25, 1.5, 20), color: p.roof, matrix: transform(x, 4.75, -0.5) } as Part,
    ]),
    { geometry: box(5.6, 0.35, 4.0, 0.16), color: p.roof, matrix: transform(0, 3.0, 0) },
    { geometry: cyl(0.1, 0.1, 1.5, 8), color: p.dark, matrix: transform(0, 3.9, 0.3) },
    { geometry: sphere(0.62), color: p.accent, emit: 1, matrix: transform(0, 4.9, 0.3) },
    ...windowRow(3, 1.3, 1.9, 1.84, 0.8, 0.9),
    ...door(0, 1.0, 1.3, 1.84).map((part) => ({ ...part, matrix: transform(0, 0, 0).multiply(part.matrix!) })),
    ...Array.from({ length: 6 }, (_, i) => ({ geometry: box(0.5, 0.12, 0.1, 0.04), color: i % 2 ? "#ffd86a" : "#ff8aa8", emit: 0, matrix: transform(-1.25 + i * 0.5, 2.85, 1.9) }) as Part),
  ],
  gym: (p) => [
    { geometry: box(5.0, 2.3, 3.4), color: p.wall, matrix: transform(0, 1.15, 0) },
    { geometry: box(5.4, 0.35, 3.8, 0.16), color: p.roof, matrix: transform(0, 2.4, 0) },
    ...windowRow(3, 1.4, 1.5, 1.74, 0.9, 0.7),
    ...door(1.9, 0.8, 1.2, 1.72).map((part) => ({ ...part, matrix: transform(0, 0, 0).multiply(part.matrix!) })),
    { geometry: cyl(0.16, 0.16, 3.6, 12), color: "#d6d0f0", matrix: transform(0, 3.7, 0, 0, 0, Math.PI / 2) },
    ...[-1.9, 1.9].flatMap((x) => [
      { geometry: cyl(0.78, 0.78, 0.45, 20), color: p.accent, matrix: transform(x, 3.7, 0, 0, 0, Math.PI / 2) } as Part,
      { geometry: cyl(0.55, 0.55, 0.45, 20), color: p.dark, matrix: transform(x * 0.8, 3.7, 0, 0, 0, Math.PI / 2) } as Part,
    ]),
  ],
  cottage: (p) => [
    { geometry: box(3.6, 2.4, 3.0), color: p.wall, matrix: transform(0, 1.2, 0) },
    ...gable(3.6, 3.0, 1.4, 2.4, p.roof, p.trim),
    ...windowRow(2, 1.8, 1.5, 1.54, 0.8, 0.8),
    ...door(0, 0.8, 1.2, 1.52).map((part) => ({ ...part, matrix: transform(0, -0.0, 0).multiply(part.matrix!) })),
  ],
};

export function buildingGeometry(kind: BuildingKind, hue: number, variant = 0) {
  const palette = paletteFor(hue, variant);
  return mergeParts(builders[kind](palette));
}

/** Approximate height of a finished building, used to place beacons and labels above it. */
export const BUILDING_HEIGHT: Record<BuildingKind, number> = {
  townhall: 9.4,
  campus: 7.2,
  tower: 8.1,
  lab: 5.6,
  civic: 6.9,
  modules: 6.2,
  shop: 4.6,
  lighthouse: 8.3,
  observatory: 5.5,
  workshop: 4.8,
  library: 5.6,
  warehouse: 4.6,
  arcade: 6.4,
  gym: 4.8,
  cottage: 4.0,
};
