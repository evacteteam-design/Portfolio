import * as THREE from "three";
import { DECK_SEATING, DOCK, PIER_ROCK, deckHeight, onDock } from "./island-layout";
import { buildings, DECK, jettyAt, seabed } from "./channels";
import { orchard } from "./grove";
import { FOOTPRINTS } from "../house/house-layout";

export { DOCK, deckHeight, onDock };

export type IslandObstacle = { minX: number; maxX: number; minZ: number; maxZ: number; height: number };

export const PLAYER_RADIUS = 0.35;
export const COTTAGE_DOOR = { x: 0, z: -2.65 };
const deckObstacles = [...Object.values(DECK_SEATING), PIER_ROCK].map(({ x, z, radius, height }) => ({
  minX: x - radius, maxX: x + radius, minZ: z - radius, maxZ: z + radius, height,
}));

export const COTTAGE_SIDES = ["front", "back", "left", "right", "divider"] as const;
export type CottageSide = (typeof COTTAGE_SIDES)[number];
const panels: Record<CottageSide, IslandObstacle> = {
  front: { minX: -9, maxX: 9, minZ: -2.8, maxZ: -2.5, height: 4.2 },
  back: { minX: -9, maxX: 9, minZ: -13.5, maxZ: -13.2, height: 4.2 },
  left: { minX: -9, maxX: -8.7, minZ: -13.2, maxZ: -2.8, height: 4.2 },
  right: { minX: 8.7, maxX: 9, minZ: -13.2, maxZ: -2.8, height: 4.2 },
  divider: { minX: 2.92, maxX: 3.08, minZ: -13.2, maxZ: -7.2, height: 3.2 },
};
const WALLS: IslandObstacle[] = [
  { ...panels.front, maxX: -0.9 }, { ...panels.front, minX: 0.9 },
  panels.back, panels.left, panels.right, panels.divider,
];

export function cottageObstacles(doorOpen: boolean, includeFurniture = true): IslandObstacle[] {
  const door = doorOpen ? [] : [{ minX: -0.9, maxX: 0.9, minZ: -2.8, maxZ: -2.5, height: 2.7 }];
  return [...WALLS, ...door, ...(includeFurniture ? [...FOOTPRINTS, ...deckObstacles] : [])];
}

function blocked(x: number, z: number, obstacles: IslandObstacle[]) {
  return obstacles.some((obstacle) =>
    x > obstacle.minX - PLAYER_RADIUS && x < obstacle.maxX + PLAYER_RADIUS
    && z > obstacle.minZ - PLAYER_RADIUS && z < obstacle.maxZ + PLAYER_RADIUS,
  );
}

export function insideCottage(position: Pick<THREE.Vector3, "x" | "z">) {
  return Math.abs(position.x) < 8.7 && position.z > -13.2 && position.z < -2.8;
}

// Walkable wherever the ground is above the waterline, plus the pier (inset so the traveller stays on the planks).
export const WALK_LEVEL = -0.4;

export function canStandAt(x: number, z: number) {
  // Test the trunk, leaving the space below the canopy open.
  if (orchard.some(t => (x - t.x) ** 2 + (z - t.z) ** 2 < (t.h * .063 + PLAYER_RADIUS) ** 2)) return false;
  if (buildings.some(b => Math.hypot(x - b.x, z - b.z) < b.radius + PLAYER_RADIUS)) return false;
  return onDock({ x, z }, -0.25) || !!jettyAt(x, z, -.2) || seabed(x, z) > WALK_LEVEL;
}

export function groundHeightAt(x: number, z: number) {
  if (insideCottage({ x, z })) return 0.2;
  if (jettyAt(x, z)) return Math.max(DECK, seabed(x, z));
  return onDock({ x, z }, -0.25) ? deckHeight(z) : seabed(x, z);
}

