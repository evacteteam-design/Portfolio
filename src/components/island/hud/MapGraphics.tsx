import { DOCK, HOUSE_BOUNDS } from "@/lib/island/world/island-layout";
import { COTTAGE_VIEW, ISLAND_VIEW, pathPoints, shorePoints, type MapView } from "@/lib/island/game/world-places";
import { FOOTPRINTS } from "@/lib/island/house/house-layout";

export const viewBox = (view: MapView) => `${view.minX} ${view.minZ} ${view.maxX - view.minX} ${view.maxZ - view.minZ}`;

const COLOURS = {
  sea: "#bfe6f2", shallows: "#d6f1f4", sand: "#f7e3b4", grass: "#a6da83", path: "#fffaf0",
  pier: "#c99a63", roof: "#7fb1d1", floor: "#f4e4c4", wall: "#8a6a45", furniture: "#d9bf92",
};

/** The painted island: sea, shallows, sand, grass, the stepping stones, the pier and the cottage roof. */
export function IslandBackdrop({ translucent = false }: { translucent?: boolean }) {
  // The minimap leaves the sea out so the world shows through; the big map keeps it.
  const alpha = translucent ? 0.7 : 1;
  return <>
    {!translucent && <rect x={ISLAND_VIEW.minX} y={ISLAND_VIEW.minZ} width={ISLAND_VIEW.maxX - ISLAND_VIEW.minX} height={ISLAND_VIEW.maxZ - ISLAND_VIEW.minZ} fill={COLOURS.sea} />}
    <polygon points={shorePoints(-1.1)} fill={COLOURS.shallows} fillOpacity={translucent ? 0.35 : 1} />
    <polygon points={shorePoints(-0.4)} fill={COLOURS.sand} fillOpacity={alpha} />
    <polygon points={shorePoints(0.05)} fill={COLOURS.grass} fillOpacity={alpha} />
    <rect x={DOCK.minX} y={DOCK.minZ} width={DOCK.maxX - DOCK.minX} height={DOCK.maxZ - DOCK.minZ} rx={0.4} fill={COLOURS.pier} />
    <polyline points={pathPoints()} fill="none" stroke={COLOURS.path} strokeWidth={1.1} strokeLinecap="round" strokeDasharray="0.1 2.2" />
    <rect x={HOUSE_BOUNDS.minX + 1.3} y={HOUSE_BOUNDS.minZ + 1.3} width={HOUSE_BOUNDS.maxX - HOUSE_BOUNDS.minX - 2.6} height={HOUSE_BOUNDS.maxZ - HOUSE_BOUNDS.minZ - 2.6} rx={1.2} fill={COLOURS.roof} stroke="#ffffff" strokeWidth={0.5} />
  </>;
}

/** The cottage floor plan with its walls and furniture. */
export function CottageBackdrop({ translucent = false }: { translucent?: boolean }) {
  return <>
    {!translucent && <rect x={COTTAGE_VIEW.minX} y={COTTAGE_VIEW.minZ} width={COTTAGE_VIEW.maxX - COTTAGE_VIEW.minX} height={COTTAGE_VIEW.maxZ - COTTAGE_VIEW.minZ} fill={COLOURS.sea} />}
    <rect x={-8.7} y={-13.2} width={17.4} height={10.4} rx={0.5} fill={COLOURS.floor} fillOpacity={translucent ? 0.75 : 1} stroke={COLOURS.wall} strokeWidth={0.45} />
    <line x1={3} y1={-13.2} x2={3} y2={-7.2} stroke={COLOURS.wall} strokeWidth={0.3} />
    {FOOTPRINTS.map((box, index) => <rect key={index} x={box.minX} y={box.minZ} width={box.maxX - box.minX} height={box.maxZ - box.minZ} rx={0.25} fill={COLOURS.furniture} />)}
    <rect x={-0.9} y={-3.05} width={1.8} height={0.5} fill="#2f7fb8" />
  </>;
}

export const PLAYER_ARROW = "M0,-1 L0.72,0.8 L0,0.42 L-0.72,0.8 Z";
