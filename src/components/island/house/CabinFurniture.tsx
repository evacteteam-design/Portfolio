"use client";
import { useMemo, useEffect } from "react";
import { FURNITURE } from "@/lib/island/house/house-layout";
import { axis, lens } from "@/lib/island/skills/eyepiece";
import { Clay, clayStock, cream, cedar, teal, coral, honey, ink, type XYZ } from "../world/clay";

function furnish() {
  const g = new Clay(),
    brass = "#dfa144";
  const wood = "#b76331";
  function place(name: string, build: () => void) {
    const { position, rotation = 0 } = FURNITURE[name];
    g.at(...position, rotation + Math.PI / 2, build);
  }
  function table(width: number, h: number, depth: number) {
    g.soft(wood, 0, h - 0.07, 0, width, 0.14, depth);
    for (const s of [-1, 1])
      for (const d of [-1, 1])
        g.soft(cedar, (width / 2 - 0.095) * s, h / 2 - 0.056, (depth / 2 - 0.09) * d, 0.126, h - 0.09, 0.138);
  }
  place("bookshelf", () => {
    g.soft(cedar, 0, 1.24, -0.289, 1.45, 2.48, 0.144);
    for (const s of [-1, 1]) g.soft(wood, s * 0.672, 1.26, 0, 0.13, 2.52, 0.732);
    for (let j = 0; j < 6; j++) {
      g.soft(wood, 0, 0.083 + j * 0.472, 0, 1.45, 0.097, 0.74);
      if (j === 5) break;
      for (let k = 0; k < 8; k++) {
        const h = 0.286 + 0.079 * Math.sin(k * 3.5 + j);
        g.soft(
          [teal, coral, honey, cream, "#41748d"][(k + 2 * j) % 5],
          k * 0.145 - 0.502,
          0.134 + j * 0.472 + h / 2,
          0.09,
          0.139,
          h,
          0.42,
        );
        g.box(brass, k * 0.145 - 0.502, 0.194 + j * 0.472, 0.303, 0.129, 0.024, 0.012);
      }
    }
  });
  place("chest", () => {
    g.soft(cedar, 0, 0.39, 0, 1.2, 0.756, 0.88);
    g.soft(wood, 0, 0.762, 0, 1.24, 0.26, 0.91);
    for (const s of [-1, 1]) g.soft(brass, s * 0.44, 0.46, 0, 0.065, 0.91, 0.942);
    g.soft(brass, 0, 0.642, 0.467, 0.188, 0.224, 0.044);
    g.bead(ink, 0, 0.658, 0.497, 0.033);
  });
  place("desk", () => table(2.18, 1.235, 1.26));
  place("workbench", () => {
    table(1.56, 0.96, 0.97);
    g.soft(teal, 0, 1.152, -0.414, 1.56, 0.39, 0.11);
    for (let j = 0; j < 5; j++)
      g.soft([cream, coral, honey, ink, teal][j], j * 0.24 - 0.51, 1.05, -0.21, 0.21, 0.15, 0.18);
  });
  place("laptop", () => {
    g.soft("#25394b", 0, 0.037, 0, 0.62, 0.064, 0.56);
    g.soft(ink, 0, 0.243, -0.23, 0.62, 0.42, 0.05, -0.12);
    g.soft("#79dcff", 0, 0.242, -0.208, 0.565, 0.361, 0.028, -0.12);
    for (let k = 0; k < 3; k++)
      g.soft(cream, -0.048, 0.31 - k * 0.08, -0.19 + 0.01 * k, 0.33 - 0.065 * k, 0.032, 0.01);
  });
  place("mug", () => {
    g.drum(coral, 0, 0.11, 0, 0.121, 0.111, 0.22);
    g.ring(cream, 0.127, 0.12, 0, 0.07, 0.022);
    g.bead(ink, 0, 0.219, 0, 0.104, 0.009, 0.103);
  });
  place("bed", () => {
    g.soft(cedar, 0, 0.29, 0, 2.03, 0.55, 2.87);
    g.soft(cream, 0, 0.696, 0, 2.08, 0.496, 2.84);
    g.soft("#ee673c", 0, 0.84, 0.44, 2.148, 0.323, 2.124);
    g.soft("#ffab4e", 0, 0.941, -0.348, 2.15, 0.213, 0.364);
    for (const s of [-1, 1]) g.soft("#fff6df", 0.49 * s, 1, -0.981, 0.91, 0.276, 0.615);
  });
  place("lamp", () => {
    g.drum(teal, 0, 0.064, 0, 0.162, 0.184, 0.13);
    g.drum(brass, 0, 0.34, 0, 0.037, 0.046, 0.5);
    g.drum(honey, 0, 0.54, 0, 0.165, 0.268, 0.334);
  });
  place("book", () => {
    g.soft("#176066", 0, 0.062, 0, 0.551, 0.123, 0.398);
    g.box(honey, -0.17, 0.124, 0, 0.042, 0.008, 0.377);
  });
  place("clock", () => {
    g.bead(cream, 0, 0, 0.05, 0.32, 0.32, 0.059);
    g.ring(cedar, 0, 0, 0.085, 0.328, 0.038);
    g.line(ink, 0.017, [0, 0, 0.135], [0.14, 0.088, 0.135]);
    g.line(ink, 0.01, [0, 0, 0.135], [-0.13, 0.197, 0.135]);
  });
  place("cat", () => {
    g.oval("#e6892c", 0, 0.163, 0, 0.318, 0.165, 0.196);
    g.bead(cream, 0.22, 0.236, 0.08, 0.152);
    for (const s of [-1, 1]) {
      g.drum(cedar, 0.22 + s * 0.079, 0.373, 0.08, 0.01, 0.076, 0.13);
      g.bead(ink, 0.22 + s * 0.056, 0.248, 0.222, 0.018);
    }
  });
  // The same axis drives the eyepiece transition and the sculpted telescope.
  const p = (t: number): XYZ => [lens.x - t * axis.x, lens.y - t * axis.y, lens.z - t * axis.z];
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    g.line(cedar, 0.046, [8.05 + 0.39 * Math.sin(a), 0.2, -5.6 + 0.49 * Math.cos(a)], p(0.649));
  }
  g.line(ink, 0.086, p(0.035), p(0.275), 20);
  g.line(brass, 0.164, p(0.265), p(1.07), 24);
  for (const d of [0.25, 0.56, 1.03]) g.line(teal, 0.196, p(d), p(d + 0.066), 24);
  g.line(ink, 0.15, p(1.081), p(1.121), 20);
  return { geometry: g.geometry(), material: clayStock().material };
}
export function CabinFurniture() {
  const art = useMemo(() => furnish(), []);
  useEffect(
    () => () => {
      art.material.dispose();
      art.geometry.dispose();
    },
    [art],
  );
  return <mesh {...art} receiveShadow />;
}
