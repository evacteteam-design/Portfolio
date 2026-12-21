export type Point = [number, number];
export type Place = "cottage"|"desk"|"books"|"scope"|"garden"|"lighthouse"|"pier";
export const places:Record<Place,Point>={
  cottage:[10.7,-15.06],
  desk:[7.33,-20.22],
  books:[14.18,-17.3],
  scope:[13.55,-20.94],
  garden:[18.49,-14.02],
  lighthouse: [-31, -34],
  pier: [0, 12.7],
};
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function ramp(a: number, b: number, v: number) {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const fork: Point = [0.65, 0.25];
function curve(...points: Point[]) {
  const path: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i - 1] ?? points[i],
      b = points[i],
      c = points[i + 1],
      d = points[i + 2] ?? c;
    const count = Math.ceil(distance(b, c) * 1.4);
    for (let j = 0; j < count; j++) {
      const t = j / count;
      const component = (k: number) =>
        b[k] +
        0.5 *
          t *
          (c[k] - a[k] + t * (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k] + t * (3 * b[k] - a[k] - 3 * c[k] + d[k])));
      path.push([component(0), component(1)]);
    }
  }
  return [...path, points[points.length - 1]];
}
export const trails = {
  pier: curve(places.pier, [0, 6], [0, 3], fork),
  cottage: curve(fork, [2.6, -2.5], [6.8, -5], [8.1, -8.3], [10.55, -10.8], places.cottage),
  lighthouse: curve(
    fork,
    [-4, -2.5],
    [-11, -6.9],
    [-15, -12],
    [-22, -16],
    [-26, -23],
    [-30, -27],
    places.lighthouse,
    [-31, -36],
  ),
  garden:curve([10.57,-10.81],[14.24,-11.22],[17.64,-11.99],places.garden),
  ridge: curve([8.1, -8.3], [3.2, -10.1], [-2, -14], [-11, -15], [-19, -20], [-26, -23]),
};
const segments = Object.entries(trails).flatMap(([id, path]) =>
  path.slice(1).map(([x, z], i) => {
    const [x0, z0] = path[i],
      dx = x0 - x,
      dz = z0 - z;
    return { x, z, dx, dz, inv: 1 / (dx * dx + dz * dz), r: id === "lighthouse" || id === "ridge" ? 0.91 : 1.43 };
  }),
);
// Signed distance to the path edge. Adjacent paths merge at forks.
export function margin(x: number, z: number) {
  let best = 10;
  for (const s of segments) {
    const a = x - s.x,
      b = z - s.z;
    if (Math.abs(a) > best + 2.6 || Math.abs(b) > best + 2.6) continue;
    const t = clamp((a * s.dx + b * s.dz) * s.inv);
    best = Math.min(best, Math.sqrt((a - t * s.dx) ** 2 + (b - t * s.dz) ** 2) - s.r);
  }
  return best;
}

export function shoreline(x: number, z: number) {
  const main = 28 - Math.hypot((x - 6) * 0.86, z + 20);
  const point = 14 - Math.hypot((x + 29) * 0.87, z + 34);
  const neck = 18 - Math.hypot((x + 15) * 0.81, z + 26);
  return (
    Math.max(main, point, neck) +
    0.55 * Math.sin(x * 0.44 + z * 0.26) +
    0.34 * Math.sin(x * 0.78 - z * 0.57) +
    0.13 * Math.sin(z * 1.6 + x * 1.32)
  );
}
export const terraceHeight = 2.24;
export function ground(x: number, z: number) {
  const d = shoreline(x, z);
  const sea = Math.min(0.82, d * 0.145);
  const hill = 1.43 * ramp(5.4, 17, d);
  const cape = ramp(-14, -30, x) * ramp(0, 8, d) * 2.8;
  const ridge =
    ramp(-19, -37, z) *
    ramp(0, 10, d) *
    ramp(-26, -3, x) *
    (6 + 1.75 * Math.cos(x * 0.34) + 1.26 * Math.sin(z * 0.56 + x * 0.17));
  const rough =
    0.21 * Math.sin(x * 0.83 + z * 0.52) + 0.23 * Math.cos(z * 0.9 - x * 0.24) + 0.05 * Math.sin(2.2 * x + z * 1.7);
  const shape = sea + hill + cape + ridge + rough * ramp(1, 10, d);
  const house=ramp(5,0,Math.max(Math.abs(x-11)-8.7,Math.abs(z+18)-6.5));
  const light = ramp(6, 2.8, Math.hypot(x + 31, z + 37));
  return (1-house-light)*shape+house*terraceHeight+light*4.82;
}
export const inside=(x:number,z:number)=>x>=5&&x<=16.4&&z<=-14&&z>=-22.6;
export function floorAt(x:number,z:number){
  if(z>4.5&&z<17.1&&Math.abs(x)<1.53)return Math.max(.54,ground(x,z));
  if(inside(x,z)||(Math.abs(x-10.7)<1.82&&z< -12.1&&z>=-14))return terraceHeight+.18*ramp(-12.1,-12.95,z);
  return ground(x,z);
}
export type Obstacle={x:number;z:number;r:number;h:number;w:number;d:number};
export function barrier(x: number, z: number, r: number, h: number, w = 0, d = 0): Obstacle {
  return { x, z, r, h, w, d };
}
export const gap = (o: Obstacle, x: number, z: number) =>
  Math.hypot(Math.max(0, Math.abs(x - o.x) - o.w), Math.max(0, Math.abs(z - o.z) - o.d)) - o.r;
