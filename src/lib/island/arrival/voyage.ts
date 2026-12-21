import { clamp, ease, type Point } from "./frame";
import { distance } from "./walk";

export const slip: Point = [510, 906],
  buoy: Point = [477, 1132];
export const stations = { pod: [-1020, 1470], wreck: [2360, 1380] } satisfies Record<string, Point>;
export const lengths = { pod: 9.5, wreck: 12.8 };
export type Encounter = keyof typeof stations;
export type Leg = "launch" | "open" | Encounter | "dock" | "ashore";
export type Helm = "auto" | "manual" | "home";
export type NavState = {
  arrival: boolean;
  leg: Leg;
  helm: Helm;
  paused: boolean;
  pod: boolean;
  wreck: boolean;
  destination: Encounter | null;
};
export type Sound = (effect: "whistle" | "timber" | "splash", pan?: number) => void;

const bounds = [-2160, -1330, 3520, 2660];
// A cluster shares one waterline so the boat cannot squeeze between
// two rocks in the same outcrop. The last two numbers allow for the hull.
type Coast = [x: number, y: number, rx: number, ry: number];
type Rock = [x: number, y: number, width: number];
const reefs: Rock[][] = [
  [[-1690, 1310, 203]],
  [[-1450, 1130, 109]],
  [
    [-370, 1104, 162],
    [-413, 1100, 83],
  ],
  [[344, 1940, 189]],
  [
    [1378, 2005, 255],
    [1514, 1979, 98],
  ],
  [[1767, 914, 155]],
  [
    [3101, 1464, 247],
    [3030, 1491, 112],
  ],
  [[2060, 205, 266]],
  [
    [-540, -220, 177],
    [-467, -191, 69],
  ],
  [[660, -671, 144]],
];
export const rocks = reefs.flat();
function waterline(group: Rock[]): Coast {
  const west = Math.min(...group.map(([x, , w]) => x - w / 2));
  const east = Math.max(...group.map(([x, , w]) => x + w / 2));
  const north = Math.min(...group.map(([, y, w]) => y - w * 0.14));
  const south = Math.max(...group.map(([, y, w]) => y + w * 0.14));
  return [(west + east) / 2, (north + south) / 2, (east - west) / 2 + 81, (south - north) / 2 + 31];
}
const coasts: Coast[] = [[765, 503, 840, 469], ...reefs.map(waterline)];
const relative = ([x, y]: Point, [cx, cy, rx, ry]: Coast): Point => [(x - cx) / rx, (y - cy) / ry];
const absolute = ([x, y]: Point, [cx, cy, rx, ry]: Coast): Point => [cx + x * rx, cy + y * ry];
export const onWater = (p: Point) => coasts.every((coast) => Math.hypot(...relative(p, coast)) >= 1 - 1e-7);
const ring = coasts
  .flatMap((coast, index) => {
    const count = index === 0 ? 16 : 10;
    return Array.from({ length: count }, (_, i) => {
      const angle = (i * Math.PI * 2) / count;
      return absolute([Math.cos(angle) * 1.14, Math.sin(angle) * 1.17], coast);
    });
  })
  .filter(onWater);
export const mixPoint = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const approaches = { pod: [-840, 1640], wreck: [2100, 1580], home: buoy } satisfies Record<string, Point>;

// In local coordinates each obstacle is a unit circle. Reject a segment
// when its nearest point to any coast falls inside that circle.
export function clearPassage(a: Point, b: Point) {
  const minX = Math.min(a[0], b[0]),
    maxX = Math.max(a[0], b[0]);
  const minY = Math.min(a[1], b[1]),
    maxY = Math.max(a[1], b[1]);
  for (const coast of coasts) {
    const [x, y, rx, ry] = coast;
    if (minX > x + rx || maxX < x - rx || minY > y + ry || maxY < y - ry) continue;
    const [ux, uy] = relative(a, coast);
    const dx = (b[0] - a[0]) / rx,
      dy = (b[1] - a[1]) / ry;
    const t = clamp(-(ux * dx + uy * dy) / (dx * dx + dy * dy || 1));
    if (Math.hypot(ux + dx * t, uy + dy * t) < 1 - 1e-7) return false;
  }
  return true;
}
function safePoint(p: Point): Point {
  const end: Point = [clamp(p[0], bounds[0], bounds[2]), clamp(p[1], bounds[1], bounds[3])];
  for (const coast of coasts) {
    const [x, y] = relative(end, coast);
    const d = Math.hypot(x, y);
    if (d < 1) return absolute(d ? [x / d, y / d] : [0, 1], coast);
  }
  return end;
}

