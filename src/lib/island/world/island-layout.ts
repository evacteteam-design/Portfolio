import * as THREE from "three";
import { ISLAND_HEIGHTMAP } from "./island-heightmap";

export const WATER_LEVEL = -0.45;
export const SEABED_LEVEL = -1.6;
/** Level of the grass plateau; the cottage, the path and their surroundings are kept flat at this height. */
export const GRASS_LEVEL = 0.08;
export const HOUSE_BOUNDS = { minX: -10.4, maxX: 10.4, minZ: -15.2, maxZ: -1.4 };
export const PALMS = [
  { x: -11.8, z: -3.8, height: 8.2, rotation: 1.75 }, { x: 11.9, z: -5.8, height: 7.6, rotation: .5 },
  { x: -10.4, z: -6.9, height: 5.8, rotation: 4.3 }, { x: 13.6, z: -3.1, height: 5.4, rotation: 3.8 },
  { x: -17, z: -12, height: 7, rotation: 0 }, { x: -22, z: 2, height: 6, rotation: 0.8 },
  { x: 17, z: -14, height: 6.5, rotation: 1.8 }, { x: 19, z: 4, height: 7, rotation: 3 },
  { x: -14, z: 15, height: 6.2, rotation: 2.2 }, { x: 21, z: 14, height: 5.6, rotation: 0.4 },
];

export type Spot = { x: number; z: number; scale: number; rotation: number };
export type FloraLayout = { grass: Spot[]; flowers: Spot[]; ferns: Spot[]; bushes: Spot[] };
export type CrabSpot = { x: number; z: number; rotation: number; radius: number; speed: number };
export type FishSpot = { cx: number; cz: number; radius: number; speed: number; phase: number; depth: number; scale: number };
export type TurtleSpot = { cx: number; cz: number; rx: number; rz: number; speed: number; phase: number; scale: number };
export type WaterSwimmerSpot = { cx: number; cz: number; rx: number; rz: number; speed: number; phase: number; scale: number };

// The pier runs from the sand out over the water; its deck is walkable.
export const DOCK = { minX: -1.4, maxX: 1.4, minZ: 20.3, maxZ: 29.8, deckY: 0.4 };
export const MOORED_BOAT = { x: -4.6, z: 27, yaw: .25 };
// Start visitors on the pier, close to shore, with a clear view back toward the island.
export const DOCK_ENTRY = { x: 0, z: 25.4 };
export const PIER_ROCK = { x: .38, z: DOCK.maxZ - .75, radius: .48, height: .36 };
export const PIER_APPROACH = { x: PIER_ROCK.x, z: PIER_ROCK.z - 1.4 };
// Pip waits at the edge of the stepping-stone path, a few steps from where the traveller arrives.
export const PIP_PERCH = { x: 1.9, z: 11.4 };
export const BEACH_BOTTLE = { x: 5, z: 21 };

export function onDock(position: { x: number; z: number }, margin = 0) {
  return position.x > DOCK.minX - margin && position.x < DOCK.maxX + margin
    && position.z > DOCK.minZ - margin && position.z < DOCK.maxZ + margin;
}

export const DECK_SEATING = {
  leftChair: { x: 3.2, z: -1.3, radius: 0.73, height: 1.24 },
  pit: { x: 5.35, z: -1.3, radius: 0.65, height: 0.98 },
  rightChair: { x: 7.5, z: -1.3, radius: 0.73, height: 1.24 },
};

/** Height of the pier deck at `z`: it rises out of the sand over a few metres instead of stepping up. */
export function deckHeight(z: number) {
  const t = THREE.MathUtils.smoothstep(z, DOCK.minZ, DOCK.minZ + 4.5);
  const start = islandHeight(0, DOCK.minZ) + 0.03;
  return start + (DOCK.deckY - start) * t;
}

let heightGrid: Uint8Array | null = null;

