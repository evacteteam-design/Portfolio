import * as T from "three";
import { shoreline, type Point, distance, clamp } from "./trails";
export type Mode = "arrival" | "walk" | "sail" | "cruise" | "return";
export const dock: Point = [-3.56, 10.78];
export const lagoon: Point = [25, 30],
  shipwreck: Point = [-67, -18];
export const duration = 56;
export const introTime = 9.8;
export const landing = 52.6;
const points = [
  dock,
  [-3.8, 20],
  [5, 26],
  [15, 24],
  [26, 21],
  [44, 7],
  [51, -24],
  [34, -54],
  [6, -62],
  [-27, -62],
  [-53, -48],
  [-55, -31],
  [-54, -15],
  [-46, 0],
  [-26, 15],
  [-9, 21],
  [-4, 17],
  dock,
] as Point[];
const circuit = new T.CatmullRomCurve3(points.map(([x, z]) => new T.Vector3(x, 0, z)));
// Slow down through both encounters and ease to a stop at the jetty.
const seconds = [0, 2.9, 5.4, 8.3, 12, 15.5, 19, 22.9, 26, 29.2, 32.7, 35.4, 41.2, 44, 46.7, 48.8, 50.3, landing];
function location(time: number) {
  let i = 1;
  while (i < seconds.length - 1 && seconds[i] < time) i++;
  let u = clamp((time - seconds[i - 1]) / (seconds[i] - seconds[i - 1]));
  if (i === seconds.length - 1) u = 1 - (1 - u) ** 1.8;
  if (i === 1) u = u ** 1.5;
  return circuit.getPoint((i - 1 + u) / (seconds.length - 1));
}
export function sailingFrame(time: number) {
  const at = location(time),
    dir = location(time + 0.075).sub(location(time - 0.075));
  return {
    at,
    yaw: time >= landing ? 0 : Math.atan2(dir.x, -dir.z),
    speed: dir.length() / 0.15,
    scene: time >= 6.25 && time < 12.85 ? "dolphins" : time >= 33.1 && time < 43.7 ? "kraken" : null,
  };
}
export function seaLane(x: number, z: number) {
  return (
    Math.hypot(x, z + 20) < 86 &&
    shoreline(x, z) < -1.82 &&
    !(Math.abs(x) < 2.69 && z < 18.6 && z > 4) &&
    Math.hypot(x - shipwreck[0], z - shipwreck[1]) > 9
  );
}
// Manual steering must leave room for the rudder to swing clear of the pier.
// Only the controlled cast-off and docking paths enter the berth.
export function steeringLane(x: number, z: number) {
  const edge = Math.max(0, Math.abs(x) - 1.63);
  const end = Math.max(0, z - 17.15, 4.8 - z);
  return (
    seaLane(x, z) && Math.hypot(edge, end) > 2.53 && Math.hypot(x + 2.5, Math.max(0, z - 12.21, 10.97 - z)) > 2.53
  );
}
// Rejoin a safe section of the circuit from a manually sailed location.
// Refuse a shortcut across land even when the pier appears close.
export function rejoin(p: Point, returning = false) {
  let choice = 0,
    score = Infinity;
  for (let i = returning ? 211 : 0; i >= 0 && i <= 211; i += returning ? -1 : 1) {
    const t = Math.min(i * 0.25, landing),
      { x, z } = location(t),
      len = distance(p, [x, z]);
    if (len > score) continue;
    const n = Math.ceil(len * 4);
    let ok = true;
    for (let k = 1; k <= n; k++)
      if (!seaLane(p[0] + ((x - p[0]) * k) / n, p[1] + ((z - p[1]) * k) / n)) {
        ok = false;
        break;
      }
    if (ok) {
      score = len;
      choice = t;
      if (returning && t === landing) break;
    }
  }
  return { time: choice, length: score };
}