// A few fixed offshore waypoints keep the whole coast navigable, including
// returning from behind the lighthouse. Only solve on a course change.
export function course(a: Point, b: Point): Point[] {
  const end = safePoint(b);
  if (clearPassage(a, end)) return [end];
  const nodes = [a, ...ring, end],
    last = nodes.length - 1;
  const cost = nodes.map(() => Infinity),
    parent = nodes.map(() => -1),
    seen = new Set<number>();
  cost[0] = 0;
  for (;;) {
    let i = -1;
    for (let j = 0; j < nodes.length; j++) if (!seen.has(j) && cost[j] < (i < 0 ? Infinity : cost[i])) i = j;
    if (i < 0 || i === last) break;
    seen.add(i);
    for (let j = 1; j < nodes.length; j++) {
      if (seen.has(j)) continue;
      const c = cost[i] + distance(nodes[i], nodes[j]);
      if (c < cost[j] && clearPassage(nodes[i], nodes[j])) {
        cost[j] = c;
        parent[j] = i;
      }
    }
  }
  if (parent[last] === -1) return [];
  const out: Point[] = [];
  for (let i = last; i > 0; i = parent[i]) out.unshift(nodes[i]);
  return out;
}

// All inbound travel is on one bearing. Cubic interpolation varies the speed
// near each encounter without reversing course or moving the pier.
const bearing = (x: number): Point => [x, slip[1] + (slip[0] - x) * 0.52];
const passing = (x: number, offset: number): Point => [x, bearing(x)[1] - offset];
const inboundStations = { pod: passing(-2580, 160), wreck: passing(-890, 252) };
const crossing = 4.7,
  approach = 4.1,
  docking = 2.7;
export const arrivalDuration = lengths.pod + crossing + lengths.wreck + approach + docking;
function approachPier(
  from: number,
  to: number,
  startSpeed: number,
  endSpeed: number,
  duration: number,
  t: number,
) {
  const u = clamp(t / duration);
  const x =
    from + (to - from) * u * u * (3 - 2 * u) + duration * u * (1 - u) * (startSpeed * (1 - u) - endSpeed * u);
  return bearing(x);
}