/** Walking height on the levelled, painted island surface. */
export function islandHeight(x: number, z: number) {
  const map = ISLAND_HEIGHTMAP;
  if (!heightGrid) heightGrid = Uint8Array.from(atob(map.data), (char) => char.charCodeAt(0));
  const gx = THREE.MathUtils.clamp((x - map.minX) / map.cell, 0, map.size - 1.001);
  const gz = THREE.MathUtils.clamp((z - map.minZ) / map.cell, 0, map.size - 1.001);
  const ix = Math.floor(gx), iz = Math.floor(gz), fx = gx - ix, fz = gz - iz;
  const at = (i: number, j: number) => levelled(
    map.floor + heightGrid![j * map.size + i] / 255 * (map.ceiling - map.floor),
    map.minX + i * map.cell, map.minZ + j * map.cell,
  );
  // Match the diagonal and vertex heights of the two rendered triangles, including on the ramp.
  const right = at(ix + 1, iz), bottom = at(ix, iz + 1);
  return fx + fz <= 1
    ? at(ix, iz) * (1 - fx - fz) + right * fx + bottom * fz
    : at(ix + 1, iz + 1) * (fx + fz - 1) + right * (1 - fz) + bottom * (1 - fx);
}

/** 0 to 1: how strongly the ground at (x, z) is levelled flat, around the cottage and along the path. */
export function levelling(x: number, z: number) {
  const dx = Math.max(HOUSE_BOUNDS.minX - x, 0, x - HOUSE_BOUNDS.maxX);
  const dz = Math.max(HOUSE_BOUNDS.minZ - z, 0, z - HOUSE_BOUNDS.maxZ);
  const house = 1 - THREE.MathUtils.smoothstep(Math.hypot(dx, dz), 1.5, 6);
  const path = z > -3 ? 1 - THREE.MathUtils.smoothstep(Math.abs(x - pathCentre(z)), 1.6, 5) : 0;
  return Math.max(house, path);
}

/** Lumpy grass is pressed down to the plateau level where it is levelled; slopes and beach are left alone. */
export function levelled(height: number, x: number, z: number) {
  const ground = height > GRASS_LEVEL ? height + (GRASS_LEVEL - height) * levelling(x, z) : height;
  // Grade the lawn up to the sill, then dip below the indoor floor to avoid overlapping surfaces.
  if (Math.abs(x) >= 1.8 || z >= -0.5 || z <= -3.5) return ground;
  const across = 1 - THREE.MathUtils.smoothstep(Math.abs(x), 0.9, 1.8);
  const rise = THREE.MathUtils.smoothstep(-z, 0.5, 2.75) * THREE.MathUtils.smoothstep(z, -3.5, -2.75);
  return THREE.MathUtils.lerp(ground, 0.195, across * rise);
}

/** Grass on the plateau, at least `inset` metres from where the ground starts to slope towards the beach. */
export function isGrass(x: number, z: number, inset = 0) {
  if (islandHeight(x, z) < GRASS_LEVEL - 0.01) return false;
  if (inset <= 0) return true;
  return [[inset, 0], [-inset, 0], [0, inset], [0, -inset]].every(([dx, dz]) => islandHeight(x + dx, z + dz) >= GRASS_LEVEL - 0.01);
}

/** Dry and wet sand: above the waterline but off the grass. */
export function isSand(x: number, z: number) {
  const h = islandHeight(x, z);
  return h < GRASS_LEVEL - 0.05 && h > WATER_LEVEL + 0.14;
}

/** Shallow water just off the beach, where turtles paddle. */
export function inShallows(x: number, z: number) {
  const h = islandHeight(x, z);
  return h < WATER_LEVEL - 0.1 && h > WATER_LEVEL - 0.55;
}

/** Keeps swimming creatures far enough offshore to read clearly as being in the water. */
export function inSwimmerWater(x: number, z: number) {
  return islandHeight(x, z) < WATER_LEVEL - 0.55;
}

/** Deeper water where the fish swim. */
export function inDeepWater(x: number, z: number) {
  return islandHeight(x, z) < WATER_LEVEL - 0.95;
}

/** The region the island and the sea around it are drawn and populated in. */
export const WORLD_BOX = { minX: -40, maxX: 40, minZ: -34, maxZ: 40 };

export function pathCentre(z: number) {
  return Math.sin((z + 0.8) / 1.7 * 0.45) * 0.35;
}

