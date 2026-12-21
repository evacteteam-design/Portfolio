import { buildings, CHART, PORTS, trails, WRECK, LAGOON } from "@/lib/island/world/channels";
import { passage } from "@/lib/island/world/passage";
import { DOCK } from "@/lib/island/world/island-layout";
import { COTTAGE_VIEW, ISLAND_VIEW, pathPoints, shorePoints, type MapView } from "@/lib/island/game/world-places";
import { orchard } from "@/lib/island/world/grove";
import { FOOTPRINTS } from "@/lib/island/house/house-layout";

export const viewBox = (view: MapView) =>
  `${view.minX} ${view.minZ} ${view.maxX - view.minX} ${view.maxZ - view.minZ}`;

const COLOURS = {
  sea: "#44889d",
  shallows: "#82cacc",
  sand: "#f1d39a",
  grass: "#8abd80",
  path: "#fffaf0",
  pier: "#c99a63",
  roof: "#467181",
  floor: "#f4e4c4",
  wall: "#8a6a45",
  furniture: "#d9bf92",
};

/** The painted island: sea, shallows, sand, grass, the stepping stones, the pier and the cottage roof. */
export function IslandBackdrop({ translucent = false }: { translucent?: boolean }) {
  // The minimap leaves the sea out so the world shows through; the big map keeps it.
  const alpha = translucent ? 0.7 : 1;
  return (
    <>
      {!translucent && (
        <rect
          x={ISLAND_VIEW.minX}
          y={ISLAND_VIEW.minZ}
          width={ISLAND_VIEW.maxX - ISLAND_VIEW.minX}
          height={ISLAND_VIEW.maxZ - ISLAND_VIEW.minZ}
          fill={COLOURS.sea}
        />
      )}
      {shore.map((points, i) => (
        <polygon key={i} points={points} fill={shoreColors[i]} fillOpacity={i === 0 ? alpha * 0.6 : alpha} />
      ))}
      {trails.map((trail, i) => (
        <polyline
          key={i}
          points={trail.map((pt) => pt.join(",")).join(" ")}
          fill="none"
          stroke="#ffe1a2"
          strokeWidth={2.6}
        />
      ))}
      {gardenTrees.map(({ x, z, h }, i) => (
        <g key={i} transform={`translate(${x} ${z})`}>
          <circle cx={0.46} cy={0.47} r={h * 0.282} fill="#405d35" opacity=".42" />
          <circle r={h * 0.26} fill={i % 2 ? "#417647" : "#368259"} />
          <circle cx={-0.26} cy={-0.39} r={h * 0.192} fill={i % 2 ? "#609745" : "#65a84b"} />
        </g>
      ))}
      {buildings
        .filter((b) => b.id !== "beacon")
        .map((b) => (
          <rect
            key={b.id}
            x={b.x - 3.6}
            y={b.z - 3}
            width={7.2}
            height={6}
            fill={b.id === "workshop" ? "#296b6c" : "#d96738"}
            stroke="#fdf0bc"
            strokeWidth={0.38}
            rx={1.1}
          />
        ))}
      <rect
        x={DOCK.minX}
        y={DOCK.minZ}
        width={DOCK.maxX - DOCK.minX}
        height={DOCK.maxZ - DOCK.minZ}
        rx={0.4}
        fill={COLOURS.pier}
      />
      <polyline points={pathPoints()} fill="none" stroke="#ffe1a2" strokeWidth={3.6} strokeLinecap="round" />
      <polyline
        points={pathPoints()}
        fill="none"
        stroke={COLOURS.path}
        strokeWidth={1.1}
        strokeLinecap="round"
        strokeDasharray="0.1 2.2"
      />
      <rect x={-9} y={-13.5} width={18} height={11} rx={1.1} fill="#e86136" stroke="#fff6d9" strokeWidth={0.5} />
      <path d="M-9-8H9M0-8V-2.5" stroke="#ffc37c" strokeWidth={0.55} />
      <circle cx={5.6} cy={-9} r={3.2} fill="#197978" stroke="#ffda84" strokeWidth={0.5} />
      <circle cx={5.6} cy={-9} r={1.8} fill="#3fa59a" />
      <path d="M-1-2V-4H1V-2Z" fill="#ffe2ae" />
    </>
  );
}

