import { orchard, trailDistance } from "@/lib/island/world/grove";
import { buildings, seabed } from "@/lib/island/world/channels";
import { pathCentre } from "@/lib/island/world/island-layout";
import { Clay, cream, coral, honey, randomSequence, type XYZ } from "./clay";

const { sin, cos, PI, abs, hypot } = Math;
const palette = ["#729a25", "#8fbf23", "#538322", "#93b432", "#21784b"];

export function bloom(g: Clay, x: number, y: number, z: number, r: number, color: string) {
  for (let a = 0; a < 6.2; a += PI * 0.4)
    g.rock(
      color,
      x + cos(a) * r * 0.59,
      y + sin(a) * r * 0.47,
      z - sin(a) * r * 0.34,
      r * 0.47,
      r * 0.46,
      r * 0.35,
      a,
    );
  g.rock(honey, x, y + 0.035, z + 0.063, r * 0.39, r * 0.39, r * 0.39);
}
export function garden() {
  const wood = new Clay(),
    rng = randomSequence(8820);
  // Bucket nearby details together. The far mesh uses a single clump for
  // each crown or shrub, with no individual leaf or petal stamps.
  const chunks = new Map<number, { x: number; z: number; near: Clay; far: Clay }>();
  function patch(x: number, z: number) {
    const col = Math.floor((x + 12) / 24),
      row = Math.floor((z + 12) / 24),
      key = col + row * 32;
    let c = chunks.get(key);
    if (!c) {
      c = { x: col * 24, z: row * 24, near: new Clay(), far: new Clay() };
      chunks.set(key, c);
    }
    return c;
  }
  orchard.forEach(({ x, z, h, y }, i) => {
    const { near: green, far } = patch(x, z);
    const centre: XYZ = [x + h * 0.04, y + h * 0.43, z];
    const dark = "#88462c";
    wood.line(dark, h * 0.057, [x, y - 0.34, z], centre, 9);
    wood.oval("#a6542e", x, y + 0.16, z, 0.1 * h, 0.45, 0.09 * h);
    const fine = i < 12;
    if (!fine && i % 4 === 2) {
      far.rock("#348243", x, y + h * 0.57, z, h * 0.17, h * 0.52, h * 0.16);
      for (let j = 0; j < 4; j++)
        green.oval(
          j % 2 ? "#26805b" : "#347945",
          x,
          y + h * (0.43 + j * 0.125),
          z,
          h * (0.17 - j * 0.026),
          h * 0.29,
          h * (0.16 - j * 0.024),
          0,
          0,
          0.1,
        );
      return;
    }
    for (let j = 0; j < 5; j++) {
      const a = j * 2.4 + i,
        dx = cos(a) * 0.27 * h,
        dz = sin(a) * 0.27 * h;
      const top = y + (j === 0 ? 0.93 : 0.69 + rng() * 0.14) * h;
      const u = x + (j ? dx : 0),
        v = z + (j ? dz : 0);
      wood.line(dark, 0.029 * h, centre, [u, top, v], 8);
      far.rock(palette[(i + j) % 4], u, top, v, 0.319 * h, 0.217 * h, 0.29 * h, a);
      green.oval(palette[(i + j) % 4], u, top, v, h * 0.267, h * 0.18, h * 0.249, 0, a, 0.19);
      for (let k = 0; k < (fine ? 8 : 3); k++) {
        const b = k * 2.4,
          t = rng() * 0.14 + 0.079;
        green.rock(
          palette[(i + j + k) % 4],
          u + 0.17 * h * cos(b),
          top + h * (0.045 + 0.078 * rng()),
          v + 0.16 * h * sin(b),
          t * h,
          t * h * 0.78,
          t * h,
          b,
        );
      }
    }
  });
  for (let j = 0; j < 1230; j++) {
    const close = j < 250,
      x = (rng() - 0.5) * (close ? 41 : 137),
      z = close ? rng() * 18 : rng() * 98 - 74;
    const y = seabed(x, z);
    if (
      y < 0.025 ||
      (abs(x) < 10 && z < 1 && z > -15) ||
      (abs(x) < 3.1 && z > 0) ||
      trailDistance(x, z) < 2.2 ||
      buildings.some(
        (b) => hypot(x - b.x, z - b.z) < b.radius + 1.7 || (abs(x - b.x) < 3.5 && z > b.z && z < b.z + 14),
      )
    )
      continue;
    const { near: green, far } = patch(x, z);
    const h = (0.19 + 0.56 * rng()) * (close ? 0.68 : 1.4);
    far.rock("#6aa32d", x, y + 0.24 * h, z, h * 1.26, h * 0.91, h * 1.15, j);
    for (let f = 0; f < 3; f++) {
      green.rock(
        ["#278358", "#62a632", "#91bb2c"][f],
        x + cos(f * 2) * h * 0.61,
        y + 0.26 * h,
        z + sin(f * 2) * h * 0.62,
        h * 0.72,
        h * (0.62 + rng() * 0.42),
        h * 0.81,
        j,
      );
    }
    if (close || j % 6 === 1) {
      const color = [cream, "#ff3172", coral, honey][j % 4];
      bloom(green, x, y + h * 1.17, z, h * 0.36, color);
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 75; i++) {
      const z = i * 0.219 - 0.4,
        x = pathCentre(z) + side * (2.35 + rng() * 0.95),
        y = seabed(x, z);
      if (trailDistance(x, z) < 1.86 || (abs(z - 11.4) < 1 && side > 0) || (side > 0 && z < 1.5)) continue;
      const green = patch(x, z).near;
      green.oval("#408c44", x, y + 0.09, z, 0.121, 0.31, 0.092, 0.22, 0, side * 0.61);
      green.oval("#97bd2b", x - 0.22, y + 0.074, z, 0.104, 0.25, 0.09, 0.27, 0, -0.68);
      if (i % 2 === 1) bloom(green, x, y + 0.38, z, 0.146, [cream, "#fa3b63", honey][i % 3]);
    }
  }
  for (let i = 0; i < 420; i++) {
    const a = rng() * PI * 2,
      r = rng() * 0.21 + 0.85;
    const x = 67 * cos(a) * r,
      z = -23 + 51 * sin(a) * r,
      y = seabed(x, z);
    if (y < -0.8 || y > 0.42 || abs(x) < 6 || trailDistance(x, z) < 2.4) continue;
    const b = 0.28 + 1.25 * rng();
    wood.oval(i % 2 ? "#df9569" : "#f6c08b", x, y - 0.13, z, b, 0.82 * b, b * 0.76, 0.08, a, 0.21);
    if (i % 3) patch(x, z).near.rock("#9eb631", x, y + 0.45 * b, z, 0.96 * b, 0.31 * b, b * 0.81);
  }
  for (let i = 0; i < 100; i++) {
    const x = (rng() - 0.5) * 28,
      z = 16 + rng() * 8,
      y = seabed(x, z);
    if (y < -0.43 || abs(x) < 1.54) continue;
    const size = rng() * 0.12 + 0.048;
    wood.rock(i % 3 ? cream : coral, x, y + 0.03, z, size, size * 0.57, size * 0.82, i);
  }
  for (let j = 0; j < 75; j++) {
    const z = 16 * rng() + 0.4,
      x = pathCentre(z) + (rng() - 0.5) * 2.18;
    wood.rock(j % 3 ? "#ffd37a" : "#ffeba0", x, seabed(x, z) + 0.014, z, 0.16, 0.035, 0.11, j);
  }
  return {
    trees: wood.geometry(),
    chunks: Array.from(chunks.values(), (c) => ({
      x: c.x,
      z: c.z,
      near: c.near.geometry(),
      far: c.far.geometry(),
    })),
  };
}