function random(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function inHouseZone(x: number, z: number, margin = 0) {
  return x > HOUSE_BOUNDS.minX - margin && x < HOUSE_BOUNDS.maxX + margin
    && z > HOUSE_BOUNDS.minZ - margin && z < HOUSE_BOUNDS.maxZ + margin;
}

// The stepping-stone path and dock lane stay clear so the traveller can walk them.
export function onPath(x: number, z: number, margin = 0) {
  return Math.abs(x - pathCentre(z)) < 1.5 + margin && z > -2.4 && z < 24;
}

function pickInBox(next: () => number) {
  return { x: WORLD_BOX.minX + next() * (WORLD_BOX.maxX - WORLD_BOX.minX), z: WORLD_BOX.minZ + next() * (WORLD_BOX.maxZ - WORLD_BOX.minZ) };
}

/** True when dry land lies within `reach` metres in any of eight directions. */
function nearLand(x: number, z: number, reach: number) {
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * Math.PI * 2;
    if (islandHeight(x + Math.cos(angle) * reach, z + Math.sin(angle) * reach) > WATER_LEVEL) return true;
  }
  return false;
}

export function generateFlora(seed = 19371): FloraLayout {
  const next = random(seed);
  const layout: FloraLayout = { grass: [], flowers: [], ferns: [], bushes: [] };
  const occupied: { x: number; z: number; radius: number }[] = [];
  const patch = (cx: number, cz: number, rx: number, rz: number, target: Spot[], count: number, radius: number, size: number) => {
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 35; tries++) {
      const angle = next() * Math.PI * 2, reach = Math.sqrt(next());
      const x = cx + Math.cos(angle) * reach * rx, z = cz + Math.sin(angle) * reach * rz;
      if (!isGrass(x, z, radius + 0.35) || inHouseZone(x, z, radius) || onPath(x, z, radius + 1.4)) continue;
      if (x + radius > 1.85 && x - radius < 8.85 && z - radius < 0 && z + radius > -2.65) continue;
      if (PALMS.some((p) => Math.hypot(p.x - x, p.z - z) < radius + 0.65)
        || occupied.some((p) => Math.hypot(p.x - x, p.z - z) < radius + p.radius)) continue;
      occupied.push({ x, z, radius });
      target.push({ x, z, scale: size * (0.72 + next() * 0.48), rotation: next() * Math.PI * 2 });
      placed++;
    }
  };
  for (const [x, z, width] of [[-8, 0.9, 3.6], [8.8, 1.6, 2.7], [-8.4, -17.3, 2.4], [10.6, -16.8, 3.2]]) {
    patch(x, z, width, 2.1, layout.bushes, 2, 0.75, 0.83);
    patch(x, z, width, 1.8, layout.flowers, 12, 0.27, 0.95);
    patch(x, z, width + 1, 2.7, layout.grass, 17, 0.23, 0.85);
  }
  for (const palm of PALMS) {
    // Let each grove trail inland from the trunk instead of forming a ring on the sand.
    const x = palm.x * 0.88, z = palm.z * 0.83;
    patch(x, z, 3.4, 2.6, layout.bushes, 1, 0.74, 0.95);
    patch(x, z, 3, 2.2, layout.ferns, 3, 0.42, 0.83);
    patch(x, z, 5, 3.3, layout.grass, 25, 0.24, 1);
  }
  for (const [x, z, width] of [[-5.3, 10.1, 2.5], [6.8, 7.3, 3.5], [-12, 5.2, 2.8], [11.4, 12.7, 2.6]]) {
    patch(x, z, width, 1.7, layout.ferns, 2, 0.38, 0.8);
    patch(x, z, width, 1.6, layout.flowers, 6, 0.24, 0.84);
    patch(x, z, width + 1, 2.3, layout.grass, 18, 0.22, 0.86);
  }
  return layout;
}

export function generateCrabs(seed = 7, count = 6): CrabSpot[] {
  const next = random(seed);
  const crabs: CrabSpot[] = [];
  let tries = 0;
  while (crabs.length < count && tries++ < 4000) {
    const { x, z } = pickInBox(next);
    if (!isSand(x, z) || z < -6 || onDock({ x, z }, 5) || crabs.some((crab) => Math.hypot(crab.x - x, crab.z - z) < 7)) continue;
    crabs.push({ x, z, rotation: next() * Math.PI * 2, radius: 1.2 + next() * 1.4, speed: 0.4 + next() * 0.4 });
  }
  return crabs;
}