export function walkable(x: number, z: number, blocks: Obstacle[]) {
  if (z >= 4.5 && z < 16.5 && Math.abs(x) < 1.28) return true;
  return (
    ground(x, z) > -0.09 &&
    !blocks.some(
      (b) =>
        Math.abs(x - b.x) < b.r + b.w + 0.24 &&
        Math.abs(z - b.z) < b.r + b.d + 0.24 &&
        gap(b, x, z) < 0.24,
    )
  );
}
// A bounded half-metre search lets people start off-trail. Prefer the main
// paths, but avoid a detour if a destination is already within reach.
export function route(from:Point,to:Place,blocks:Obstacle[]){
const target=places[to];
  const step = 0.5,
    cols = 200,
    rows = 148;
  const key = (x: number, z: number) => Math.round((z + 54) / step) * cols + Math.round((x + 50) / step);
  const pos = (k: number): Point => [(k % cols) * step - 50, Math.floor(k / cols) * step - 54];
  const costs = new Float32Array(rows * cols).fill(Infinity),
    parent = new Int32Array(costs.length).fill(-1);
  const start = key(...from),
    queue = [start],
    best = new Float32Array(costs.length),
    seen = new Uint8Array(costs.length);
  costs[start] = 0;
  const terrain = new Float32Array(costs.length);
  while (queue.length) {
    let n = 0;
    for (let i = 1; i < queue.length; i++) if (best[queue[i]] < best[queue[n]]) n = i;
    const id = queue[n];
    queue[n] = queue[queue.length - 1];
    queue.pop();
    if (seen[id]) continue;
    seen[id] = 1;
    const p = pos(id);
    if (distance(p, target) < 0.44) {
      const path: Point[] = [target];
      for (let k = id; k !== start; k = parent[k]) path.push(pos(k));
      return path.reverse();
    }
    for (const a of [-1, 0, 1])
      for (const b of [-1, 0, 1]) {
        const i = id + a + cols * b;
        if (seen[i] || i < 0 || i >= costs.length) continue;
        const q = pos(i);
        if (!terrain[i]) {
          if (!walkable(...q, blocks)) {
            seen[i] = 1;
            continue;
          }
          terrain[i] =
            inside(...q)
              ? 1
              : 1 + ramp(-0.95, 0.4, margin(...q)) * 4.5;
        }
        if (a && b && !walkable((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, blocks)) continue;
        const cost = costs[id] + terrain[i] * step * (a && b ? 1.414 : 1);
        if (cost >= costs[i]) continue;
        parent[i] = id;
        costs[i] = cost;
        best[i] = cost + distance(q, target);
        queue.push(i);
      }
  }
  return [];
}


export function walkStep(from:Point,dx:number,dz:number,blocks:Obstacle[]){
 const x=from[0]+dx,z=from[1]+dz;
 if(!walkable(x,z,blocks)||Math.abs(floorAt(x,z)-floorAt(...from))>.36)return;
 return [x,z] as Point;
}