export class Voyage {
  pos: Point = [...slip];
  velocity: Point = [0, 0];
  leg: Leg = "launch";
  helm: Helm;
  paused = false;
  clock = 0;
  age = 0;
  visited = { pod: false, wreck: false };
  destination: Encounter | null = null;
  route: Point[] = [];
  private entry: Point = [...slip];
  private blocked: Encounter | null = null;
  private startSpeed = 0;
  constructor(
    auto: boolean,
    private sound: Sound = () => {},
    readonly arrival = false,
  ) {
    this.helm = auto || arrival ? "auto" : "manual";
    if (arrival) {
      this.pos = bearing(-2790);
      this.begin("pod");
    }
  }
  get stops() {
    return this.arrival ? inboundStations : stations;
  }
  get status(): NavState {
    return {
      leg: this.leg,
      arrival: this.arrival,
      helm: this.helm,
      paused: this.paused,
      ...this.visited,
      destination: this.destination,
    };
  }
  get speed() {
    return Math.hypot(...this.velocity);
  }
  private begin(leg: Leg) {
    this.age = 0;
    this.leg = leg;
    this.entry = [...this.pos];
    this.startSpeed = this.speed;
    this.route = [];
    this.destination = null;
  }
  private plan() {
    if (this.helm === "manual") return;
    this.destination =
      this.helm === "home" ? null : !this.visited.pod ? "pod" : !this.visited.wreck ? "wreck" : null;
    if (!this.destination) this.helm = "home";
    this.route = course(this.pos, approaches[this.destination ?? "home"]);
  }
  setHelm(mode: Helm) {
    if (this.arrival || this.leg === "dock" || this.leg === "ashore") return;
    this.paused = false;
    this.helm = mode;
    this.route = [];
    this.destination = null;
    if (this.leg === "launch") return;
    if (this.leg === "pod" || this.leg === "wreck") {
      if (mode === "auto") return;
      // Let someone steer away without immediately retriggering the sequence.
      this.blocked = this.leg;
      if (this.age > (this.leg === "wreck" ? 9.6 : lengths.pod - 0.95)) this.visited[this.leg] = true;
      this.begin("open");
    }
    this.plan();
  }
  navigate(target: Point | Encounter) {
    if (this.arrival || this.paused || this.leg === "dock" || this.leg === "ashore") return;
    this.setHelm("manual");
    if (typeof target === "string") {
      this.destination = target;
      this.blocked = null;
    }
    this.route = course(
      this.leg === "launch" ? buoy : this.pos,
      typeof target === "string" ? approaches[target] : target,
    );
  }
  private event(kind: Encounter, dt: number) {
    const t = this.age;
    const cue = (at: number, name: Parameters<Sound>[0], pan = 0) => {
      if (t >= at && t - dt < at) this.sound(name, pan);
    };
    if (kind === "pod") {
      for (const [i, at] of breaches.entries()) {
        if (i % 2 === 0) cue(at + 0.13, "whistle", i % 4 ? -0.5 : 0.5);
        cue(at + 1.63, "splash", i % 4 ? 0.4 : -0.4);
      }
      const [x, y] = stations.pod;
      this.pos = this.arrival
        ? approachPier(-2790, -2350, 64, 92, lengths.pod, t)
        : mixPoint(
            this.entry,
            [x + 190 - 376 * ease(0.1, 8.65, t), y + 165 - 29 * Math.sin(t * 0.59)],
            ease(0, 2.2, t),
          );
    } else {
      cue(1.74, "timber", -0.2);
      cue(2.66, "splash", 0.45);
      cue(3.18, "splash", -0.6);
      cue(5.45, "timber", 0.24);
      cue(6.64, "timber", -0.38);
      cue(7.62, "splash");
      cue(8.87, "splash", -0.3);
      cue(9.56, "splash", 0.51);
      const [x, y] = stations.wreck;
      this.pos = this.arrival
        ? approachPier(-1140, -640, 72, 64, lengths.wreck, t)
        : mixPoint(
            this.entry,
            [x - 281 + 573 * ease(0.5, 12.5, t), y + 230 + 36 * Math.sin(0.27 * t)],
            ease(0, 2.9, t),
          );
    }
    if (t >= lengths[kind]) {
      this.visited[kind] = true;
      this.begin("open");
      if (this.arrival) {
        if (kind === "pod") this.destination = "wreck";
        else this.helm = "home";
      } else this.plan();
    }
  }
  tick(dt: number, steer: Point = [0, 0]) {
    if (this.paused || this.leg === "ashore" || dt <= 0) return;
    const before = this.pos;
    this.clock += dt;
    this.age += dt;
    const demand = Math.hypot(...steer);
    if (
      demand > 0.08 &&
      (this.helm !== "manual" || this.route.length || this.leg === "pod" || this.leg === "wreck")
    )
      this.setHelm("manual");
    if (this.leg === "launch") {
      this.pos = mixPoint(slip, buoy, ease(0, 1.85, this.age));
      if (this.age >= 1.85) {
        const { route, destination } = this;
        this.begin("open");
        this.route = route;
        this.destination = destination;
        this.plan();
      }
    } else if (this.arrival && this.leg === "open") {
      if (!this.visited.wreck) {
        this.pos = approachPier(-2350, -1140, 92, 72, crossing, this.age);
        if (this.age >= crossing) this.begin("wreck");
      } else {
        this.pos = approachPier(-640, 279, 64, 106, approach, this.age);
        if (this.age >= approach) this.begin("dock");
      }
    } else if (this.leg === "dock") {
      this.pos = this.arrival
        ? approachPier(279, slip[0], 106, 0, docking, this.age)
        : mixPoint(this.entry, slip, ease(0, 2.55, this.age));
      if (this.age >= docking) {
        this.pos = [...slip];
        this.begin("ashore");
      }
    } else if (this.leg === "pod" || this.leg === "wreck") {
      this.event(this.leg, dt);
    } else {
      const p = this.route[0];
      if (p) {
        const d = distance(p, this.pos);
        const top = this.helm === "manual" ? 320 : 370;
        const speed = Math.min(
          top,
          Math.max(this.speed, this.startSpeed * 0.3) + dt * 396,
          this.route.length === 1 ? 60 + Math.sqrt(d * 760) : top,
        );
        const u = Math.min(1, (speed * dt) / (d || 1));
        this.pos = mixPoint(this.pos, p, u);
        if (u >= 1 || d < 0.05) {
          this.pos = p;
          this.route.shift();
        }
      } else {
        const u = 1 - Math.exp(-7.5 * dt);
        const v = mixPoint(this.velocity, [steer[0] * 335, steer[1] * 335], u);
        this.pos = safePoint([this.pos[0] + v[0] * dt, this.pos[1] + v[1] * dt]);
      }
      if (this.blocked && distance(this.pos, stations[this.blocked]) > 535) this.blocked = null;
      if (this.helm === "home" && !this.route.length) {
        this.begin("dock");
      } else if (this.helm !== "home") {
        for (const id of ["pod", "wreck"] as const) {
          if (this.destination && this.destination !== id) continue;
          const direct = this.destination === id;
          if (
            (direct && !this.route.length) ||
            (!direct && !this.visited[id] && this.blocked !== id && distance(this.pos, stations[id]) < 365)
          ) {
            this.begin(id);
            break;
          }
        }
      }
    }
    this.velocity = [(this.pos[0] - before[0]) / dt, (this.pos[1] - before[1]) / dt];
  }
}
export const breaches = [0.66, 1.25, 2.13, 3.9, 4.56, 5.02, 6.41];