// Turtles paddle slow loops in the shallows just off the beach, away from the pier.
export function generateTurtles(seed = 23, count = 3): TurtleSpot[] {
  const next = random(seed);
  const turtles: TurtleSpot[] = [];
  let tries = 0;
  while (turtles.length < count && tries++ < 4000) {
    const { x: cx, z: cz } = pickInBox(next);
    if (!inSwimmerWater(cx, cz) || cz < -4 || onDock({ x: cx, z: cz }, 9) || turtles.some((turtle) => Math.hypot(turtle.cx - cx, turtle.cz - cz) < 14)) continue;
    const rx = 2.2 + next() * 1.4;
    const rz = 1.4 + next() * 1;
    const staysOffshore = Array.from({ length: 12 }, (_, index) => {
      const angle = index / 12 * Math.PI * 2;
      return inSwimmerWater(cx + Math.cos(angle) * rx, cz + Math.sin(angle) * rz);
    }).every(Boolean);
    if (!staysOffshore) continue;
    turtles.push({ cx, cz, rx, rz, speed: (0.06 + next() * 0.04) * (next() > 0.5 ? 1 : -1), phase: next() * Math.PI * 2, scale: 0.9 + next() * 0.35 });
  }
  return turtles;
}

export type BeachProp = Spot & { kind: "shell" | "rock" };

// Shells and small rocks scattered on the dry and wet sand, kept clear of the pier and the path.
export function generateBeachProps(seed = 41, count = 46): BeachProp[] {
  const next = random(seed);
  const props: BeachProp[] = [];
  let tries = 0;
  while (props.length < count && tries++ < count * 60) {
    const { x, z } = pickInBox(next);
    if (!isSand(x, z) || z < -12 || onDock({ x, z }, 2.5) || props.some((other) => Math.hypot(other.x - x, other.z - z) < 1.8)) continue;
    const kind = next() > 0.35 ? "shell" : "rock";
    props.push({ x, z, kind, scale: kind === "shell" ? 0.8 + next() * 0.9 : 0.5 + next() * 0.9, rotation: next() * Math.PI * 2 });
  }
  return props;
}

export function generateFish(seed = 11, count = 9): FishSpot[] {
  const next = random(seed);
  const fish: FishSpot[] = [];
  let tries = 0;
  while (fish.length < count && tries++ < 4000) {
    const { x: cx, z: cz } = pickInBox(next);
    if (!inDeepWater(cx, cz) || !nearLand(cx, cz, 12)) continue;
    fish.push({
      cx,
      cz,
      radius: 1.5 + next() * 1.5,
      speed: (0.25 + next() * 0.3) * (next() > 0.5 ? 1 : -1),
      phase: next() * Math.PI * 2,
      depth: 0.2 + next() * 0.3,
      scale: 0.7 + next() * 0.5,
    });
  }
  return fish;
}

function generateWaterSwimmers(seed: number, count: number): WaterSwimmerSpot[] {
  const next = random(seed);
  const swimmers: WaterSwimmerSpot[] = [];
  let tries = 0;
  while (swimmers.length < count && tries++ < 6000) {
    const { x: cx, z: cz } = pickInBox(next);
    if (!inSwimmerWater(cx, cz) || onDock({ x: cx, z: cz }, 10)) continue;
    const rx = 0.8 + next() * 0.6;
    const rz = 0.7 + next() * 0.5;
    const staysInShallows = Array.from({ length: 8 }, (_, index) => {
      const angle = index / 8 * Math.PI * 2;
      return inSwimmerWater(cx + Math.cos(angle) * rx, cz + Math.sin(angle) * rz);
    }).every(Boolean);
    if (!staysInShallows || swimmers.some((other) => Math.hypot(other.cx - cx, other.cz - cz) < 6)) continue;
    swimmers.push({
      cx,
      cz,
      rx,
      rz,
      speed: (0.08 + next() * 0.06) * (next() > 0.5 ? 1 : -1),
      phase: next() * Math.PI * 2,
      scale: 0.85 + next() * 0.3,
    });
  }
  return swimmers;
}

export function generateOctopuses(seed = 53, count = 2): WaterSwimmerSpot[] {
  return generateWaterSwimmers(seed, count);
}

export function generateKrakens(seed = 37, count = 1): WaterSwimmerSpot[] {
  return generateWaterSwimmers(seed, count);
}
