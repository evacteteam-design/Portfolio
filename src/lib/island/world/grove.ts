import { buildings, seabed, trails } from "./channels";
import { randomSequence } from "./random";

const { abs, hypot } = Math;
export function trailDistance(x: number, z: number, paths = trails) {
  let best = Infinity;
  for (const path of paths)
    for (let j = 1; j < path.length; j++) {
      const [a, b] = path[j - 1],
        dx = path[j][0] - a,
        dz = path[j][1] - b;
      const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, (x - a - t * dx) ** 2 + (z - b - t * dz) ** 2);
    }
  return Math.sqrt(best);
}

function grove() {
  const rng = randomSequence(672);
  const trees = [
    [-12, 1, 7.8],
    [12.3, -1, 7.3],
    [-8.4, 10, 5.7],
    [9, 11.4, 5.1],
    [-15, 14, 6.8],
    [16, 10, 7.9],
    [-19, -8, 9],
    [19, -9, 8],
    [-9, -17, 8],
    [10, -15, 9],
    [5, -18, 7],
    [-21, 11, 6.8],
  ];
  for (let i = 0; i < 330; i++) {
    const x = rng() * 132 - 66,
      z = rng() * 102 - 76;
    if (
      seabed(x, z) < 0.4 ||
      (abs(x) < 22 && z > -19) ||
      trailDistance(x, z) < 3.2 ||
      buildings.some(
        (b) => hypot(x - b.x, z - b.z) < b.radius + 4.3 || (abs(x - b.x) < 6 && z > b.z && z < b.z + 18),
      ) ||
      trees.some((t) => hypot(x - t[0], z - t[1]) < 5.8)
    )
      continue;
    trees.push([x, z, 4.2 + 4 * rng()]);
  }
  return trees.map(([x, z, h]) => ({ x, z, h, y: seabed(x, z) }));
}
export const orchard = grove();
