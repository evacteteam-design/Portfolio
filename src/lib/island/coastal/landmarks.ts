import * as T from "three";
import { Build, tau, type V } from "./art";

import { skiff } from "./skiff";
import { ground, trails } from "./trails";
const wood = "#966b49",
  dark = "#52382c",
  glass = "#203944",
  teal = "#346662",
  brass = "#e9ab4e",
  white = "#fffef0";

function jetty(b: Build) {
  for (let i = 0; i < 43; i++) {
    const z = 4.88 + i * 0.28;
    b.box(
      [0, 0.461, z],
      [2.94 + b.random() * 0.11, 0.15, 0.273],
      "#e7d8ba",
      "oak",
      [0, b.random() * 0.007 - 0.003, 0.003],
      [1, 0.128],
    );
    for (const x of [-1.29, 1.29]) b.rod([x, 0.532, z], [x, 0.545, z], 0.016, dark);
  }
  for (const s of [-1, 1]) {
    const x = s * 1.494;
    b.box([s * 1.225, 0.27, 10.7], [0.24, 0.31, 12.25], wood, "oak");
    for (let j = 0; j <= 6; j++) {
      const z = 5 + j * 1.9;
      b.rod([x, -1, z], [x, 0.925 + b.random() * 0.126, z], 0.126, "#be997a", 0.115, "oak", 14);
      for (let i = 0; i < 4; i++)
        b.put(
          new T.TorusGeometry(0.122, 0.017, 5, 18),
          [x, 0.776 + i * 0.029, z],
          "#cead83",
          undefined,
          undefined,
          [1.54, 0, 0.04],
        );
      if (j < 6 && !(s === -1 && j === 3))
        b.rope(
          [
            [x, 0.814, z],
            [x, 0.56, z + 0.95],
            [x, 0.814, z + 1.9],
          ],
          0.019,
          "#c89a60",
        );
    }
  }
  // The gangway meets the starboard rail between the two mooring posts.
  for (let i = 0; i < 6; i++) {
    const z = 11.08 + 0.211 * i;
    b.box([-1.966, 0.478, z], [1.08, 0.124, 0.206], "#ffe0be", "marine", undefined, [0.81, 0.135]);
    for (const x of [-2.42, -1.62]) b.rod([x, 0.54, z], [x, 0.548, z], 0.018, brass);
  }
  for (const z of [11.16, 12.02]) b.box([-1.87, 0.337, z], [1.29, 0.18, 0.114], dark, "oak");
  return skiff(b);
}

function lighthouse(b: Build) {
  const z = -37,
    x = -31;
  b.block(x, z, 2.07, 13);
  for (let j = 0; j < 5; j++)
    b.rod(
      [x, 4.7 + j * 1.82, z],
      [x, 6.52 + j * 1.82, z],
      2.04 - j * 0.16,
      j % 2 ? "#d0402e" : white,
      1.88 - j * 0.16,
      "plaster",
      36,
    );
  for (const y of [4.66, 13.81, 15.87]) b.rod([x, y, z], [x, y + 0.298, z], 2.17, glass, 1.95, undefined, 36);
  b.rod([x, 14, z], [x, 15.96, z], 1.03, "#ffdc82", 1.03, undefined, 24);
  for (let j = 0; j < 20; j++) {
    const a = (tau * j) / 20;
    const p = (r: number, y: number): V => [x + r * Math.sin(a), y, z + r * Math.cos(a)];
    b.rod(p(1.91, 14), p(1.91, 14.86), 0.035, glass);
    b.rod(p(1.06, 14), p(1.06, 15.91), 0.07, glass);
  }
  b.put(new T.TorusGeometry(1.92, 0.051, 7, 32), [x, 14.86, z], glass, undefined, undefined, [Math.PI / 2, 0, 0]);
  b.rod([x, 16.1, z], [x, 17.18, z], 1.857, "#af3222", 0.23, undefined, 24);
  b.rod([x, 17.17, z], [x, 18.17, z], 0.103, brass, 0.02);
  b.box([x, 6.02, z + 1.98], [1.33, 2.36, 0.18], teal);
  for (let i = 0; i < 3; i++) b.box([x, 8.15 + i * 1.88, z + 1.79 - i * 0.162], [0.53, 0.93, 0.112], glass);
}
function signs(b: Build) {
  for (const [x, z, first, second] of [
    [-1.69, -2.56, "←   Lighthouse", "Cottage →"],
    [-24.45, -22.72, "←   Beacon", "Cottage →"],
  ] as const) {
    const y = ground(x, z);
    b.block(x, z, 0.096, 2.2);
    b.rod([x, y - 0.22, z], [x, y + 2.18, z], 0.079, wood, 0.065, "oak");
    b.ball([x, y + 2.196, z], [0.077, 0.077, 0.077], brass);
    for (const s of [-1, 1]) {
      if (typeof document === "undefined") continue;
      const canvas = document.createElement("canvas");
      canvas.width = 768;
      canvas.height = 148;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#154846";
      ctx.fillRect(0, 0, 768, 148);
      ctx.strokeStyle = "#ecc78b";
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, 752, 132);
      ctx.fillStyle = "#fff9db";
      ctx.textAlign = "center";
      ctx.font = "bold 88px sans-serif";
      ctx.fillText(s < 0 ? first : second, 384, 104);
      const map = new T.CanvasTexture(canvas);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      const panel = new T.Mesh(new T.PlaneGeometry(2.56, 0.486), new T.MeshBasicMaterial({ map }));
      panel.position.set(x + s * 0.183, y + 1.626 - s * 0.282, z + 0.146);
      b.box([panel.position.x, panel.position.y, z + 0.09], [2.61, 0.528, 0.103], wood, "oak");
      b.root.add(panel);
    }
  }
}

function approach(b: Build) {
  const route = trails.cottage;
  const trim = new T.MeshBasicMaterial({ color: "#ffdd98" });
  for (let i = 4; i < route.length - 4; i += 4) {
    const [x, z] = route[i];
    const [x0, z0] = route[i - 1];
    const a = Math.atan2(x - x0, z0 - z);
    for (const s of [-1, 1]) {
      const xx = x + 1.78 * s * Math.cos(a),
        zz = z + 1.78 * s * Math.sin(a),
        y = ground(xx, zz);
      if (zz < -11.4) continue;
      b.box([xx, y + 0.157, zz], [0.166, 0.591, 0.166], "#272628");
      b.box([xx, y + 0.545, zz], [0.194, 0.058, 0.194], "#141921");
      b.block(xx, zz, 0.075, 0.56);
      const bulb = new T.Mesh(new T.BoxGeometry(0.147, 0.074, 0.147), trim);
      bulb.position.set(xx, y + 0.484, zz);
      b.root.add(bulb);
    }
  }

}
export function landmarks(b: Build) {
  const boat = jetty(b);
  lighthouse(b);
  signs(b);
  approach(b);
  return boat;
}
