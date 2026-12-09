import * as THREE from "three";
import { BEACH_BOTTLE, DECK_SEATING, DOCK, PIER_ROCK, islandHeight } from "../world/island-layout";

export type Furniture = { position: [number, number, number]; height: number; rotation?: number };

/**
 * Measured from the exported models (scripts/models/measure.mjs). Sizes are the model's own extents when its
 * longest side is 1; `top` is the height of its main flat surface as a fraction of its height, which is what
 * other things rest on. The Tripo models do not share a facing: all the furniture below has its front on +X.
 */
export const DIMS: Record<string, { x: number; y: number; z: number; top: number }> = {
  desk: { x: 0.593, y: 0.587, z: 0.981, top: 0.95 },
  laptop: { x: 0.941, y: 0.76, z: 0.981, top: 0.15 },
  mug: { x: 0.71, y: 0.728, z: 0.978, top: 0.87 },
  clock: { x: 0.192, y: 0.98, z: 0.96, top: 1 },
  workbench: { x: 0.64, y: 0.857, z: 0.981, top: 0.71 },
  bookshelf: { x: 0.302, y: 0.981, z: 0.551, top: 1 },
  chest: { x: 0.773, y: 0.706, z: 0.981, top: 0.97 },
  cat: { x: 0.678, y: 0.764, z: 0.981, top: 0.87 },
  bed: { x: 0.983, y: 0.561, z: 0.704, top: 0.59 },
  lamp: { x: 0.56, y: 0.981, z: 0.563, top: 0.95 },
  book: { x: 0.981, y: 0.19, z: 0.699, top: 0.97 },
  telescope: { x: 0.556, y: 0.981, z: 0.785, top: 1 },
};

const FLOOR = 0.2;
const NIGHTSTAND_TOP = 0.91;

interface Spec {
  x: number;
  z: number;
  /** Turns the model about the vertical axis. Its front (+X) then faces (cos yaw, -sin yaw) on the floor plan. */
  yaw: number;
  height: number;
  /** Rests on top of another piece of furniture, or at a fixed height. */
  on?: string;
  y?: number;
}

const FACE_ROOM = -Math.PI / 2; // front toward +Z, away from the back wall
const FACE_LEFT = Math.PI; // front toward -X

/**
 * One source of truth for the cottage interior, in world coordinates. The 3D models, their collision
 * footprints and the interaction hotspots are all derived from this file so they cannot drift apart.
 * The interior floor is at y = 0.2; the door is at the front (x = 0, z = -2.8).
 *
 *   back wall  z = -13.2        left wall x = -8.7        right wall x = 8.7
 *   Left: living room and library   Centre: study   Right: bedroom (behind the partition at x = 3)
 */
const SPEC: Record<string, Spec> = {
  bookshelf: { x: -8.31, z: -9, yaw: 0, height: 2.5 },
  desk: { x: 0.6, z: -12.54, yaw: FACE_ROOM, height: 1.3 },
  laptop: { x: 0.35, z: -12.5, yaw: FACE_ROOM, height: 0.45, on: "desk" },
  mug: { x: 1.25, z: -12.35, yaw: 0.5, height: 0.24, on: "desk" },
  clock: { x: 1.92, z: -13.14, yaw: FACE_ROOM, height: 0.65, y: 2.52 },
  workbench: { x: 2.4, z: -9.8, yaw: FACE_LEFT, height: 1.35 },
  chest: { x: -8.2, z: -5.3, yaw: 0, height: 0.9 },
  cat: { x: -4.4, z: -9.2, yaw: 0.6, height: 0.4, y: 0.23 },
  bed: { x: 7.25, z: -10.7, yaw: Math.PI, height: 1.65 },
  lamp: { x: 7.6, z: -12.35, yaw: 0, height: 0.75, y: NIGHTSTAND_TOP },
  book: { x: 6.5, z: -10.5, yaw: -Math.PI / 2, height: 0.12, on: "bed" },
  telescope: { x: 8.05, z: -5.6, yaw: -Math.PI / 2, height: 1.6 },
};

function resolve(name: string): Furniture {
  const spec = SPEC[name];
  let y = spec.y ?? FLOOR;
  if (spec.on) {
    const parent = resolve(spec.on);
    y = parent.position[1] + parent.height * DIMS[spec.on].top;
  }
  return { position: [spec.x, y, spec.z], height: spec.height, rotation: spec.yaw };
}

export const FURNITURE: Record<string, Furniture> = Object.fromEntries(Object.keys(SPEC).map((name) => [name, resolve(name)]));

export type Footprint = { minX: number; maxX: number; minZ: number; maxZ: number; height: number };

/** The floor area a placed model covers, from its measured size, scale and turn. */
export function footprintOf(name: string): Footprint {
  const item = FURNITURE[name];
  const dims = DIMS[name];
  const scale = item.height / dims.y;
  const yaw = item.rotation ?? 0;
  const halfX = (Math.abs(Math.cos(yaw)) * dims.x + Math.abs(Math.sin(yaw)) * dims.z) * scale / 2;
  const halfZ = (Math.abs(Math.sin(yaw)) * dims.x + Math.abs(Math.cos(yaw)) * dims.z) * scale / 2;
  const [x, y, z] = item.position;
  return { minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ, height: y - FLOOR + item.height };
}

