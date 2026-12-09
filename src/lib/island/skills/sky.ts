import { ZODIAC_NAMES } from "../assets";
import { SKILL_GROUPS } from "./skills";

export interface View { x: number; y: number; zoom: number }
export const GROUP_SIZE = 430;
export const WORLD = { x: 2900, y: 2100 };
export const FIELD_GRID = { columns: 2048, rows: 1536 };
export const ZOOM = { min: .3, max: 2.4 };
export const START_VIEW: View = { x: -670, y: -490, zoom: ZOOM.min };
export const GROUP_POSITIONS: Record<string, { x: number; y: number }> = {
  research: { x: -1500, y: -750 }, systems: { x: 0, y: -760 }, frontend: { x: 1050, y: -420 },
  ai: { x: -1000, y: 520 }, access: { x: 30, y: 760 }, stories: { x: 1060, y: 540 },
};
export const BLACK_HOLE = { x: 1950, y: -950, r: 120, depth: .84 };
export const SUN = { x: -2300, y: -1500, depth: .58 };
export const RINGED_PLANET = { x: -1140, y: -456, r: 210, depth: 1.16 };

export const ZODIAC = ZODIAC_NAMES;
const creatureSpots = [
  [-2300, -900], [-1900, -1500], [-400, -1750], [700, -1700], [1700, -1770], [2500, 500],
  [2000, 1500], [900, 1700], [-700, 1750], [-1700, 1500], [-2600, -150], [-1000, -1350],
];
export const CREATURES = ZODIAC.map((name, i) => ({ name, x: creatureSpots[i][0], y: creatureSpots[i][1], width: 560 + i % 3 * 60 }));

// A golden-angle spiral spaces any number of skills without stacking new stars on old ones.
export const SKILL_STARS = SKILL_GROUPS.flatMap((group, groupIndex) => group.skills.map((skill, i) => {
  const centre = GROUP_POSITIONS[group.id];
  const r = GROUP_SIZE * .78 * Math.sqrt(i / Math.max(1, group.skills.length - 1));
  const angle = groupIndex + i * Math.PI * (3 - Math.sqrt(5));
  return { group, skill, x: centre.x + r * Math.cos(angle), y: centre.y + r * Math.sin(angle), key: `${group.id}/${skill.id}` };
}));

export const lensRadius = (width: number, height: number) => .48 * Math.min(width, height);
export const chartRadius = (view: View, width: number, height: number) => lensRadius(width, height) / view.zoom;
export const viewOnGroup = (groupId: string, zoom = .95): View => clampView({ ...GROUP_POSITIONS[groupId], zoom });
export const clampView = ({ x, y, zoom }: View): View => ({
  x: Math.min(WORLD.x, Math.max(-WORLD.x, x)), y: Math.min(WORLD.y, Math.max(-WORLD.y, y)),
  zoom: Math.min(ZOOM.max, Math.max(ZOOM.min, zoom)),
});
/** Depth is inverse distance from the observer; the selectable atlas lies on the unit plane. */
export const toScreen = (v: View, w: number, h: number, x: number, y: number, depth = 1) => ({
  x: w / 2 + (x - v.x) * v.zoom * depth, y: h / 2 + (y - v.y) * v.zoom * depth,
});
/** A temporary optical shift in CSS pixels, independent of magnification and never accumulated into aim. */
export const eyepieceView = (aim: View, eyeX: number, eyeY: number) =>
  clampView({ ...aim, x: aim.x + eyeX / aim.zoom, y: aim.y + eyeY / aim.zoom });
export const toWorld = (v: View, w: number, h: number, x: number, y: number) => ({
  x: v.x + (x - w / 2) / v.zoom, y: v.y + (y - h / 2) / v.zoom,
});
export function zoomAt(v: View, factor: number, x: number, y: number, w: number, h: number) {
  const anchor = toWorld(v, w, h, x, y), { zoom } = clampView({ ...v, zoom: v.zoom * factor });
  return clampView({ x: anchor.x - (x - w / 2) / zoom, y: anchor.y - (y - h / 2) / zoom, zoom });
}
