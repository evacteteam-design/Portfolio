import { ARRIVAL_ART } from "../assets";
export type Point = [number, number];
export const clamp = (n: number, low = 0, high = 1) => Math.min(high, Math.max(n, low));
export const ease = (low: number, high: number, value: number) => {
  const t = clamp((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};

// Both backgrounds share a dock and waterline, with a different crop for tall screens.
// All scene coordinates live in the corresponding painting's native pixels.
export const landscape = {
  src: ARRIVAL_ART.stage,
  size: [1536, 1024],
  feet: [909, 677],
  actorScale: 1.04,
  boat: [122, 389, 0.42],
  rope: [679, 676],
  chimney: [1445, 20],
  landing: [783, 639],
  posts: [
    [391, 697],
    [683, 785],
    [1084, 855],
  ],
};
export const portrait = {
  src: ARRIVAL_ART.portrait,
  size: [940, 1674],
  feet: [566, 898],
  actorScale: 1.03,
  boat: [129, 758, 0.376],
  rope: [382, 898],
  chimney: [832, 240],
  landing: [461, 854],
  posts: [
    [136, 912],
    [380, 991],
    [709, 1046],
  ],
};
export type Art = typeof landscape | typeof portrait;
export const tallRatio = 1.02;
export function camera(w: number, h: number, tall: boolean, elapsed: number, panX = 0, panY = 0) {
  const art = tall ? portrait : landscape;
  const [iw, ih] = art.size;
  const base = tall ? Math.max(h / ih, w / iw) : Math.max(h / ih, Math.min(w / iw, h / 734));
  const gliding = 1 - ease(0, 4.6, elapsed);
  const scale = base * (1.015 + 0.019 * gliding);
  const width = w / scale,
    height = h / scale;
  const left = iw - width,
    top = ih - height;
  const x = left < 0 ? left : Math.min(tall ? 146 : 141, left * (0.516 + panX * 0.049 - 0.05 * gliding));
  const y = tall
    ? Math.max(top * (0.44 + panY * 0.039 - 0.013 * gliding), top - 402)
    : Math.max(top * 0.67, top - 65) + Math.min(9, top * 0.09) * (panY - 0.42 * gliding);
  return { scale, x, y, width, height };
}
