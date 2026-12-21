import * as T from "three";
import { Build, tau, type V } from "./art";

const gold = "#f2b451",
  dark = "#522821",
  ivory = "#fff0cb",
  teal = "#105b67",
  red = "#d84932";
const timber = "#ffe9ca";
const stations = 48;

// From the keel up to the gunwale, over its lip and back down to the
// floor of the cockpit. The last station has a broad, flat transom.
function section(t: number, side: number): V[] {
  const half = 0.926 - (t < 0 ? 0.87 : 0.418) * t * t;
  const lift = (t < 0 ? 0.3 : 0.108) * t * t;
  const p = (x: number, h: number): V => [side * x * half, h + lift, t * 2.27];
  const row = [
    p(0, -0.35),
    p(0.56, -0.268),
    p(0.784, -0.091),
    p(0.86, 0.068),
    p(0.87, 0.1),
    p(0.916, 0.207),
    p(0.975, 0.417),
    p(0.983, 0.454),
    p(1, 0.52),
    p(1, 0.593),
    p(0.907, 0.593),
    p(0.907, 0.51),
    p(0.76, 0.104),
    p(0, 0.104),
  ];
  for (let i = 10; i < row.length; i++) {
    row[i][2] -= t * 0.075;
    if (i >= 12) row[i][1] = 0.104;
  }
  return row;
}
const bands = [dark, teal, teal, ivory, teal, red, gold, red, timber, timber, timber, ivory, dark];

