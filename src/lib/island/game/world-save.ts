import { HOTSPOTS, type HotspotId } from "../house/house-layout";
import { SKILL_GROUPS } from "../skills/skills";

export type Quality = "light" | "balanced" | "crisp";
export type MotionPreference = "system" | "calm" | "full";
export type LookSpeed = "gentle" | "normal" | "quick";

export interface WorldSettings {
  quality: Quality;
  motion: MotionPreference;
  look: LookSpeed;
  timeOfDay: "day" | "night";
}

export interface WorldSave {
  version: 1;
  discovered: HotspotId[];
  /** Constellations traced in the telescope's sky. */
  constellations: string[];
  /** Whether the first-visit settings introduction has been shown. */
  settingsIntroSeen: boolean;
  /** The first-visit controls card has been read. */
  hintSeen: boolean;
  settings: WorldSettings;
}

export const STORAGE_KEY = "island-house:v1";

export const DISCOVERABLE: HotspotId[] = HOTSPOTS.map((hotspot) => hotspot.id);

export const DEFAULT_SETTINGS: WorldSettings = { quality: "balanced", motion: "system", look: "normal", timeOfDay: "night" };

export const DEFAULT_SAVE: WorldSave = { version: 1, discovered: [], constellations: [], settingsIntroSeen: false, hintSeen: false, settings: DEFAULT_SETTINGS };

/** Pixel-ratio caps for the canvas: lower is lighter on the battery, higher is sharper. */
export const QUALITY_DPR: Record<Quality, [number, number]> = { light: [1, 1], balanced: [1, 1.5], crisp: [1, 2] };

/** Multiplier for the camera's drag-to-look speed. */
export const LOOK_SPEED: Record<LookSpeed, number> = { gentle: 0.5, normal: 1, quick: 1.7 };

const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  typeof value === "string" && (options as readonly string[]).includes(value) ? (value as T) : fallback;

/** Read a saved game from storage text. Anything missing or damaged falls back to defaults; it never throws. */
export function parseSave(raw: string | null): WorldSave {
  if (!raw) return DEFAULT_SAVE;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return DEFAULT_SAVE;
  }
  if (typeof data !== "object" || data === null) return DEFAULT_SAVE;
  const record = data as Record<string, unknown>;
  const settings = (typeof record.settings === "object" && record.settings !== null ? record.settings : {}) as Record<string, unknown>;
  const discovered = Array.isArray(record.discovered)
    ? DISCOVERABLE.filter((id) => (record.discovered as unknown[]).includes(id))
    : [];
  return {
    version: 1,
    discovered,
    constellations: SKILL_GROUPS.map((group) => group.id).filter((id) => Array.isArray(record.constellations) && (record.constellations as unknown[]).includes(id)),
    settingsIntroSeen: typeof record.settingsIntroSeen === "boolean" ? record.settingsIntroSeen : true,
    hintSeen: record.hintSeen === true,
    settings: {
      quality: oneOf(settings.quality, ["light", "balanced", "crisp"], DEFAULT_SETTINGS.quality),
      motion: oneOf(settings.motion, ["system", "calm", "full"], DEFAULT_SETTINGS.motion),
      look: oneOf(settings.look, ["gentle", "normal", "quick"], DEFAULT_SETTINGS.look),
      timeOfDay: oneOf(settings.timeOfDay, ["day", "night"], DEFAULT_SETTINGS.timeOfDay),
    },
  };
}

export const serializeSave = (save: WorldSave) => JSON.stringify(save);

export function recordDiscovery(save: WorldSave, id: HotspotId): { save: WorldSave; isNew: boolean } {
  if (save.discovered.includes(id)) return { save, isNew: false };
  return { save: { ...save, discovered: DISCOVERABLE.filter((entry) => entry === id || save.discovered.includes(entry)) }, isNew: true };
}

export function recordConstellation(save: WorldSave, id: string): WorldSave {
  if (save.constellations.includes(id) || !SKILL_GROUPS.some((group) => group.id === id)) return save;
  return { ...save, constellations: SKILL_GROUPS.map((group) => group.id).filter((entry) => entry === id || save.constellations.includes(entry)) };
}

export function loadSave(): WorldSave {
  try {
    return parseSave(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_SAVE;
  }
}

export function persistSave(save: WorldSave) {
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeSave(save));
  } catch {
    // Private browsing or a full disk: the game still works, it just will not remember.
  }
}
