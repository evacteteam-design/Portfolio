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
const signs = ["Ram", "Bull", "Twins", "Crab", "Lion", "Maiden", "Scales", "Scorpion", "Archer", "Sea-Goat", "Water Bearer", "Fish"];
export const CREATURES = ZODIAC.map((name, i) => ({
  name, title: name[0].toUpperCase() + name.slice(1), counterpart: signs[i],
  glyph: String.fromCodePoint(0x2648 + i, 0xfe0e),
  x: creatureSpots[i][0], y: creatureSpots[i][1], width: 560 + i % 3 * 60, depth: .55 + i % 4 * .08,
}));

// A golden-angle spiral spaces any number of skills without stacking new stars on old ones.
export const SKILL_STARS = SKILL_GROUPS.flatMap((group, groupIndex) => group.skills.map((skill, i) => {
  const centre = GROUP_POSITIONS[group.id];
  const r = GROUP_SIZE * .78 * Math.sqrt(i / Math.max(1, group.skills.length - 1));
  const angle = groupIndex + i * Math.PI * (3 - Math.sqrt(5));
  return { group, skill, x: centre.x + r * Math.cos(angle), y: centre.y + r * Math.sin(angle), key: `${group.id}/${skill.id}` };
}));

/** Join the closest unvisited star to grow a tree without crossing lines. */
export function constellationLinks<T extends { x: number; y: number }>(stars: readonly T[]) {
  const links: { from: T; to: T }[] = [];
  const reached = stars.slice(0, 1), remaining = stars.slice(1);
  while (remaining.length) {
    let distance = Infinity, from = reached[0], next = 0;
    for (const start of reached) {
      for (const [index, end] of remaining.entries()) {
        const d = (end.x - start.x) ** 2 + (end.y - start.y) ** 2;
        if (d < distance) { distance = d; from = start; next = index; }
      }
    }
    const [to] = remaining.splice(next, 1);
    links.push({ from, to });
    reached.push(to);
  }
  return links;
}

export const lensRadius = (width: number, height: number) => .48 * Math.min(width, height);
export const chartRadius = (view: View, width: number, height: number) => lensRadius(width, height) / view.zoom;
export const viewOnGroup = (groupId: string, zoom = .95): View => clampView({ ...GROUP_POSITIONS[groupId], zoom });
export const clampView = ({ x, y, zoom }: View): View => ({
  x: Math.min(WORLD.x, Math.max(-WORLD.x, x)), y: Math.min(WORLD.y, Math.max(-WORLD.y, y)),
  zoom: Math.min(ZOOM.max, Math.max(ZOOM.min, zoom)),
});
/** Frame either a skill cluster or its neighbouring zodiac illustration. */
export function fitTarget(id: string, width: number, height: number) {
  const radius = lensRadius(width, height);
  const zodiac = CREATURES.find(c => c.name === id);
  if (zodiac) return clampView({ x: zodiac.x, y: zodiac.y, zoom: radius * 1.53 / (zodiac.width * .78) });
  return viewOnGroup(id, Math.min(1.05, radius * .81 / (GROUP_SIZE * .78)));
}

/** Interpolate scale logarithmically while preserving the world point under the cursor. */
export function easeView(start: View, end: View, fraction: number): View {
  const zoom = start.zoom * (end.zoom / start.zoom) ** fraction;
  const k = Math.abs(end.zoom - start.zoom) < .00001 ? fraction :
    (1 / zoom - 1 / start.zoom) / (1 / end.zoom - 1 / start.zoom);
  return { x: start.x + (end.x - start.x) * k, y: start.y + (end.y - start.y) * k, zoom };
}

/** Widen the view midway through long moves so nearby stars sweep by
 * while the sky beyond stays legible. Start and settle at zero speed. */
export function atlasFlight(start: View, end: View, progress: number) {
  if (progress >= 1) return end;
  if (progress <= 0) return start;
  const f = progress * progress * (3 - 2 * progress);
  const travel = Math.hypot(end.x - start.x, end.y - start.y);
  const middle = 4 * f * (1 - f);
  const zoom = start.zoom * (end.zoom / start.zoom) ** f;
  const pullback = Math.min(.82, travel / 4300);
  return clampView({
    x: start.x + (end.x - start.x) * f,
    y: start.y + (end.y - start.y) * f,
    zoom: ZOOM.min + (zoom - ZOOM.min) * (1 - middle * pullback),
  });
}

/** Depth is inverse distance from the observer; the selectable atlas lies on the unit plane. */
export const toScreen = (v: View, w: number, h: number, x: number, y: number, depth = 1) => ({
  x: w / 2 + (x - v.x) * v.zoom * depth, y: h / 2 + (y - v.y) * v.zoom * depth,
});
/** A temporary optical shift in CSS pixels, independent of magnification and never accumulated into aim. */
export const eyepieceView = (aim: View, eyeX: number, eyeY: number) =>
  clampView({ ...aim, x: aim.x + eyeX / aim.zoom, y: aim.y + eyeY / aim.zoom });

/** A sideways dolly converges on the skill plane. Distant gas and nearby
 * dust move in opposite directions without moving the clickable stars. */
export type Offset = { x: number; y: number };
export function layerView(v: View, depth: number, offset: Offset): View {
  const k = (1 - 1 / depth) / v.zoom;
  return { x: v.x + offset.x * k, y: v.y + offset.y * k, zoom: v.zoom };
}

/** Start above the rings and arc past the planet. Retrace this approach only
 * if the viewer stayed at the initial constellation. Otherwise exit in place. */
export function throughGlass(v: View, progress: number, initial: boolean): View {
  if (progress >= 1) return v;
  const t = Math.min(1, Math.max(0, (progress - .29) / .7));
  const f = t * t * (3 - 2 * t);
  if (f === 1) return v;
  const arc = 4 * f * (1 - f);
  const x = initial ? (RINGED_PLANET.x + 76 - v.x) * (1 - f) : 0;
  const y = initial ? (RINGED_PLANET.y - 38 - v.y) * (1 - f) - 92 * arc : 0;
  return { x: v.x + x, y: v.y + y, zoom: v.zoom * (.77 + .23 * f - .18 * arc) };
}
export const toWorld = (v: View, w: number, h: number, x: number, y: number) => ({
  x: v.x + (x - w / 2) / v.zoom, y: v.y + (y - h / 2) / v.zoom,
});
export function zoomAt(v: View, factor: number, x: number, y: number, w: number, h: number) {
  const anchor = toWorld(v, w, h, x, y), { zoom } = clampView({ ...v, zoom: v.zoom * factor });
  return clampView({ x: anchor.x - (x - w / 2) / zoom, y: anchor.y - (y - h / 2) / zoom, zoom });
}
