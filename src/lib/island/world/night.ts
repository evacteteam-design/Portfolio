import { MathUtils, Vector3 } from "three";

/** How dark the island is: 0 is full daylight, 1 is night. Shared by the sky and water shaders. */
export const night = { value: 0 };
// The visible sun, direction of the key light and water reflections share one ephemeris.
export const sunDirection = new Vector3(-.32, .24, -1).normalize();
export const moonDirection = new Vector3(.155, .242, 1).normalize();
const EVENTS = ["aurora", "shower", "satellite", "comet"] as const;
export type PierSkyEvent = typeof EVENTS[number];

/** One of each per rotation, with different paths and timing on each visit. */
export function nextPierSkyEvent(index: number, random = Math.random) {
  const kind = EVENTS[index % EVENTS.length];
  const duration = { aurora: 9, shower: 5, satellite: 5, comet: 10 }[kind];
  return { kind, duration: duration + random() * 2, pause: 1.5 + random() * 3, offset: (random() - .5) * .18 };
}

/** Project a brief diagonal meteor onto the sky dome. The bearing is fixed for the whole pass. */
export function shootingStar(age: number, bearing: number, elevation: number, head: Vector3, tail: Vector3) {
  const duration = 1.15;
  if (age <= 0 || age >= duration) return 0;
  const at = (out: Vector3, t: number) => out.setFromSphericalCoords(1,
    Math.PI / 2 - (elevation - .16 * t), bearing - .25 + .50 * t);
  const t = age / duration;
  at(head, t); at(tail, Math.max(0, t - .27));
  return MathUtils.smoothstep(t, 0, .14) * (1 - MathUtils.smoothstep(t, .7, 1));
}
