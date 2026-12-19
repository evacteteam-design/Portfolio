import { DOCK, HOUSE_BOUNDS, PALMS } from "@/lib/island/world/island-layout";
import { COTTAGE_VIEW, ISLAND_VIEW, pathPoints, shorePoints, type MapView } from "@/lib/island/game/world-places";
import { FOOTPRINTS } from "@/lib/island/house/house-layout";

export const viewBox = (view: MapView) => `${view.minX} ${view.minZ} ${view.maxX - view.minX} ${view.maxZ - view.minZ}`;

const COLOURS = {
  sea: "#44889d", shallows: "#82cacc", sand: "#f1d39a", grass: "#8abd80", path: "#fffaf0",
  pier: "#c99a63", roof: "#467181", floor: "#f4e4c4", wall: "#8a6a45", furniture: "#d9bf92",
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
    {PALMS.map(({ x,z,rotation }) => <g key={x} transform={`translate(${x} ${z}) rotate(${rotation * 57})`}>
      <ellipse cx={.5} cy={.8} rx={2} ry={1.35} fill="#174537" opacity=".22" />
      {[0, 72, 144, 216, 288].map(a => <path key={a} transform={`rotate(${a})`} d="M0 0Q-1-1 0-2.8Q1.4-1.4 0 0" fill={a % 144 ? "#356951" : "#538d60"} />)}
    </g>)}
    <rect x={DOCK.minX} y={DOCK.minZ} width={DOCK.maxX - DOCK.minX} height={DOCK.maxZ - DOCK.minZ} rx={0.4} fill={COLOURS.pier} />
    <polyline points={pathPoints()} fill="none" stroke={COLOURS.path} strokeWidth={1.1} strokeLinecap="round" strokeDasharray="0.1 2.2" />
    <rect x={HOUSE_BOUNDS.minX + 1.3} y={HOUSE_BOUNDS.minZ + 1.3} width={HOUSE_BOUNDS.maxX - HOUSE_BOUNDS.minX - 2.6} height={HOUSE_BOUNDS.maxZ - HOUSE_BOUNDS.minZ - 2.6} rx={1.2} fill={COLOURS.roof} stroke="#fff6d9" strokeWidth={0.5} />
    <path d="M-8.8-10H8.8M.5-13.7V-2.8" stroke="#b7d8d5" strokeWidth=".38" />
    <path d="M-1-2.3V-4H1V-2.3Z" fill="#fe9863" />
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
