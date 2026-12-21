import { clamp, ease, type Point } from "./frame";
import { fork, trails, distance, places } from "./walk";
import { type Lens } from "./camera";
import { walkTime, type Shot } from "./journey";

const routes = {
  pier: [fork, ...trails.pier],
  board: [fork, ...trails.telescope.slice(0, -1)],
  home: [fork, ...trails.home],
  beacon: [fork, ...trails.beacon],
};

type Trail = { points: Point[]; at: number[]; length: number };
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// Round the junctions within the painted lane. Distance along the path drives
// both shoes and the camera so the character doesn't speed up through bends.
function connect(from: Point[], to: Point[]): Trail {
  const route = [...from.slice(1).reverse(), ...to];
  const points: Point[] = [route[0]];
  for (let i = 1; i < route.length - 1; i++) {
    const a = route[i - 1],
      b = route[i],
      c = route[i + 1];
    const entry = mix(b, a, Math.min(0.45, 46 / distance(a, b)));
    const exit = mix(b, c, Math.min(0.45, 46 / distance(b, c)));
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      points.push(mix(mix(entry, b, t), mix(b, exit, t), t));
    }
  }
  points.push(route[route.length - 1]);
  const at = [0];
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + distance(points[i - 1], points[i]));
  return { points, at, length: at[at.length - 1] };
}

export const walks = {
  1: { trail: connect(routes.pier, routes.board), name: "Departures board", focus: [837, 309], face: -1 },
  2: { trail: connect(routes.board, routes.home), name: "Cottage", focus: [1097, 344], face: -1 },
  3: { trail: connect(routes.home, routes.beacon), name: "Lighthouse", focus: [350, 302], face: 1 },
  4: { trail: connect(routes.beacon, routes.pier), name: "Pier", focus: places.pier.at, face: -1 },
} satisfies Partial<Record<Shot, { trail: Trail; name: string; focus: Point; face: number }>>;
export type WalkId = keyof typeof walks;
export function hasWalk(id: Shot): id is WalkId {
  return id in walks;
}

function sample(trail: Trail, d: number): Point {
  const { points, at, length } = trail;
  if (d <= 0) return points[0];
  if (d >= length) return points[points.length - 1];
  const i = at.findIndex((n) => n >= d);
  return mix(points[i - 1], points[i], (d - at[i - 1]) / (at[i] - at[i - 1]));
}
export function followPath(id: WalkId, elapsed: number) {
  const { trail, face, focus } = walks[id];
  const duration = walkTime[id];
  const span = duration - 0.78;
  const a = clamp(elapsed - 0.4, 0, span);
  const ramp = 0.24;
  const arc =
    a < ramp
      ? (a * a) / (2 * ramp)
      : a > span - ramp
        ? span - ramp - (span - a) ** 2 / (2 * ramp)
        : a - ramp / 2;
  const d = (trail.length * arc) / (span - ramp);
  const feet = sample(trail, d);
  const [px, py] = sample(trail, d - 11),
    [nx, ny] = sample(trail, d + 11);
  const moving = a > 0 && a < span;
  const direction = nx - px;
  const facing = moving && Math.abs(direction) > 4 ? (direction > 0 ? -1 : 1) : face;
  const back = moving ? ny - py < -Math.abs(direction) * 0.68 : a === 0 ? id === 1 : id === 2;
  // Look beyond the next bend while keeping the whole character in frame.
  const look = mix(sample(trail, d - 63), sample(trail, d + 115), 0.57);
  const settle = ease(duration - 1.03, duration - 0.08, elapsed);
  const aim = mix(mix(feet, look, 0.8), focus, 0.47 * settle);
  return { feet, facing, back, moving, step: d * 0.055, aim, settle };
}

export function pathLens(id: WalkId, t: number, w: number, h: number): Lens {
  const { aim, settle } = followPath(id, t);
  const portrait = h > w;
  const pull = ease(0.02, walkTime[id] * 0.46, t);
  const zoom = 1 + 0.22 * (1 - pull) + 0.17 * settle;
  const scale = (portrait ? Math.min(w / 378, h / 545) : Math.min(w / 810, h / 497)) * zoom;
  const width = w / scale,
    height = h / scale;
  const x = aim[0] - width * 0.5;
  const y = aim[1] - height * (portrait ? 0.53 : 0.56) - 54;
  return {
    scale,
    x: width > 1536 ? (1536 - width) / 2 : clamp(x, -37, 1536 - width + 37),
    y: height > 1024 ? (1024 - height) / 2 : clamp(y, -43, 1024 - height + 43),
  };
}