// A blocked axis is simply not applied, so walls, the island edge and the pier sides make the
// traveller slide instead of snapping them somewhere else.
export function resolveIslandMovement(current: THREE.Vector3, proposed: THREE.Vector3, doorOpen: boolean) {
  const obstacles = cottageObstacles(doorOpen);
  const next = current.clone();
  if (!blocked(proposed.x, next.z, obstacles) && canStandAt(proposed.x, next.z)) next.x = proposed.x;
  if (!blocked(next.x, proposed.z, obstacles) && canStandAt(next.x, proposed.z)) next.z = proposed.z;
  next.y = groundHeightAt(next.x, next.z);
  return next;
}

export function cameraDistanceBeforeWall(target: THREE.Vector3, desired: THREE.Vector3, doorOpen: boolean) {
  const direction = desired.clone().sub(target);
  const length = direction.length();
  if (length < 0.001) return 0;
  direction.divideScalar(length);
  const ray = new THREE.Ray(target, direction);
  const hit = new THREE.Vector3();
  let distance = length;
  for (const obstacle of cottageObstacles(doorOpen, false)) {
    const bounds = new THREE.Box3(
      new THREE.Vector3(obstacle.minX - 0.12, -0.2, obstacle.minZ - 0.12),
      new THREE.Vector3(obstacle.maxX + 0.12, obstacle.height, obstacle.maxZ + 0.12),
    );
    if (ray.intersectBox(bounds, hit)) distance = Math.min(distance, Math.max(0.1, hit.distanceTo(target) - 0.16));
  }
  for (const building of buildings) {
    const dx = building.x - target.x, dz = building.z - target.z;
    const projection = dx * direction.x + dz * direction.z;
    if (projection <= 0 || projection > distance + building.radius) continue;
    const q = direction.x ** 2 + direction.z ** 2;
    const det = projection ** 2 - q * (dx ** 2 + dz ** 2 - (building.radius + .16) ** 2);
    if (det > 0 && q > .001) distance = Math.min(distance, Math.max(.25, (projection - Math.sqrt(det)) / q));
  }
  return distance;
}

const bounds = new THREE.Box3(), sightline = new THREE.Ray(), hit = new THREE.Vector3();

/** Test the finite camera-to-traveller segment, not the walls behind the traveller. */
export function wallBlocksView(side: CottageSide, camera: THREE.Vector3, target: THREE.Vector3, alreadyHidden: boolean) {
  const wall = panels[side];
  // Leave room for the character's shoulders and don't flicker when grazing a corner.
  const pad = alreadyHidden ? .46 : .30;
  bounds.min.set(wall.minX - pad, -.2, wall.minZ - pad);
  bounds.max.set(wall.maxX + pad, wall.height + pad, wall.maxZ + pad);
  if (bounds.containsPoint(camera)) return true;
  sightline.origin.copy(camera);
  sightline.direction.subVectors(target, camera).normalize();
  return sightline.intersectBox(bounds, hit) !== null && camera.distanceToSquared(hit) <= camera.distanceToSquared(target);
}

// Check the finite camera-to-traveller segment so trees behind the cottage stay in view.
export function treeBlocksInterior(
  camera: THREE.Vector3, player: THREE.Vector3, x: number, z: number, height: number, hidden: boolean,
) {
  const dx = camera.x - player.x, dz = camera.z - player.z;
  const lengthSq = dx * dx + dz * dz;
  if (lengthSq < .001) return false;
  const fraction = Math.min(1, ((x - player.x) * dx + (z - player.z) * dz) / lengthSq);
  if (fraction <= 0) return false;
  const y = THREE.MathUtils.lerp(player.y + 1.35, camera.y, fraction);
  if (y > height + (hidden ? 1.4 : 1)) return false;
  const radius = height * .4 + (hidden ? .65 : .25);
  return (player.x + dx * fraction - x) ** 2 + (player.z + dz * fraction - z) ** 2 < radius ** 2;
}
