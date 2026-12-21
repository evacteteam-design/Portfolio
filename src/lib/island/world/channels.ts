import { MathUtils, Vector3 } from "three";
import { islandHeight, MOORED_BOAT, onDock, SEABED_LEVEL, WATER_LEVEL } from "./island-layout";

export interface Point {
  x: number;
  z: number;
}

export const CHART = { minX: -145, maxX: 145, minZ: -158, maxZ: 132 };
export const LIMIT = 138;
const { sin, cos, PI, hypot } = Math;
export const distance = (a: Point, b: Point) => hypot(a.x - b.x, a.z - b.z);

// One continuous landmass. Keep the graded threshold, rock and pier heights used
// by the indoor and sitting animations. Blend them into the headlands on both sides.
function naturalGround(x: number, z: number) {
  if (Math.abs(x) > 86 || z < -97 || z > 46) return SEABED_LEVEL;
  const a = Math.atan2(x / 67, (z + 23) / 51);
  const coast = 1 + 0.045 * sin(a * 7) + 0.047 * sin(a * 4) - 0.042 * cos(a * 9) + 0.025 * cos(a * 15);
  const inset = (coast - hypot(x / 67, (z + 23) / 51)) * 52;
  const rise = MathUtils.smoothstep(inset, 2, 20);
  const hills = 2.6 + 1.6 * sin(x * 0.135) * cos(z * 0.1) + 1.8 * cos(z * 0.16) + Math.max(0, -z - 14) * 0.068;
  const elevation = Math.max(SEABED_LEVEL, WATER_LEVEL + Math.min(0.85, 0.145 * inset) + rise * hills);
  if (Math.abs(x) >= 30 || z < -32 || z > 41) return elevation;
  const blend = Math.max(
    MathUtils.smoothstep(Math.abs(x), 11, 30),
    MathUtils.smoothstep(-z, 16, 32),
    MathUtils.smoothstep(z, 34, 41),
  );
  return MathUtils.lerp(islandHeight(x, z), elevation, blend);
}

export const buildings = [
  { id: "library", x: -28, z: -5, radius: 4.25 },
  { id: "workshop", x: 27, z: -5, radius: 4.25 },
  { id: "mill", x: -38, z: -36, radius: 3.6 },
  { id: "studio", x: 34, z: -36, radius: 4.25 },
  { id: "beacon", x: 1, z: -59, radius: 3.5 },
] as const;
// Set buildings on level foundations and ease the ground into the hillside.
const grades = buildings.map((b) => ({ ...b, level: naturalGround(b.x, b.z) }));
export function seabed(x: number, z: number) {
  const h = naturalGround(x, z);
  if (Math.abs(x) > 51 || z < -72 || z > 8) return h;
  for (const b of grades) {
    const r2 = (x - b.x) ** 2 + (z - b.z) ** 2;
    if (r2 < 144) return MathUtils.lerp(b.level, h, MathUtils.smoothstep(Math.sqrt(r2), b.radius + 1.6, 12));
  }
  return h;
}

export const trails: [number, number][][] = [
  [
    [0, 7],
    [-14, 5],
    [-24, 2],
    [-36, 1],
    [-44, -6],
    [-47, -16],
    [-42, -25],
    [-38, -30],
    [-27, -38],
    [-13, -46],
    [1, -53],
    [17, -45],
    [26, -35],
    [34, -30],
    [43, -22],
    [46, -12],
    [39, -2],
    [27, 2],
    [14, 5],
    [0, 7],
  ],
  [
    [-14, 5],
    [-14, -14],
    [-9, -21],
    [6, -23],
    [14, -18],
    [14, 5],
  ],
  [
    [0, -22],
    [1, -53],
  ],
  [
    [-47, -16],
    [-74, -16],
  ],
  [
    [46, -12],
    [74, -12],
  ],
  [
    [-28, 2],
    [-28, -4],
  ],
  [
    [27, 2],
    [27, -4],
  ],
];

/** Heading and wave displacement shared by the helmsman and the boat. */
export interface SailMotion {
  heading: number;
  speed: number;
  heave: number;
  pitch: number;
  roll: number;
}

export interface Port {
  id: string;
  name: string;
  detail: string;
  land: Point;
  boat: Point;
  yaw: number;
  end: Point;
  start: Point;
}
export const HOME: Port = {
  id: "home",
  name: "Cottage pier",
  detail: "Return to the main pier",
  land: { x: 0, z: 24.7 },
  boat: { x: MOORED_BOAT.x, z: 27.6 },
  yaw: -1.08,
  start: { x: 0, z: 20.3 },
  end: { x: 0, z: 29.8 },
};
export const PORTS: Port[] = [
  HOME,
  ...[
    {
      id: "west",
      name: "West jetty",
      detail: "The windmill trail and the ghost ship offshore",
      x: -47,
      z: -16,
      sign: -1,
    },
    {
      id: "east",
      name: "East jetty",
      detail: "Follow the path to the studio or the workshop",
      x: 46,
      z: -12,
      sign: 1,
    },
  ].map((p) => {
    let x = p.x;
    while (Math.abs(x) < 90 && seabed(x, p.z) > WATER_LEVEL) x += p.sign * 0.125;
    const at = (d: number) => ({ x: x + d * p.sign, z: p.z });
    return { ...p, yaw: (p.sign * PI) / 2, start: at(-5), land: at(2), end: at(4), boat: at(7.7) };
  }),
];

export function jettyAt(x: number, z: number, pad = 0) {
  for (const p of PORTS) {
    if (p === HOME) continue;
    const { start: a, end: b } = p;
    if (
      Math.abs(x - (a.x + b.x) * 0.5) < Math.abs(a.x - b.x) * 0.5 + (Math.abs(a.x - b.x) < 1 ? 1.22 : 0) + pad &&
      Math.abs(z - (a.z + b.z) * 0.5) < Math.abs(a.z - b.z) * 0.5 + (Math.abs(a.z - b.z) < 1 ? 1.22 : 0) + pad
    )
      return p;
  }
}
export const DECK = 0.49;
export function boardingPort(at: Point) {
  if (Math.abs(at.x) < 1.55 && at.z >= 22 && at.z < 26.6) return HOME;
  return PORTS.find((p) => p !== HOME && distance(at, p.land) < 2.8);
}
export function landingPort(at: Point) {
  return PORTS.find((p) => distance(at, p.boat) < 7.3 || distance(at, p.end) < 5.8);
}

export const WRECK = { x: -98, z: -24 };
export const LAGOON = { x: -11, z: 47 };
export function canSail(x: number, z: number) {
  if (hypot(x, z) > LIMIT || onDock({ x, z }, 1.8) || jettyAt(x, z, 1.8)) return false;
  if (hypot(x - WRECK.x, z - WRECK.z) < 10) return false;
  for (const [dx, dz] of HULL) if (seabed(x + dx, z + dz) > WATER_LEVEL - 0.13) return false;
  return true;
}
const HULL = [
  [0, 0],
  [1.9, 0],
  [-1.9, 0],
  [0, 1.9],
  [0, -1.9],
];
export const BOAT_DECK = WATER_LEVEL + 0.54;
export function sailStep(from: Vector3, to: Vector3) {
  const next = from.clone();
  if (canSail(to.x, next.z)) next.x = to.x;
  if (canSail(next.x, to.z)) next.z = to.z;
  next.y = BOAT_DECK;
  return next;
}
export function boundaryHint(at: Point) {
  return hypot(at.x, at.z) > LIMIT - 6 ? "Open ocean ahead. Turn back toward the island." : null;
}