// No separately positioned planks along the waterline. Neighbouring
// strips and the end caps all use the exact same cross section.
export function hull(b: Build) {
  for (const side of [-1, 1]) {
    const curves = Array.from({ length: stations + 1 }, (_, i) => section((i * 2) / stations - 1, side));
    for (let k = 0; k < bands.length; k++) {
      const pos: number[] = [],
        uv: number[] = [],
        index: number[] = [];
      curves.forEach((row, i) => {
        pos.push(...row[k], ...row[k + 1]);
        uv.push(i / stations, k * 0.13, i / stations, (k + 1) * 0.13);
        const n = i * 2;
        if (i) index.push(n - 2, n - 1, n, n, n - 1, n + 1);
      });
      const strip = new T.BufferGeometry();
      strip.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      strip.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
      strip.setIndex(side > 0 ? index : index.reverse());
      strip.computeVertexNormals();
      b.put(strip, [0, 0, 0], bands[k], k >= 8 && k <= 10 ? "marine" : undefined);
    }
    for (const end of [-1, 1]) {
      const row = curves[end < 0 ? 0 : stations];
      const p: V = [0, row[9][1], row[9][2]];
      const inner: V = [0, row[10][1], row[10][2]];
      // Close the outer outline and line the inside of the transom.
      for (const [points, color] of [
        [[...row.slice(0, 10), p], red],
        [[inner, ...row.slice(10)], timber],
        [[p, row[9], row[10], inner], timber],
      ] as const) {
        const verts: number[] = [],
          uv: number[] = [];
        for (let i = 1; i < points.length - 1; i++) {
          const tri = [points[0], points[i], points[i + 1]];
          if (side * end < 0) tri.reverse();
          for (const v of tri) {
            verts.push(...v);
            uv.push(0.5 + v[0] * 0.86, 0.42 + v[1] * 0.5);
          }
        }
        const g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
        g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
        g.computeVertexNormals();
        b.put(g, [0, 0, 0], color, color === timber ? "marine" : undefined);
      }
    }
  }
}
export function skiff(world: Build) {
  const boat = new T.Group();
  world.root.add(boat);
  const b = new Build(boat, world.maps);
  hull(b);
  // Narrow, caulked sole boards, a framed thwart and a foredeck.
  for (let j = -4; j <= 4; j++) {
    const start = -1.64 + 0.054 * j * j,
      end = 1.98 - 0.071 * j * j;
    b.box(
      [0.143 * j, 0.135, (start + end) * 0.5],
      [end - start, 0.063, 0.14],
      j % 2 ? timber : "#fbdaab",
      "marine",
      [0, Math.PI / 2, 0],
      [0.93, 0.09],
    );
  }
  for (const z of [-1.75, 2.04]) {
    const length = z > 0 ? 0.88 : 0.51;
    b.box([0, 0.237, z], [length, 0.238, 0.175], timber, "marine");
    b.box([0, 0.37, z], [length + 0.019, 0.05, 0.199], dark, "marine");
  }
  for (const s of [-1, 1]) {
    b.box([s * 0.44, 0.341, 1.08], [0.072, 0.349, 0.365], timber, "marine");
    b.rod([s * 0.45, 0.22, 1.08], [s * 0.67, 0.511, 1.08], 0.035, dark);
    for (let i = -4; i <= 4; i++) {
      const row = section(i * 0.18, s);
      b.rod(row[12], row[10], 0.031, timber, 0.045, "marine");
      b.ball(row[6], [0.019, 0.019, 0.019], gold);
    }
    for (const t of [-0.61, 0.78]) {
      const [x, y, z] = section(t, s)[9];
      b.rod([x * 0.95, y, z], [x * 0.95, y + 0.085, z], 0.026, gold);
      b.rod([x * 0.95, y + 0.081, z - 0.1], [x * 0.95, y + 0.081, z + 0.1], 0.022, gold);
    }
  }
  for (const z of [0.965, 1.197]) {
    b.box([0, 0.519, z], [1.536, 0.086, 0.228], timber, "marine", undefined, [0.77, 0.12]);
    for (const x of [-0.623, 0.623]) b.rod([x, 0.561, z], [x, 0.568, z], 0.018, gold);
  }
  for (let i = 0; i < 9; i++) {
    const t = -1 + (i + 0.5) * 0.043;
    b.box([0, 0.525 + 0.274 * t * t, t * 2.27], [section(t, 1)[10][0] * 2, 0.063, 0.096], timber, "marine");
  }
  b.rod([0, 0.16, -0.81], [0, 3.58, -0.81], 0.067, timber, 0.042, "marine", 18);
  for (const y of [0.208, 0.609, 1.205, 3.395, 3.56]) b.rod([0, y, -0.81], [0, y + 0.064, -0.81], 0.075, gold);
  b.rod([0, 0.3, -2.27], [0, 0.98, -2.27], 0.055, timber, 0.06, "marine");
  b.rope(
    [
      [0, 3.48, -0.81],
      [0, 2.11, -1.54],
      [0, 0.884, -2.27],
    ],
    0.013,
    ivory,
  );
  b.rod([0, 0.37, 2.282], [0, 0.78, 2.282], 0.038, gold);
  b.box([0, 0.054, 2.37], [0.084, 0.935, 0.218], teal);
  b.rod([0, 0.752, 2.309], [-0.48, 0.72, 1.426], 0.031, timber, 0.044, "marine");
  for (let j = 0; j < 6; j++) {
    b.put(
      new T.TorusGeometry(0.12 + j * 0.012, 0.014, 6, 28),
      [0.242, 0.183 + 0.015 * j, -0.495],
      ivory,
      undefined,
      undefined,
      [tau / 4, 0, 0],
    );
  }
  b.finish();
  // The cloth flexes away from its stitched luff, fixed to the mast.
  const rig = new T.Group();
  boat.add(rig);
  rig.position.z = -0.81;
  const cloth = new T.PlaneGeometry(1, 1, 32, 32);
  const sail = new T.Mesh(
    cloth,
    new T.MeshStandardMaterial({ map: world.maps.sailcloth, roughness: 0.87, side: T.DoubleSide }),
  );
  sail.castShadow = sail.receiveShadow = true;
  rig.add(sail);
  const boom = new Build(rig, world.maps);
  boom.rod([0.035, 1.177, 0], [1.694, 1.287, 0.36], 0.032, timber, 0.021, "marine");
  boom.ball([1.694, 1.287, 0.36], [0.045, 0.045, 0.045], gold);
  boom.finish();
  const pos = cloth.getAttribute("position"),
    uv = cloth.getAttribute("uv");
  function wind(t: number) {
    rig.rotation.y = 0.11 * Math.sin(t * 1.76);
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i);
      const width = 1 - v * 0.985;
      const arc = Math.sin(Math.PI * u) * Math.sin(Math.PI * v) * (0.38 + 0.04 * Math.sin(t * 2.28 + v * 3));
      pos.setXYZ(
        i,
        0.061 + 1.619 * u * width,
        1.206 + 2.185 * v + 0.116 * u * width,
        0.36 * u * width - arc + 0.04 * Math.sin(u * 9 - t * 4) * u * v,
      );
    }
    pos.needsUpdate = true;
    cloth.computeVertexNormals();
  }
  wind(0);
  world.motion.push(wind);
  return boat;
}
