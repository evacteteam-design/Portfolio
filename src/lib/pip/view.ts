import type { Quality } from "./quality";
import type { CameraPreset } from "./state";

export interface ViewSettings {
  /** 0 is midnight, 1 is full daylight at Pip's location. */
  sun: number;
  camera: CameraPreset;
  quality: Quality;
  hideUi: boolean;
  music: boolean;
}

const STORAGE_KEY = "pip-view-v1";

const defaults: ViewSettings = { sun: 0.88, camera: "follow", quality: "medium", hideUi: false, music: false };

let current: ViewSettings = { ...defaults };
const listeners = new Set<() => void>();

function persist() {
  try {
    const { sun, camera, quality } = current;
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sun, camera, quality }));
  } catch {
    // Storage can be unavailable in private mode; settings simply won't persist.
  }
}

/** Reads saved choices once on the client; quality falls back to the device-based default. */
export function loadView(fallbackQuality: Quality) {
  let saved: Partial<ViewSettings> = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
  } catch {
    saved = {};
  }
  current = {
    ...defaults,
    sun: typeof saved.sun === "number" ? Math.min(1, Math.max(0, saved.sun)) : defaults.sun,
    camera: saved.camera === "hero" || saved.camera === "overEarth" || saved.camera === "nightSide" ? saved.camera : "follow",
    quality: saved.quality === "low" || saved.quality === "medium" || saved.quality === "high" ? saved.quality : fallbackQuality,
  };
  listeners.forEach((listener) => listener());
}

export function getView() {
  return current;
}

export function setView(patch: Partial<ViewSettings>) {
  current = { ...current, ...patch };
  persist();
  listeners.forEach((listener) => listener());
}

export function subscribeView(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
