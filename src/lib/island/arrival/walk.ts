import { clamp, type Point } from "./frame";

export const places = {
  pier: { label: "Pier", at: [728, 804], pin: [730, 861] },
  beacon: { label: "Lighthouse", at: [418, 411], pin: [340, 243] },
  telescope: { label: "Telescope", at: [773, 292], pin: [772, 162] },
  home: { label: "Cottage", at: [1056, 459], pin: [1100, 257] },
  garden: { label: "Garden", at: [1180, 540], pin: [1230, 451] },
} satisfies Record<string, { label: string; at: Point; pin: Point }>;
export type Place = keyof typeof places;
export const stops = Object.keys(places) as Place[];
export const distance = (p: Point, q: Point) => Math.hypot(p[0] - q[0], p[1] - q[1]);

// Screen-space collision contours for the isometric artwork. The beach, lawn
// and dock are walkable in addition to the paths.
const shore: Point[] = [
  [355, 363],
  [623, 283],
  [828, 253],
  [982, 345],
  [1094, 422],
  [1332, 451],
  [1390, 547],
  [1330, 645],
  [1121, 750],
  [870, 791],
  [840, 784],
  [831, 832],
  [626, 832],
  [624, 786],
  [493, 798],
  [291, 751],
  [195, 650],
  [330, 555],
  [523, 512],
  [398, 461],
];
const objects = [
  [481, 471, 68, 40],
  [514, 341, 42, 31],
  [607, 370, 47, 30],
  [866, 350, 54, 32],
  [888, 398, 44, 27],
  [954, 363, 41, 32],
  [1078, 380, 115, 55],
  [1237, 473, 110, 36],
  [1226, 506, 67, 26],
  [1090, 547, 44, 24],
  [1176, 677, 49, 68],
  [1117, 624, 49, 34],
  [962, 620, 41, 28],
  [1017, 692, 58, 40],
  [488, 586, 68, 45],
  [470, 722, 57, 24],
  [344, 687, 50, 40],
  [310, 613, 52, 38],
  [250, 644, 38, 38],
  [409, 537, 50, 22],
  [675, 437, 20, 23],
  [456, 378, 18, 21],
  [980, 446, 21, 16],
  [649, 693, 22, 23],
  [815, 692, 22, 23],
  [601, 758, 28, 29],
  [853, 753, 26, 28],
  [771, 248, 42, 23],
];
export function walkable(x: number, y: number) {
  let inside = false;
  for (let i = 0, j = shore.length - 1; i < shore.length; j = i++) {
    const [ax, ay] = shore[i],
      [bx, by] = shore[j];
    if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) inside = !inside;
  }
  return inside && !objects.some(([cx, cy, rx, ry]) => ((cx - x) / rx) ** 2 + ((cy - y) / ry) ** 2 < 1);
}
function clear(a: Point, b: Point) {
  const steps = Math.ceil(distance(a, b) / 4);
  for (let i = 1; i <= steps; i++) {
    if (!walkable(a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps)) return false;
  }
  return true;
}
const grid = 14,
  cols = 110,
  rows = 64;
const point = (idx: number): Point => [(idx % cols) * grid, Math.floor(idx / cols) * grid];
let open: Uint8Array | undefined;

// Flood only the connected patch beneath the player. A tap on a rock resolves
// to its nearest reachable edge. Remove intermediate turns along clear lines.
export function path(from: Point, to: Point): Point[] {
  if (clear(from, to)) return [to];
  open ??= Uint8Array.from({ length: cols * rows }, (_, i) => Number(walkable(...point(i))));
  const parents = new Int32Array(cols * rows).fill(-1);
  const start = Math.round(from[1] / grid) * cols + Math.round(from[0] / grid);
  const queue: number[] = [];
  for (const offset of [0, 1, -1, cols, -cols, cols + 1, cols - 1, -cols + 1, -cols - 1]) {
    const i = start + offset;
    if (open[i] && clear(from, point(i))) {
      queue.push(i);
      parents[i] = i;
    }
  }
  if (!queue.length) return [];
  let end = queue[0],
    best = Infinity;
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i],
      d = distance(point(p), to);
    if (d < best) {
      best = d;
      end = p;
    }
    if (d < grid * 0.72 && clear(point(p), to)) break;
    for (const q of [p - cols, p - 1, p + 1, p + cols]) {
      if (!open[q] || parents[q] !== -1) continue;
      parents[q] = p;
      queue.push(q);
    }
  }
  const reverse: Point[] = [];
  if (best > 0.01 && clear(point(end), to)) reverse.push(to);
  for (;;) {
    reverse.push(point(end));
    if (parents[end] === end) break;
    end = parents[end];
  }
  const route: Point[] = [];
  let prev = from;
  while (reverse.length) {
    const i = reverse.findIndex((p) => clear(prev, p));
    if (i < 0) break;
    prev = reverse[i];
    route.push(prev);
    reverse.length = i;
  }
  return route;
}

