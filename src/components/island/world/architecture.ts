import { Clay, cedar, honey, cream, ink, teal, coral, randomSequence, type XYZ } from "./clay";
import { buildings, DECK, PORTS, seabed } from "@/lib/island/world/channels";
import { bloom } from "./garden";
const { sin, cos, PI } = Math;
const tiles = ["#eb532c", "#f16836", "#c83c22", "#e64b22", "#ff793e"];
const gold = "#f4a439",
  ocean = "#207e96",
  ivory = "#ffe2a1";

export function tileRoof(g: Clay, width: number, depth: number, y: number, rise: number, color?: string) {
  const slope = Math.atan2(rise, width),
    length = Math.hypot(rise, width);
  const rng = randomSequence(46);
  const rows = Math.ceil(length / 0.97),
    cols = Math.ceil((depth * 2) / 0.62);
  for (const s of [-1, 1]) {
    g.box(color ?? "#b7371e", s * width * 0.5, y + rise * 0.5, 0, length, 0.26, depth * 2, 0, 0, -s * slope);
    for (let i = 0; i < cols; i++) {
      const z = ((i + 0.5) * depth * 2) / cols - depth;
      for (let j = 0; j < rows; j++) {
        const t = (j + 0.52) / rows;
        g.oval(
          color ?? tiles[Math.floor(rng() * tiles.length)],
          s * width * t,
          y + 0.13 + rise * (1 - t),
          z,
          (length / rows) * 0.79,
          0.224,
          (depth / cols) * 1.24,
          0,
          0,
          -s * slope,
        );
      }
    }
    for (const d of [-1, 1])
      g.line(cedar, 0.147, [0, y + rise - 0.18, d * depth], [s * width, y - 0.16, d * depth], 10);
  }
  g.line(color ?? coral, 0.265, [0, y + rise + 0.13, -depth - 0.2], [0, y + rise + 0.13, depth + 0.2], 14);
}
export function gable(g: Clay, w: number, y: number, rise: number, depth: number) {
  for (const s of [-1, 1]) {
    g.sheet(
      cream,
      [-w, y - 0.15, s * depth],
      [w, y - 0.15, s * depth],
      [0.01, y + rise, s * depth],
      [-0.01, y + rise, s * depth],
    );
  }
}
export function porthole(g: Clay, lights: Clay, x: number, y: number, z: number, r: number) {
  g.bead(ink, x, y, z, r * 1.09, r * 1.09, 0.16);
  lights.bead("#b5e4ff", x, y, z + 0.09, r, r, 0.12);
  g.ring(gold, x, y, z + 0.18, r, 0.067 * r + 0.021);
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    g.line(
      gold,
      0.018 * r + 0.019,
      [x + r * 0.24 * cos(a), y + r * 0.24 * sin(a), z + 0.24],
      [x + r * cos(a), y + r * sin(a), z + 0.2],
    );
  }
  g.ring(honey, x, y, z + 0.245, r * 0.253, 0.039 * r + 0.013);
}
export function doorway(g: Clay, z: number, open = false) {
  if (!open) {
    g.soft(cedar, 0, 1.36, z, 2.04, 2.82, 0.22);
    g.bead(cedar, 0, 2.66, z, 1.04, 0.97, 0.12);
    for (let i = -3; i <= 3; i++) g.soft(i % 2 ? "#bb6333" : "#a6582e", i * 0.28, 1.39, z + 0.12, 0.27, 2.76, 0.1);
    g.bead(honey, 0.67, 1.45, z + 0.21, 0.11);
  }
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) * PI) / 12;
    g.soft(i % 2 ? ivory : "#ffda8b", cos(a) * 1.115, 2.51 + sin(a) * 0.99, z + 0.058, 0.42, 0.31, 0.42, 0, 0, a);
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 6; i++)
      g.soft(i % 2 ? "#f6b571" : ivory, s * 1.117, 0.21 + i * 0.417, z + 0.056, 0.4, 0.423, 0.43);
  // A shallow fanlight stays above the opening as the door swings in.
  g.bead(cedar, 0, 2.91, z, 0.91, 0.44, 0.165);
  g.bead(ocean, 0, 2.91, z + 0.12, 0.747, 0.33, 0.1);
  for (let j = -1; j <= 1; j++) g.box(honey, j * 0.38, 2.91, z + 0.23, 0.046, 0.58, 0.05);
  g.box(cedar, 0, 2.54, z + 0.23, 1.93, 0.15, 0.19);
}
export function vines(g: Clay, x: number, y: number, z: number, span: number, drop: number, count: number) {
  const rng = randomSequence(Math.round(171 + y * 67));
  for (let j = 0; j < count; j++) {
    const a = j / count;
    const u = x + span * a + 0.29 * cos(j * 2.17),
      v = y - drop * a * a + 0.52 * rng();
    g.rock(j % 3 ? "#388436" : "#72a529", u, v, z, 0.3, 0.26, 0.24, j);
    if (j % 2 === 1) bloom(g, u, v + 0.09, z + 0.197, 0.194 + rng() * 0.108, j % 5 ? "#f22157" : "#ff9487");
  }
}
export function neighbourhood() {
  const g = new Clay(),
    lights = new Clay();
  for (const port of PORTS.slice(1))
    g.at(port.start.x, 0, port.start.z, port.yaw, () => {
      for (let j = 0; j < 18; j++)
        g.soft(j % 2 ? "#d68846" : "#e59d53", 0, DECK - 0.11, 0.25 + j * 0.5, 2.68, 0.22, 0.508);
      for (let i = 0; i < 4; i++)
        for (const s of [-1, 1]) {
          g.drum(cedar, 1.26 * s, -0.42, i * 2.86, 0.132, 0.16, 2.86);
          g.ring(ivory, 1.26 * s, 0.842, i * 2.86, 0.136, 0.04, PI / 2);
        }
    });
  for (const [j, b] of buildings.entries()) {
    const y = seabed(b.x, b.z);
    g.at(b.x, y, b.z, 0, () =>
      lights.at(b.x, y, b.z, 0, () => {
        if (b.id === "beacon" || b.id === "mill") {
          const beacon = b.id === "beacon",
            h = beacon ? 13 : 9;
          for (let k = 0; k < 6; k++) {
            const r = 3.35 - k * 0.245;
            g.drum(beacon && k % 2 ? "#ee4231" : cream, 0, ((k + 0.5) * h) / 6, 0, r - 0.241, r, h / 6 + 0.028, 32);
          }
          g.drum(cedar, 0, -0.95, 0, 3.42, 3.67, 2.15, 32);
          g.drum(teal, 0, h, 0, 2.61, 2.72, 0.44, 32);
          lights.drum(honey, 0, h + 1.18, 0, 1.47, 1.6, 2, 24);
          for (let i = 0; i < 12; i++)
            g.line(
              cedar,
              0.11,
              [1.63 * cos((i * PI) / 6), h, 1.63 * sin((i * PI) / 6)],
              [1.49 * cos((i * PI) / 6), h + 2, 1.49 * sin((i * PI) / 6)],
            );
          g.drum(coral, 0, h + 3, 0, 0.22, 2.36, 2, 24);
          g.bead(gold, 0, h + 4.2, 0, 0.38);
          doorway(g, 3.29);
          if (beacon) for (const d of [5, 9]) porthole(g, lights, 0, d, 3.3 - d * 0.11, 0.69);
          return;
        }
        g.soft(cream, 0, 2, 0, 7.6, 7.3, 6.22);
        g.soft("#bf683d", 0, -0.52, 0, 7.84, 1.48, 6.4);
        const top = b.id === "library" ? 6.2 : 5.4;
        g.soft(cream, 0, top - 1, 0, 7.63, 2.33, 6.28);
        gable(g, 3.78, top, 2.42, 3.06);
        tileRoof(g, 4.38, 3.78, top, 2.45, j === 1 ? teal : undefined);
        doorway(g, 3.21);
        porthole(g, lights, 0, top + 0.35, 3.18, 0.88);
        for (const s of [-1, 1]) {
          const x = 2.5 * s;
          g.soft(cedar, x, 2.27, 3.13, 1.85, 2.83, 0.26);
          lights.box("#a9e7f4", x, 2.27, 3.279, 1.55, 2.51, 0.1);
          g.box(cedar, x, 2.27, 3.35, 0.113, 2.65, 0.12);
          g.box(cedar, x, 2.7, 3.35, 1.75, 0.11, 0.1);
          g.soft(cedar, x, 0.94, 3.34, 2, 0.29, 0.6);

          g.soft("#d56b37", x, 4.32, 0, 0.92, 7, 0.96);
          g.soft(cream, x, 7.89, 0, 1.11, 0.44, 1.12);
          vines(g, 1.55 * s, top - 0.48, 3.54, s * 2.18, 2.16, 20);
          for (let n = 0; n < 3; n++)
            g.at(s * 3.77, 2.49, n * 1.86 - 1.86, (s * PI) / 2, () =>
              lights.at(s * 3.77, 2.49, n * 1.86 - 1.86, (s * PI) / 2, () => porthole(g, lights, 0, 0, 0, 0.66)),
            );
        }
        g.at(0, 2.65, -3.2, PI, () => lights.at(0, 2.65, -3.2, PI, () => porthole(g, lights, 0, 0, 0, 1.02)));
        // The windows show what happens here before the visitor reads the sign.
        for (const side of [-1, 1]) {
          const cx = side * 2.5;
          if (b.id === "library") {
            for (let k = 0; k < 2; k++)
              for (let f = 0; f < 10; f++) {
                const x = cx - 0.64 + f * 0.14,
                  h = 0.5 + 0.18 * cos(f * 4 + side + k);
                g.soft(
                  [coral, honey, teal, "#242f63"][(f + k) % 4],
                  x,
                  1.13 + k * 0.8 + h / 2,
                  3.55,
                  0.14,
                  h,
                  0.22,
                );
                g.box(gold, x, 1.22 + k * 0.8, 3.67, 0.126, 0.034, 0.015);
              }
            for (let j = 0; j < 2; j++) g.soft(cedar, cx, 1.83 + j * 0.81, 3.48, 1.84, 0.1, 0.54);
          } else if (b.id === "studio") {
            // A flow laid out on a phone and a desktop proof.
            const width = side < 0 ? 0.87 : 1.68;
            g.soft(ink, cx, 1.99, 3.58, width, 1.39, 0.16);
            g.soft("#e9fcff", cx, 1.99, 3.67, width - 0.16, 1.19, 0.08);
            g.soft(teal, cx, 2.3, 3.72, width - 0.29, 0.31, 0.04);
            for (let r = 0; r < 2; r++)
              g.soft("#4585a4", cx - 0.04, 2.02 - r * 0.12, 3.73, width - 0.37, 0.055, 0.04);
            g.soft(coral, cx, 1.63, 3.72, 0.46, 0.16, 0.04);
            g.soft(ink, cx, 1.2, 3.53, 0.41, 0.32, 0.19);
          } else if (side === -1) {
            for (let k = -2; k <= 2; k++) {
              const px = cx + 0.26 * k,
                py = 2.43 - 0.14 * Math.abs(k);
              g.line(cedar, 0.053, [cx, 1.31, 3.56], [px, py, 3.56]);
              g.bead([coral, teal, gold, cream, ink][k + 2], px, py, 3.56, 0.11, 0.21, 0.12);
            }
            g.drum(teal, cx, 1.48, 3.55, 0.37, 0.25, 0.75);
            g.ring(gold, cx, 1.84, 3.55, 0.362, 0.059, PI * 0.5);
          } else {
            for (let f = -1; f <= 1; f++)
              for (let k = 0; k < 3; k++)
                g.soft(
                  [coral, teal, honey, "#6889cc"][(f + 1 + k) % 4],
                  cx + f * 0.49,
                  1.37 + k * 0.48,
                  3.48,
                  0.44,
                  0.44,
                  0.16,
                );
          }
        }
      }),
    );
  }
  return { buildings: g.geometry(), lamps: lights.geometry() };
}
export function rotor() {
  const g = new Clay();
  for (let i = 0; i < 4; i++) {
    const a = i * PI * 0.5,
      edge = (r: number, d: number): XYZ => [r * cos(a) - d * sin(a), r * sin(a) + d * cos(a), 0];
    g.line(cedar, 0.153, [0, 0, 0], edge(5.4, 0));
    for (let k = 0; k < 6; k++)
      g.soft(k === 4 ? coral : cream, ...edge(2.1 + 0.56 * k, 0.55), 0.57, 1, 0.12, 0, 0, a);
  }
  g.bead(gold, 0, 0, 0, 0.55);
  return g.geometry();
}
