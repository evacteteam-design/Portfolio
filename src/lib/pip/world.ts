import * as THREE from "three";
import { EARTH_RADIUS, ORBIT_RADIUS } from "./constants";
import { TOPICS, type Topic } from "./knowledge";

export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash3(x: number, y: number, z: number) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483629);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

export function valueNoise(x: number, y: number, z: number) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const fz = smooth(z - iz);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  return lerp(
    lerp(lerp(hash3(ix, iy, iz), hash3(ix + 1, iy, iz), fx), lerp(hash3(ix, iy + 1, iz), hash3(ix + 1, iy + 1, iz), fx), fy),
    lerp(lerp(hash3(ix, iy, iz + 1), hash3(ix + 1, iy, iz + 1), fx), lerp(hash3(ix, iy + 1, iz + 1), hash3(ix + 1, iy + 1, iz + 1), fx), fy),
    fz,
  );
}

export function fbm(x: number, y: number, z: number, octaves = 4) {
  let amplitude = 0.5;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x, y, z) * amplitude;
    norm += amplitude;
    x = x * 2.03 + 11.7;
    y = y * 2.03 + 5.3;
    z = z * 2.03 + 3.1;
    amplitude *= 0.5;
  }
  return sum / norm;
}

export interface Island {
  dir: THREE.Vector3;
  /** Angular radius in radians. */
  radius: number;
  hub?: string;
}

export interface Placement {
  topic: Topic;
  dir: THREE.Vector3;
  /** Direction the building faces, as a unit tangent at `dir`. */
  front: THREE.Vector3;
  isHub: boolean;
  scale: number;
}

export interface TreeSpot {
  dir: THREE.Vector3;
  scale: number;
  yaw: number;
  kind: 0 | 1;
  tint: number;
}

export interface CloudSpot {
  dir: THREE.Vector3;
  altitude: number;
  scale: number;
  yaw: number;
}

const tangentBasis = (dir: THREE.Vector3) => {
  const ref = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const e1 = new THREE.Vector3().crossVectors(ref, dir).normalize();
  const e2 = new THREE.Vector3().crossVectors(dir, e1).normalize();
  return { e1, e2 };
};

/** The direction reached by walking `rho` radians from `dir` along `bearing` in its tangent plane. */
export function offsetDir(dir: THREE.Vector3, bearing: number, rho: number) {
  const { e1, e2 } = tangentBasis(dir);
  const tangent = e1.multiplyScalar(Math.cos(bearing)).addScaledVector(e2, Math.sin(bearing));
  return dir.clone().multiplyScalar(Math.cos(rho)).addScaledVector(tangent, Math.sin(rho)).normalize();
}

export function tangentToward(from: THREE.Vector3, to: THREE.Vector3) {
  const tangent = to.clone().addScaledVector(from, -to.dot(from));
  return tangent.lengthSq() > 1e-8 ? tangent.normalize() : tangentBasis(from).e1;
}

export const angleBetween = (a: THREE.Vector3, b: THREE.Vector3) => Math.acos(Math.min(1, Math.max(-1, a.dot(b))));

export interface World {
  islands: Island[];
  placements: Placement[];
  lamps: THREE.Vector3[];
  trees: TreeSpot[];
  lowClouds: CloudSpot[];
  highClouds: CloudSpot[];
  start: { dir: THREE.Vector3; front: THREE.Vector3 };
  landField: (x: number, y: number, z: number) => number;
  buildingGlow: (x: number, y: number, z: number) => number;
}

const HUB_ROTATION = new THREE.Euler(0.55, 0.3, 0.35);
const HUB_SPACING_RHO = 0.118;