// Guided walks follow the painted paths. Ground clicks and manual input still
// allow short cuts across the grass. Each trail starts at the central fork.
export const fork: Point = [754, 508];
export const trails: Record<Place, Point[]> = {
  pier: [[743, 594], [733, 695], places.pier.at],
  beacon: [[628, 446], [535, 429], places.beacon.at],
  telescope: [[754, 417], [766, 360], places.telescope.at],
  home: [[866, 491], [984, 479], places.home.at],
  garden: [[866, 491], [984, 479], [1068, 484], [1140, 536], places.garden.at],
};

function guidedRoute(from: Point, origin: Place | null, goal: Place): Point[] {
  if (!origin || origin === goal) return path(from, places[goal].at);
  const a = [fork, ...trails[origin]],
    b = [fork, ...trails[goal]];
  let shared = 0;
  while (a[shared + 1] && b[shared + 1] && distance(a[shared + 1], b[shared + 1]) < 1) shared++;
  const via = [...a.slice(shared, -1).reverse(), ...b.slice(shared + 1)];
  const route: Point[] = [];
  let point = from;
  for (const waypoint of via) {
    const leg = path(point, waypoint);
    if (!leg.length || distance(leg[leg.length - 1], waypoint) > 1) return path(from, places[goal].at);
    route.push(...leg);
    point = waypoint;
  }
  return route;
}
export class Walker {
  pos: Point = [...places.pier.at];
  route: Point[] = [];
  destination: Place | null = null;
  step = 0;
  facing = 1;
  back = true;
  walking = false;
  stick: Point = [0, 0];
  keys = new Set<string>();
  stop() {
    this.destination = null;
    this.route = [];
    this.walking = false;
    this.stick = [0, 0];
    this.keys.clear();
  }
  go(target: Place | Point) {
    this.stop();
    this.destination = typeof target === "string" ? target : null;
    this.route =
      typeof target === "string" ? guidedRoute(this.pos, this.nearest(), target) : path(this.pos, target);
  }
  nearest() {
    return stops.find((id) => distance(this.pos, places[id].at) < 72) ?? null;
  }
  tick(dt: number) {
    const k = (a: string, b: string) => Number(this.keys.has(a) || this.keys.has(b));
    let dx = k("ArrowRight", "KeyD") - k("ArrowLeft", "KeyA") + this.stick[0];
    let dy = k("ArrowDown", "KeyS") - k("ArrowUp", "KeyW") + this.stick[1];
    const manual = Math.hypot(dx, dy) > 0.08;
    let stride = dt * (manual ? 218 : 274);
    if (manual) {
      this.route = [];
      this.destination = null;
    } else if (this.route.length) {
      const next = this.route[0];
      dx = next[0] - this.pos[0];
      dy = next[1] - this.pos[1];
      const d = Math.hypot(dx, dy);
      if (d <= stride) {
        stride = d;
        this.route.shift();
      }
    } else {
      this.walking = false;
      return null;
    }
    const m = Math.max(manual ? 1 : 0.001, Math.hypot(dx, dy));
    const [x, y] = this.pos,
      nx = x + (dx / m) * stride,
      ny = y + (dy / m) * stride;
    if (clear(this.pos, [nx, ny])) this.pos = [nx, ny];
    else if (walkable(nx, y)) this.pos = [nx, y];
    else if (walkable(x, ny)) this.pos = [x, ny];
    const moved = distance([x, y], this.pos);
    this.walking = moved > 0.06;
    if (this.walking) {
      this.step += moved * 0.055;
      this.back = dy / m < -0.52;
      if (Math.abs(dx / m) > 0.25) this.facing = dx > 0 ? -1 : 1;
    }
    if (!manual && !this.route.length && this.destination) {
      const site = this.destination;
      this.stop();
      return distance(this.pos, places[site].at) < 20 ? site : null;
    }
    return null;
  }
}
export function stickVector(dx: number, dy: number): Point {
  const r = Math.hypot(dx, dy);
  const factor = clamp((r - 5) / 30) / Math.max(1, r);
  return [dx * factor, dy * factor];
}
