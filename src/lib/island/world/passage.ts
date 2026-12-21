import { CatmullRomCurve3, Vector3 } from "three";
import { sceneAt } from "./encounters";
import { BOAT_DECK, canSail, distance, HOME, type Point } from "./channels";

export const STRAIT: [number, number, number] = [-11, BOAT_DECK, 69];
const points = [
  [-11, 69],
  [-11, 58],
  [-12, 47],
  [-22, 40],
  [-39, 37],
  [-53, 27],
  [-70, 18],
  [-82, 4],
  [-84, -13],
  [-84, -26],
  [-84, -38],
  [-72, -55],
  [-57, -68],
  [-32, -84],
  [-7, -92],
  [14, -92],
  [38, -80],
  [63, -67],
  [81, -48],
  [88, -24],
  [87, -4],
  [75, 15],
  [61, 29],
  [36, 40],
  [15, 40],
  [1, 38],
  [-4, 34],
  [HOME.boat.x, HOME.boat.z],
];
// Centripetal tangents keep the bow following the current through the narrow turns.
// Resample in metres so the ride keeps a constant pace around bends.
const course = new CatmullRomCurve3(points.map(([x, z]) => new Vector3(x, BOAT_DECK, z)));
course.arcLengthDivisions = 3600;
export const passage = course.getSpacedPoints(1800);

const speeds = passage.map((p, i) =>
  sceneAt(p) === "kraken" ? 3.55 : sceneAt(p) === "dolphins" ? 3.18 : i > passage.length - 85 ? 4 : 7.7,
);

function clear(a: Point, b: Point) {
  const n = Math.ceil(distance(a, b) * 2);
  for (let i = 1; i <= n; i++) if (!canSail(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false;
  return true;
}
export function joinPassage(at: Point) {
  if (distance(at, HOME.boat) < 8) return null;
  const candidates = passage.map((p, i) => ({ i, d: distance(at, p) })).sort((a, b) => a.d - b.d);
  for (const { i } of candidates) {
    if (!clear(at, passage[i])) continue;
    // Aim a few metres ahead so resuming the tour never steers back to a sample behind the boat.
    const ahead = Math.min(passage.length - 1, i + 9);
    return clear(at, passage[ahead]) ? ahead : i;
  }
  return null;
}
export type Cruise = { next: number };
export function cruiseStep(ride: Cruise, at: Vector3, dt: number) {
  const here = at.clone();
  let remaining = dt;
  while (ride.next < passage.length) {
    const target = passage[ride.next];
    const d = distance(here, target);
    const speed = speeds[ride.next];
    if (d > speed * remaining) return here.lerp(target, (speed * remaining) / d);
    // Spend the remaining frame time on the next segment, even on a slow device.
    remaining -= d / speed;
    here.copy(target);
    ride.next++;
  }
  return null;
}