export function buildWorld(): World {
  const random = mulberry32(20260707);
  const axes = [
    new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -1, 0),
    new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, -1),
  ].map((axis) => axis.applyEuler(HUB_ROTATION).normalize());

  // The career hub (the village's town hall) sits nearest the north pole so Pip starts beside it.
  axes.sort((a, b) => b.y - a.y);
  const hubs = TOPICS.filter((topic) => !topic.parent);
  const islands: Island[] = [];
  const placements: Placement[] = [];

  hubs.forEach((hub, index) => {
    const dir = axes[index];
    islands.push({ dir, radius: 0.3, hub: hub.id });
    const kids = TOPICS.filter((topic) => topic.parent === hub.id);
    const base = random() * Math.PI * 2;
    placements.push({ topic: hub, dir, front: tangentBasis(dir).e1, isHub: true, scale: 1.35 });
    kids.forEach((kid, i) => {
      const bearing = base + (i / kids.length) * Math.PI * 2 + (random() - 0.5) * 0.35;
      const kidDir = offsetDir(dir, bearing, HUB_SPACING_RHO * (0.92 + random() * 0.2));
      placements.push({ topic: kid, dir: kidDir, front: tangentToward(kidDir, dir), isHub: false, scale: 1 });
    });
    // The hub looks toward its first child so buildings face each other across the plaza.
    const first = placements[placements.length - kids.length];
    if (first) placements[placements.length - kids.length - 1].front = tangentToward(dir, first.dir);
  });

  // Small decorative islands scattered over the rest of the planet.
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < 16; i++) {
    const y = 1 - (i / 15) * 2;
    const ring = Math.sqrt(1 - y * y);
    const dir = new THREE.Vector3(Math.cos(i * golden) * ring, y, Math.sin(i * golden) * ring).applyEuler(new THREE.Euler(0.9, 1.7, 0.2));
    if (islands.every((island) => angleBetween(island.dir, dir) > island.radius + 0.2)) {
      islands.push({ dir, radius: 0.07 + random() * 0.08 });
    }
  }

  const islandNoise = (x: number, y: number, z: number) => fbm(x * 3.4, y * 3.4, z * 3.4, 4);
  const landField = (x: number, y: number, z: number) => {
    const probe = new THREE.Vector3(x, y, z);
    let best = -1;
    for (const island of islands) {
      const a = (island.radius - angleBetween(island.dir, probe)) / island.radius;
      if (a > best) best = a;
    }
    const wobble = (islandNoise(x, y, z) - 0.5) * 0.5;
    return Math.min(1, Math.max(0, 0.5 + (best - 0.2) * 0.9 + wobble));
  };

  const buildingGlow = (x: number, y: number, z: number) => {
    const probe = new THREE.Vector3(x, y, z);
    let glow = 0;
    for (const placement of placements) {
      const d = angleBetween(placement.dir, probe);
      glow = Math.max(glow, Math.exp(-Math.pow(d / (placement.isHub ? 0.06 : 0.035), 2)));
    }
    return glow;
  };

  const lamps: THREE.Vector3[] = [];
  for (const placement of placements) {
    const count = placement.isHub ? 6 : 3;
    for (let i = 0; i < count; i++) {
      lamps.push(offsetDir(placement.dir, (i / count) * Math.PI * 2 + 0.4, placement.isHub ? 0.075 : 0.052));
    }
  }

  const treeRandom = mulberry32(991);
  const trees: TreeSpot[] = [];
  const keep = (dir: THREE.Vector3, gap: number) => {
    for (const placement of placements) {
      if (angleBetween(placement.dir, dir) * EARTH_RADIUS < (placement.isHub ? 11 : 7.2)) return false;
    }
    for (const lamp of lamps) if (angleBetween(lamp, dir) * EARTH_RADIUS < 2.5) return false;
    return gap > 0;
  };
  const cell = 2.6 / EARTH_RADIUS;
  const grid = new Map<string, THREE.Vector3[]>();
  const keyOf = (v: THREE.Vector3) => `${Math.floor(v.x / cell)}|${Math.floor(v.y / cell)}|${Math.floor(v.z / cell)}`;
  let tries = 0;
  while (trees.length < 1700 && tries < 60000) {
    tries++;
    const z = treeRandom() * 2 - 1;
    const phi = treeRandom() * Math.PI * 2;
    const ring = Math.sqrt(1 - z * z);
    const dir = new THREE.Vector3(Math.cos(phi) * ring, z, Math.sin(phi) * ring);
    const field = landField(dir.x, dir.y, dir.z);
    // Trees thin out toward the beach and cluster in patches.
    const patch = fbm(dir.x * 9, dir.y * 9, dir.z * 9, 2);
    if (field < 0.6 || patch < 0.36 + (0.72 - Math.min(0.72, field)) * 0.5) continue;
    if (!keep(dir, 1)) continue;
    const cx = Math.floor(dir.x / cell);
    const cy = Math.floor(dir.y / cell);
    const cz = Math.floor(dir.z / cell);
    let crowded = false;
    for (let dx = -1; dx <= 1 && !crowded; dx++) {
      for (let dy = -1; dy <= 1 && !crowded; dy++) {
        for (let dz = -1; dz <= 1 && !crowded; dz++) {
          const bucket = grid.get(`${cx + dx}|${cy + dy}|${cz + dz}`);
          if (bucket?.some((other) => other.distanceTo(dir) * EARTH_RADIUS < 2.4)) crowded = true;
        }
      }
    }
    if (crowded) continue;
    const bucket = grid.get(keyOf(dir)) ?? [];
    bucket.push(dir);
    grid.set(keyOf(dir), bucket);
    trees.push({ dir, scale: 0.8 + treeRandom() * 0.7, yaw: treeRandom() * Math.PI * 2, kind: treeRandom() < 0.38 ? 1 : 0, tint: treeRandom() });
  }

  const cloudRandom = mulberry32(4242);
  const highClouds: CloudSpot[] = [];
  const lowClouds: CloudSpot[] = [];
  for (let i = 0; i < 46; i++) {
    const z = cloudRandom() * 2 - 1;
    const phi = cloudRandom() * Math.PI * 2;
    const ring = Math.sqrt(1 - z * z);
    highClouds.push({
      dir: new THREE.Vector3(Math.cos(phi) * ring, z, Math.sin(phi) * ring),
      altitude: 24 + cloudRandom() * 20,
      scale: 3 + cloudRandom() * 3.5,
      yaw: cloudRandom() * Math.PI * 2,
    });
  }
  let guard = 0;
  while (lowClouds.length < 14 && guard++ < 400) {
    const z = cloudRandom() * 2 - 1;
    const phi = cloudRandom() * Math.PI * 2;
    const ring = Math.sqrt(1 - z * z);
    const dir = new THREE.Vector3(Math.cos(phi) * ring, z, Math.sin(phi) * ring);
    if (landField(dir.x, dir.y, dir.z) > 0.35) continue;
    lowClouds.push({ dir, altitude: 3.5 + cloudRandom() * 3, scale: 2.5 + cloudRandom() * 2.5, yaw: cloudRandom() * Math.PI * 2 });
  }

  const careerHub = placements.find((placement) => placement.isHub)!;
  const startDir = offsetDir(careerHub.dir, Math.PI * 0.5, 0.31);
  return {
    islands,
    placements,
    lamps,
    trees,
    lowClouds,
    highClouds,
    start: { dir: startDir, front: tangentToward(startDir, careerHub.dir) },
    landField,
    buildingGlow,
  };
}

let cached: World | null = null;
export function getWorld(): World {
  if (!cached) cached = buildWorld();
  return cached;
}

export const surfacePoint = (dir: THREE.Vector3, height = 0) => dir.clone().multiplyScalar(EARTH_RADIUS + height);
export { ORBIT_RADIUS };
