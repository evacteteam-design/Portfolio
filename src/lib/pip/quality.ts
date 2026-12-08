export type Quality = "low" | "medium" | "high";

export interface QualitySettings {
  dpr: [number, number];
  stars: number;
  particles: number;
  multisampling: number;
  bloom: number;
}

export const QUALITY_LEVELS: Quality[] = ["low", "medium", "high"];

export const QUALITY: Record<Quality, QualitySettings> = {
  low: { dpr: [1, 1.5], stars: 420, particles: 160, multisampling: 0, bloom: 0.35 },
  medium: { dpr: [1, 1.5], stars: 900, particles: 360, multisampling: 2, bloom: 0.5 },
  high: { dpr: [1, 2], stars: 1600, particles: 700, multisampling: 4, bloom: 0.6 },
};

/** Phones and small tablets start lighter; everything else starts at medium or high. */
export function initialQuality(): Quality {
  if (typeof window === "undefined") return "medium";
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
  const cores = navigator.hardwareConcurrency ?? 8;
  if (coarse || small || memory <= 4 || cores <= 4) return "low";
  return window.devicePixelRatio > 2.5 ? "medium" : "high";
}

export function lowerQuality(quality: Quality): Quality {
  return QUALITY_LEVELS[Math.max(0, QUALITY_LEVELS.indexOf(quality) - 1)];
}
