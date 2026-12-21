import { pine } from "./pine";
import { meadow } from "./meadow";
import * as T from "three";
import { Build, tau, type V } from "./art";
import { margin, ground } from "./trails";
export function grove(b: Build) {
  const r = b.random;
  const clock = { value: 0 };
  b.motion.push((t) => {
    clock.value = t;
  });
  function rock(x: number, z: number, s: number) {
    const y = ground(x, z),
      h = s * (0.48 + r() * 0.57);
    if (s > 0.46) b.block(x, z, s * 0.76, h);
    const g = new T.IcosahedronGeometry(1, s > 1 ? 1 : 0);
    const pos = g.getAttribute("position");
    for (let j = 0; j < pos.count; j++) {
      const a = pos.getX(j),
        c = pos.getY(j),
        d = pos.getZ(j);
      const k = 1 + 0.104 * Math.sin(a * 5 + z) * Math.cos(c * 4 + d * 4);
      pos.setXYZ(j, (a * k + 0.19 * c) * s, (Math.min(0.66, c * k) - 0.065) * h, d * k * s * 0.88);
    }
    g.computeVertexNormals();
    b.put(
      g,
      [x, y, z],
      r() > 0.5 ? "#798fa2" : "#aba5ac",
      undefined,
      [Math.max(0.4, s * 1.5), Math.max(0.35, s * 0.8)],
      [r() * 0.28, r() * tau, r() * 0.38],
    );
  }
  for(const [x,z,h] of [[1.57,-14.7,5.1],[2.1,-20.1,6.9],[4,-24.25,5.64],[7,-26,6.42],[13.77,-26.76,6.1],[18.5,-23.77,5.2],[21.85,-17.85,5.6],[22.98,-13,5.3],[15.47,-6.1,4.88],[.21,-7.26,4.88],[-7,-1,4.59],[-7.71,-6.56,5.8],[-15,-16.7,4.9],[-28,-29.81,4.42],[-11,-11,4.15]])pine(b,x,z,h,r()*tau,true);
  pine(b, -17.8, -10.6, 4.53, -0.34);
  pine(b, -25.1, -32.9, 4.4, 0.14);
  pine(b, 27, -6.7, 5.8, 2.3);
  for (let i = 0; i < 71; i++) {
    const x = r() * 85 - 45,
      z = -r() * 53;
    if (
      (x < -22 && z > -36 && x > -35) ||
      (x > -8 && x < 32 && z > -46) ||
      ground(x, z) < 1.2 ||
      margin(x, z) < 2 ||
      (z > -23 && x < 19 && x > -22) ||
      Math.hypot(x + 31, z + 37) < 7
    )
      continue;
    pine(b, x, z, 3.3 + r() * 4.4, r() * tau);
  }
  // Each palm frond follows a bent rib with separate tapered leaflets.
  function palm(x: number, z: number, h: number, lean: number) {
    const y = ground(x, z) - 0.31;
    b.block(x, z, 0.27, h * 0.7);
    for (let i = 0; i < 14; i++) {
      const pt = (j: number): V => [x + lean * (j / 14) ** 1.29, y + (h * j) / 28, z];
      b.rod(pt(i), pt(i + 1), 0.276 - i * 0.004, i % 3 ? "#ae693b" : "#8d4731", 0.21 - i * 0.004);
    }
    const verts: number[] = [];
    for (let j = 0; j < 14; j++) {
      const a = j * 2.4,
        l = h * (0.27 + 0.18 * r()),
        lift = (j % 4) * 0.24;
      const p = (u: number, v = 0): V => [
        x + lean + Math.cos(a) * u * l - Math.sin(a) * v,
        y + h + l * (u * (1 + lift) - 1.42 * u * u) - Math.abs(v) * 0.64,
        z + Math.sin(a) * u * l + Math.cos(a) * v,
      ];

      for (let k = 0; k < 9; k++) {
        const u = k / 10;
        verts.push(
          ...p(u, -0.028),
          ...p(u, 0.028),
          ...p(u + 0.117, 0.028),
          ...p(u, -0.028),
          ...p(u + 0.117, 0.028),
          ...p(u + 0.117, -0.028),
        );
        for (const s of [-1, 1]) {
          const w = (0.21 + 0.48 * Math.sin(u * 3.13)) * (0.83 + r() * 0.24);
          verts.push(...p(u), ...p(u + 0.117), ...p(u + 0.13, w * s));
        }
      }
    }
    const leaves = new T.BufferGeometry();
    leaves.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
    leaves.computeVertexNormals();
    const mat = new T.MeshToonMaterial({ color: "#49b660", side: T.DoubleSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.t = clock;
      shader.uniforms.crown = { value: new T.Vector3(x + lean, y + h, z) };
      shader.vertexShader =
        "uniform float t;uniform vec3 crown;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nfloat sway=length(position-crown);transformed.y+=sin(t*1.84+position.x*.75+position.z*.54)*.034*sway;transformed.x+=.04*sway*sin(t*1.61+sway);",
        );
    };
    const mesh = new T.Mesh(leaves, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    b.root.add(mesh);
  }
  palm(17.8,-2.51,5.6,2.27);palm(-5.49,2.89,4.61,-1.2);palm(6.88,3.55,4.23,1.84);
  palm(22.8, -2.92, 5.27, 1.36);
  palm(-23, -39, 5.75, -1.44);
  palm(25, -12, 7, 0.9);
  for (const [x, z, s] of [
    [-8, 4.26, 2.2],
    [-6.5, 4.97, 1.4],
    [-5, 5.68, 0.96],
    [5.7, 5.69, 1.45],
    [7.4, 5.18, 1.82],
    [4.48, 5.47, 0.85],
    [8.6, 6.6, 0.7],
    [10, 5.8, 1.22],
    [-12, 0.13, 2.11],
  ])
    rock(x, z, s);
  for (let i = 0; i < 740; i++) {
    const x = r() * 91 - 48,
      z = 10 - r() * 61,
      y = ground(x, z);
    if (
      (x > -2 && x < 24 && z > -40) ||
      y < -0.51 ||
      margin(x, z) < 1.4 ||
      (Math.abs(x) < 3 && z > 3) ||
      (y < 0.6 && z > 0 && Math.abs(x) < 10)
    )
      continue;
    if (y < 0.84 || y > 5) rock(x, z, 0.24 + r() ** 2 * (y > 5 ? 2.91 : 1.24));
  }
  meadow(b, clock);
  for (let i = 0; i < 7; i++) {
    const bird = new T.Group(),
      wings = [];
    for (const s of [-1, 1]) {
      const wing = new T.Group(),
        feathers = new Build(wing, b.maps);
      feathers.ball([s * 0.25, 0.05, 0], [0.31, 0.049, 0.115], "#fff9e7");
      feathers.rod([s * 0.43, 0.054, 0], [s * 0.83, -0.16, -0.05], 0.071, "#efe9df", 0.006);
      feathers.finish();
      bird.add(wing);
      wings.push(wing);
    }
    b.root.add(bird);
    const [left, right] = wings;
    b.motion.push((t) => {
      const a = 0.113 * t + i * 0.162;
      bird.position.set(
        -26 + 18 * Math.sin(a),
        9 + i * 0.69 + Math.cos(t * 0.63 + i) * 0.52,
        -9 + 16 * Math.cos(a) + i * 1.12,
      );
      bird.rotation.y = a + 1.57;
      left.rotation.z = 0.16 + 0.49 * Math.sin(t * 5 + i * 1.4) * Math.max(0, Math.sin(a * 9));
      right.rotation.z = -left.rotation.z;
    });
  }
}