/** The cottage floor plan with its walls and furniture. */
export function CottageBackdrop({ translucent = false }: { translucent?: boolean }) {
  return (
    <>
      {!translucent && (
        <rect
          x={COTTAGE_VIEW.minX}
          y={COTTAGE_VIEW.minZ}
          width={COTTAGE_VIEW.maxX - COTTAGE_VIEW.minX}
          height={COTTAGE_VIEW.maxZ - COTTAGE_VIEW.minZ}
          fill={COLOURS.sea}
        />
      )}
      <rect
        x={-8.7}
        y={-13.2}
        width={17.4}
        height={10.4}
        rx={0.5}
        fill={COLOURS.floor}
        fillOpacity={translucent ? 0.75 : 1}
        stroke={COLOURS.wall}
        strokeWidth={0.45}
      />
      <line x1={3} y1={-13.2} x2={3} y2={-7.2} stroke={COLOURS.wall} strokeWidth={0.3} />
      {FOOTPRINTS.map((box, index) => (
        <rect
          key={index}
          x={box.minX}
          y={box.minZ}
          width={box.maxX - box.minX}
          height={box.maxZ - box.minZ}
          rx={0.25}
          fill={COLOURS.furniture}
        />
      ))}
      <rect x={-0.9} y={-3.05} width={1.8} height={0.5} fill="#2f7fb8" />
    </>
  );
}

export const PLAYER_ARROW = "M0,-1 L0.72,0.8 L0,0.42 L-0.72,0.8 Z";

const shoreColors = ["#5edad0", "#ffda8c", "#9aca62", "#7db557"];
const gardenTrees = orchard.filter((t) => Math.abs(t.x) < 41 && t.z > -39);
const shore = [-1.31, -0.42, 0.032, 1.25].map((level) => shorePoints(level, 180));
const route = passage
  .filter((_, i) => i % 8 === 0)
  .map((p) => p.x.toFixed(1) + "," + p.z.toFixed(1))
  .join(" ");
export function SeaChart({ small = false }: { small?: boolean }) {
  return (
    <>
      <rect x={CHART.minX} y={CHART.minZ} width={290} height={290} fill="#166780" />
      <circle r={138} fill="#1c93ab" stroke="#82d8db" strokeDasharray="2 4" />
      {shore.map((points, i) => (
        <polygon key={i} points={points} fill={shoreColors[i]} />
      ))}
      {trails.map((trail, i) => (
        <polyline
          key={i}
          points={trail.map((pt) => pt.join(",")).join(" ")}
          fill="none"
          stroke="#ffe1a2"
          strokeWidth={1.9}
        />
      ))}
      <path d="M-8 -2V-12L0-17 8-12V-2Z" fill="#e86136" stroke="#fff5d6" />
      {!small && (
        <>
          <polyline
            points={route}
            fill="none"
            stroke="#fff7cc"
            strokeWidth={1.5}
            strokeDasharray="1 3.5"
            strokeLinecap="round"
          />
          <g
            textAnchor="middle"
            fontWeight={700}
            fontSize={8.8}
            fill="#fff8df"
            stroke="#125169"
            strokeWidth={1.6}
            paintOrder="stroke"
          >
            <text x={WRECK.x - 11} y={WRECK.z - 14}>
              Ghost ship
            </text>
            <text x={LAGOON.x} y={LAGOON.z + 36}>
              Dolphin bay
            </text>
            <text x={-113} y={-122}>
              N
            </text>
          </g>
          <path d="M-113-118l5 16-5-4-5 4Z" fill="#fff1bd" />
          <path d="M-105-22h14l-3 4h-8ZM-98-23v-11l6 10h-6" fill="#d3ffe7" />
        </>
      )}
      {PORTS.map((p) => (
        <line key={p.id} x1={p.start.x} y1={p.start.z} x2={p.end.x} y2={p.end.z} stroke="#a86b39" strokeWidth={3} />
      ))}
    </>
  );
}
