export type Creature = "gull" | "crab" | "turtle" | "fish" | "pip";

/**
 * Heading in radians of each exported model's own "front", measured as atan2(x, z): 0 faces +Z and
 * a positive angle turns toward +X. Measured from top-down renders of the Tripo exports.
 */
export const FORWARD: Record<Creature, number> = {
  gull: 0,
  crab: Math.PI / 2,
  turtle: Math.PI * 3 / 4,
  fish: 0,
  pip: Math.PI / 2,
};

/** The rotation about Y that makes a model's front point along `heading` (atan2(x, z) of the travel direction). */
export function yawFor(creature: Creature, heading: number) {
  return heading - FORWARD[creature];
}

export function headingOf(dx: number, dz: number) {
  return Math.atan2(dx, dz);
}

/** Shortest signed angle from `from` to `to`. */
export function angleDelta(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
