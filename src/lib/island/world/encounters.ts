import { MathUtils } from "three";
import { WRECK, LAGOON, distance, type Point } from "./channels";

export const seaScenes = {
  dolphins: { at: LAGOON, radius: 23, length: 6.6 },
  kraken: { at: WRECK, radius: 28, length: 10.6 },
} as const;
export type Encounter = keyof typeof seaScenes;
export function sceneAt(p: Point): Encounter | null {
  for (const key of ["dolphins", "kraken"] as const) {
    const scene = seaScenes[key];
    if (distance(p, scene.at) < scene.radius) return key;
  }
  return null;
}
export function cameraBlend(t: number, duration: number) {
  return MathUtils.smootherstep(t, 0, 1.36) * (1 - MathUtils.smootherstep(t, duration - 1.39, duration));
}
// A ballistic arc with its forward axis tangent to the trajectory at every instant.
export function leap(time: number, index: number) {
  const t = (time - 0.94 - index * 0.71) / 2.24;
  const h = index === 1 ? 4.17 : 3.16;
  const dx = 10.6;
  return {
    t,
    x: (t - 0.5) * dx - index * 0.81 + 1,
    y: 4 * h * t * (1 - t),
    z: (index - 1) * 2.23,
    pitch: Math.atan2(4 * h * (1 - 2 * t), dx),
  };
}

export function attack(t: number) {
  const ease = MathUtils.smootherstep;
  const grab = ease(t, 1.3, 4.8),
    sink = ease(t, 4.82, 8.6);
  return {
    grab,
    sink,
    rise: ease(t, 0.48, 3.56) * (1 - ease(t, 7.12, 10.1)),
    opacity: ease(t, -0.1, 1.28) * (1 - ease(t, 6.8, 8.43)),
  };
}