/** Pieces that stand on the floor and block the traveller, measured from the models themselves. */
export const SOLID_MODELS = ["bookshelf", "desk", "workbench", "chest", "bed", "telescope"] as const;

/** Loveseat centers in InteriorDetails coordinates, angled toward the telescope window. */
export const TELESCOPE_LOVESEAT_POSITIONS: readonly [number, number, number][] = [
  [5.35, 0.3, 1.18],
  [5.35, 4.1, 1.99],
];
const TELESCOPE_LOVESEAT_FOOTPRINTS: Footprint[] = TELESCOPE_LOVESEAT_POSITIONS.map(([, z]) => ({
  minX: 4.51,
  maxX: 6.19,
  minZ: z - 8 - 0.96,
  maxZ: z - 8 + 0.96,
  height: 1.1,
}));

/** Furniture that is built in code in IslandCottage, so it has no model to measure. */
const BUILT_IN: Footprint[] = [
  { minX: -7.1, maxX: -4.1, minZ: -13.05, maxZ: -11.9, height: 1.4 }, // sofa
  { minX: -6.4, maxX: -4.8, minZ: -10.4, maxZ: -8.8, height: 0.8 }, // coffee table
  { minX: 0.2, maxX: 1, minZ: -11.55, maxZ: -10.75, height: 1 }, // desk chair
  { minX: 7.1, maxX: 8.1, minZ: -12.85, maxZ: -11.85, height: 0.9 }, // bedside table
  ...TELESCOPE_LOVESEAT_FOOTPRINTS,
];

/** Solid furniture the traveller walks around (world coordinates). */
export const FOOTPRINTS: Footprint[] = [...SOLID_MODELS.map(footprintOf), ...BUILT_IN];

/** What each stacked item rests on, so tests can check it really sits on it. */
export const RESTS_ON: Record<string, string> = Object.fromEntries(
  Object.entries(SPEC).filter(([, spec]) => spec.on).map(([name, spec]) => [name, spec.on as string]),
);

export type HotspotId = "bookshelf" | "laptop" | "workbench" | "chest" | "journal" | "map" | "telescope" | "lamp" | "bottle" | "firepit" | "pier-rock";
export type PanelId = Exclude<HotspotId, "lamp" | "firepit" | "pier-rock">;

export interface Hotspot {
  id: HotspotId;
  /** Short verb phrase for the prompt, for example "Browse the case studies". */
  prompt: string;
  /** Where the marker bobs and where the distance is measured from. */
  position: [number, number, number];
  /** How close the traveller needs to be. */
  radius: number;
}

const INDOOR_HOTSPOTS: Hotspot[] = [
  { id: "bookshelf", prompt: "Browse the case studies", position: [-8, 2.9, -9], radius: 2.3 },
  { id: "laptop", prompt: "Try my AI design tool", position: [0.35, 2.2, -12.5], radius: 2.7 },
  { id: "workbench", prompt: "Explore my component library", position: [2.4, 2.1, -9.8], radius: 2.1 },
  { id: "chest", prompt: "Open the sea chest", position: [-8.2, 1.6, -5.3], radius: 2 },
  { id: "journal", prompt: "Read the journal", position: [6.5, 1.9, -10.5], radius: 2.4 },
  { id: "map", prompt: "Study the wall map", position: [-8.5, 2.5, -7.58], radius: 1.7 },
  { id: "telescope", prompt: "Look through the telescope", position: [8.05, 2.5, -5.6], radius: 2.2 },
  { id: "lamp", prompt: "Switch the lamp", position: [7.6, 2.1, -12.35], radius: 1.7 },
];

const OUTDOOR_HOTSPOTS: Hotspot[] = [
  { id: "bottle", prompt: "Uncork the message", position: [BEACH_BOTTLE.x, islandHeight(BEACH_BOTTLE.x, BEACH_BOTTLE.z) + 1, BEACH_BOTTLE.z], radius: 2.4 },
  { id: "firepit", prompt: "Light the firepit", position: [DECK_SEATING.pit.x, 1.3, DECK_SEATING.pit.z], radius: 2.2 },
  { id: "pier-rock", prompt: "Sit and stargaze with music", position: [PIER_ROCK.x, DOCK.deckY + PIER_ROCK.height + .5, PIER_ROCK.z], radius: 2 },
];
export const HOTSPOTS = [...INDOOR_HOTSPOTS, ...OUTDOOR_HOTSPOTS];
export const hotspotsFor = (indoors: boolean) => indoors ? INDOOR_HOTSPOTS : OUTDOOR_HOTSPOTS;

export function hotspotById(id: HotspotId) {
  return HOTSPOTS.find((hotspot) => hotspot.id === id)!;
}

/** The closest hotspot whose radius contains the traveller, measured on the floor plane. */
export function nearestHotspot(position: Pick<THREE.Vector3, "x" | "z">, candidates = HOTSPOTS): Hotspot | null {
  let best: Hotspot | null = null;
  let bestScore = Infinity;
  for (const hotspot of candidates) {
    const distance = Math.hypot(position.x - hotspot.position[0], position.z - hotspot.position[2]);
    if (distance > hotspot.radius) continue;
    // The closest object wins, so standing beside the lamp picks the lamp even though the journal is nearby.
    const score = distance;
    if (score < bestScore) {
      best = hotspot;
      bestScore = score;
    }
  }
  return best;
}
