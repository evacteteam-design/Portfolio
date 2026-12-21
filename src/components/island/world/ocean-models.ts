import * as T from "three";
import { Clay, cream, ink, honey, type XYZ } from "./clay";
const { sin, cos, PI } = Math;
export function dolphin() {
  const g = new Clay(),
    skin = "#518eb4";
  // Local +X is the nose, with a narrowing tail stock and a lighter underside.
  const profile = [
    [-1.79, 0.069],
    [-1.38, 0.15],
    [-0.86, 0.232],
    [-0.44, 0.356],
    [0.02, 0.439],
    [0.57, 0.443],
    [0.87, 0.382],
    [1.11, 0.258],
    [1.19, 0.058],
  ];
  const body = new T.LatheGeometry(
    profile.map(([x, r]) => new T.Vector2(r, x)),
    20,
  );
  g.shape(body, skin, [0, 0, 0], [1, 1, 0.84], [0, 0, -PI / 2]);
  body.dispose();
  g.oval("#c2eaed", 0.28, -0.224, 0, 0.919, 0.247, 0.316);
  g.oval(skin, 1.16, -0.068, 0, 0.497, 0.147, 0.161, 0, 0, -0.083);
  g.oval(cream, 1.18, -0.155, 0, 0.433, 0.074, 0.143, 0, 0, -0.012);
  for (const s of [-1, 1]) {
    g.oval("#32729b", -1.78, -0.056, s * 0.326, 0.224, 0.083, 0.531, 0, s * 0.53);
    g.oval("#447ca4", 0.065, -0.29, s * 0.414, 0.515, 0.115, 0.174, -s * 0.51, s * 0.61, 0.41);
    g.bead(ink, 0.888, 0.036, 0.302 * s, 0.068);
    g.bead(cream, 0.909, 0.06, s * 0.355, 0.016);
  }
  g.oval("#367fa5", -0.29, 0.458, 0, 0.167, 0.38, 0.081, 0, 0, 0.64);
  return g.geometry();
}
export function galleon() {
  const g = new Clay(),
    ghost = "#86ffff",
    deck = "#23576a";
  g.oval(deck, 0, 0.69, 0, 1.74, 1.64, 5.95);
  g.oval("#67fce1", 0, 1.28, 0, 1.75, 0.43, 5.72);
  g.soft(deck, 0, 1.73, 0, 3.12, 0.77, 9.38);
  g.soft("#328080", 0, 2.421, -3.61, 2.99, 1.48, 2.07);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      g.bead(ghost, s * 1.58, 1.81, i - 4, 0.136, 0.162, 0.162);
      g.line(deck, 0.062, [s * 1.44, 2, i - 4], [s * 1.44, 2.71, i - 4]);
    }
    g.line(ghost, 0.063, [s * 1.46, 2.7, -4], [s * 1.46, 2.7, 4.3]);
    g.line(deck, 0.061, [s * 1.52, 2, -4], [0, 9, -0.52]);
    g.line(deck, 0.061, [s * 1.52, 2, 4.4], [0, 7, 2.2]);
    for (let j = -1; j <= 1; j++) g.soft(ghost, 1.52 * s, 2.54, -3.61 + j * 0.56, 0.087, 0.59, 0.359);
  }
  for (const [z, h] of [
    [-0.8, 10.4],
    [2.69, 7.78],
    [-3.63, 7.15],
  ]) {
    g.line(deck, 0.115, [0, 1.91, z], [0, h, z]);
    g.sheet(ghost, [0, h, z], [0, h + 0.24, z - 2.16], [0, h - 0.19, z - 1.48], [0, h - 0.67, z]);
    for (let row = 0; row < (h > 9 ? 2 : 1); row++) {
      const y = h - 0.91 - row * 2.86;
      g.line(deck, 0.084, [-1.68, y, z - 1.3], [1.68, y, z + 1.3]);
      const point = (u: number, v: number): XYZ => [
        1.55 * u - 0.75 * sin(v * PI),
        y - 2.37 * v + 0.126 * cos(u * 12) * v ** 3,
        z + 1.23 * u + sin(PI * v) * 0.65,
      ];
      for (let k = 0; k < 14; k++)
        for (let n = 0; n < 8; n++) {
          if ((k === 3 || k === 8) && n > 5) continue;
          const a = k / 7 - 1,
            b = n / 8;
          g.sheet(
            k % 2 ? "#aefde4" : "#81dfdc",
            point(a, b),
            point(a + 1 / 7, b),
            point(a + 1 / 7, b + 0.125),
            point(a, b + 0.125),
          );
        }
    }
  }
  return g.geometry();
}
export function monster() {
  const g = new Clay();
  g.oval("#bd2c49", -2.2, 1.73, 0, 3.78, 3.76, 4.19);
  g.oval("#8e1935", 0.37, 0.94, 0, 1.73, 2.49, 3.33);
  g.bead("#321832", 1.91, 0.73, 0, 0.46, 1.57, 2.59);
  for (const s of [-1, 1]) {
    g.bead("#e6433b", 0.16, 3.1, 2.27 * s, 1.38, 1.21, 1.41);
    g.bead(honey, 1.21, 3.19, 2.17 * s, 0.59, 0.77, 0.93);
    g.bead(ink, 1.71, 3.16, 2.04 * s, 0.23, 0.48, 0.25);
    g.bead(cream, 1.91, 3.39, 2.12 * s, 0.091);
    for (let i = -3; i <= 3; i++)
      g.drum(
        cream,
        2.25,
        0.8 + s * (1.26 - i * i * 0.06),
        i * 0.59,
        s > 0 ? 0.22 : 0.014,
        s > 0 ? 0.015 : 0.22,
        0.62,
        9,
      );
  }
  for (let i = 0; i < 24; i++)
    g.rock(
      "#ff7455",
      -2.72 + 2.23 * cos(i * 0.56),
      4.77 + sin(i * 2) * 0.32,
      2.26 * sin(i * 0.56),
      0.33,
      0.34,
      0.41,
    );
  return g.geometry();
}
