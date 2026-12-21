export const chapters = [
  "Welcome",
  "United Airlines",
  "Axiom CI",
  "UX Architect",
  "Sunset and stargazing",
  "Drift Island",
] as const;
// Only timed scenes and walks move the progress bar. Both decisions wait for input.
export const duration = [4, 0, 0, 8, 9, 3] as const;
export const walkTime = [0, 3, 3, 4, 4, 0, 0] as const;
export const length = duration.reduce<number>((sum, n, i) => sum + n + walkTime[i], 0);
export type Shot = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type Choice = 0 | 1;
export type Visit = {
  shot: Shot;
  walking: boolean;
  night: boolean;
  free: boolean;
  paused: boolean;
  selected: Choice | null;
  revealed: boolean;
  complete: boolean;
};
type Entry = Partial<Pick<Visit, "free" | "paused" | "walking" | "night">>;
export const start = (
  shot: Shot = 0,
  { free = false, paused = false, walking = false, night = false }: Entry = {},
): Visit => ({
  shot,
  walking,
  // Stargazing sets night. Carry the current light through visits and docking.
  night: shot !== 0 && (night || shot === 5 || (shot === 4 && !walking)),
  free,
  paused,
  selected: null,
  revealed: false,
  complete: false,
});
export function toggleTimeOfDay(visit: Visit): Visit {
  return visit.free && visit.shot === 6 ? { ...visit, night: !visit.night } : visit;
}
export const isDecision = (shot: Shot) => shot === 1 || shot === 2;
export function choose(visit: Visit, selected: Choice): Visit {
  return !visit.walking && isDecision(visit.shot) ? { ...visit, selected, revealed: true } : visit;
}
export function progress(shot: Shot, elapsed: number, walking = false) {
  if (shot === 6) return 1;
  const previous = duration.slice(0, shot).reduce<number>((s, n, i) => s + n + walkTime[i], 0);
  return (
    (previous +
      (walking ? Math.min(elapsed, walkTime[shot]) : walkTime[shot] + Math.min(elapsed, duration[shot]))) /
    length
  );
}
export function nextStop(visit: Visit): Visit {
  if (visit.free) return start(6, { free: true, night: visit.night });
  if (visit.shot >= 5) return visit;
  const target = (visit.shot + 1) as Shot;
  return start(target, { walking: walkTime[target] > 0, night: visit.night });
}
export function advance(visit: Visit, age: number): Visit {
  const { paused, free, selected, shot, complete } = visit;
  if (paused || free || selected !== null || complete || shot === 6) return visit;
  if (visit.walking) return age >= walkTime[shot] ? start(shot, { night: visit.night }) : visit;
  if (isDecision(shot) || age < duration[shot]) return visit;
  return shot === 5 ? { ...visit, complete: true } : nextStop(visit);
}
