import { BEACH_BOTTLE, DECK_SEATING, DOCK, HOUSE_BOUNDS, pathCentre, PIER_APPROACH, PIP_PERCH } from "../world/island-layout";
import { landmarks } from "../world/landmarks";
import { PORTS, seabed, type Port } from "../world/channels";
import { HOTSPOTS, type HotspotId } from "../house/house-layout";

export type PlaceZone = "outside" | "inside" | "sea";

/** Somewhere the traveller can fast travel to. `x`/`z` is a walkable spot a little in front of it. */
export interface Place {
  id: string;
  label: string;
  /** What you will find there, shown under the label. */
  detail: string;
  zone: PlaceZone;
  x: number;
  z: number;
  /** The object this place is next to, when it is a discovery. */
  hotspot?: HotspotId;
  port?: Port;
}

export const HARBOURS: Place[] = [...landmarks.map(p => ({ id: p.id, label: p.title, detail: p.detail, zone: "sea" as const, x: p.x, z: p.z + 1.8, hotspot: p.panel })), ...PORTS.map(port => ({
  id: port.id, label: port.name, detail: port.detail, zone: "sea" as const, ...port.land, port,
}))];

export const PLACES: Place[] = [
  { id: "dock", label: "The dock", detail: "Where the boat landed", zone: "outside", x: 0, z: 22.4 },
  { id: "pier-rock", label: "Stargazing rock", detail: "Sit at the end of the pier and watch the night sky", zone: "outside", ...PIER_APPROACH, hotspot: "pier-rock" },
  { id: "bottle", label: "Beach bottle", detail: "An after-hours note and a challenge for the walk back", zone: "outside", x: BEACH_BOTTLE.x, z: BEACH_BOTTLE.z + 1.2, hotspot: "bottle" },
  { id: "pip", label: "Pip's lookout", detail: "Pip watches the path here", zone: "outside", x: PIP_PERCH.x - 1.2, z: PIP_PERCH.z + 1 },
  { id: "porch", label: "Front porch", detail: "The front door to the cottage", zone: "outside", x: 0, z: -0.2 },
  { id: "firepit", label: "Deck firepit", detail: "Tend the fire between the chairs", zone: "outside", x: DECK_SEATING.pit.x, z: DECK_SEATING.pit.z + 1.4, hotspot: "firepit" },
  { id: "entrance", label: "Inside the door", detail: "The cottage hall", zone: "inside", x: 0, z: -4.2 },
  { id: "bookshelf", label: "Bookshelf", detail: "Case studies", zone: "inside", x: -7, z: -9.9, hotspot: "bookshelf" },
  { id: "map", label: "Wall map", detail: "Work history", zone: "inside", x: -7.6, z: -7.1, hotspot: "map" },
  { id: "chest", label: "Sea chest", detail: "Lessons from pilots, agents and operators", zone: "inside", x: -6.6, z: -5.3, hotspot: "chest" },
  { id: "laptop", label: "Desk laptop", detail: "UX Architect", zone: "inside", x: -0.5, z: -11.2, hotspot: "laptop" },
  { id: "workbench", label: "Workbench", detail: "Design systems", zone: "inside", x: 1.2, z: -9.8, hotspot: "workbench" },
  { id: "journal", label: "Bedside journal", detail: "My story and education", zone: "inside", x: 4.9, z: -10.5, hotspot: "journal" },
  { id: "lamp", label: "Bedside lamp", detail: "Light the bedside table", zone: "inside", x: 6.4, z: -12.5, hotspot: "lamp" },
  { id: "telescope", label: "Telescope", detail: "Skills", zone: "inside", x: 6.9, z: -6.5, hotspot: "telescope" },
];

export type PetTarget = "pip";

/** Returns Pip when the traveller is close enough outdoors, separate from portfolio discoveries. */
export function petTargetAt(position: { x: number; z: number }, indoors: boolean): PetTarget | null {
  return !indoors && Math.hypot(position.x - PIP_PERCH.x, position.z - PIP_PERCH.z) < 2 ? "pip" : null;
}

export const HOTSPOT_LABELS: Record<HotspotId, { name: string; detail: string }> = Object.fromEntries(
  HOTSPOTS.map((hotspot) => {
    const place = PLACES.find((entry) => entry.hotspot === hotspot.id)!;
    return [hotspot.id, { name: place.label, detail: place.detail }];
  }),
) as Record<HotspotId, { name: string; detail: string }>;

export interface MapView { minX: number; maxX: number; minZ: number; maxZ: number }

/** A detail view of the garden and pier. */
export const ISLAND_VIEW: MapView = { minX: -38, maxX: 38, minZ: -36, maxZ: 36 };
/** Just the cottage floor plan. */
export const COTTAGE_VIEW: MapView = { minX: -9.8, maxX: 9.8, minZ: -14.2, maxZ: -1.8 };

/** Where a world position lands inside a map view, as 0 to 1 fractions (for placing HTML buttons over an SVG). */
export function mapFraction(view: MapView, x: number, z: number) {
  return { left: (x - view.minX) / (view.maxX - view.minX), top: (z - view.minZ) / (view.maxZ - view.minZ) };
}

/** Points of the outline where the ground rises past `level` (a height), seen from the middle of the island. */
export function shorePoints(level: number, count = 72): string {
  const points: string[] = [];
  for (let i = 0; i < count; i++) {
    const angle = i / count * Math.PI * 2;
    const at = (r: number) => seabed(Math.cos(angle) * r, Math.sin(angle) * r - 23);
    let outer = 84;
    while (outer > 0 && at(outer) < level) outer -= 0.5;
    let inner = outer, far = outer + 0.5;
    for (let step = 0; step < 8; step++) {
      const mid = (inner + far) / 2;
      if (at(mid) >= level) inner = mid; else far = mid;
    }
    points.push(`${(Math.cos(angle) * inner).toFixed(2)},${(Math.sin(angle) * inner - 23).toFixed(2)}`);
  }
  return points.join(" ");
}

/** The stepping-stone path from the dock to the porch, as map points. */
export function pathPoints(): string {
  const points: string[] = [];
  for (let z = 20.3; z >= -0.4; z -= 1.7) points.push(`${pathCentre(z).toFixed(2)},${z.toFixed(2)}`);
  return points.join(" ");
}

export const MAP_SHAPES = { dock: DOCK, house: HOUSE_BOUNDS };

export type MapMode = "island" | "cottage";
export const mapModeFor = (indoors: boolean): MapMode => (indoors ? "cottage" : "island");
