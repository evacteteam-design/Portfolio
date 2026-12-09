// Prints each preview model's normalised size and the height of its biggest upward-facing surface (its "top").
import { NodeIO } from "@gltf-transform/core";
import { getBounds } from "@gltf-transform/functions";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const name of process.argv.slice(2)) {
  const doc = await io.read(`public/island/models/house/furniture/${name}.glb`);
  const { min, max } = getBounds(doc.getRoot().listScenes()[0]);
  const size = max.map((v, i) => v - min[i]);
  const bins = new Array(50).fill(0);
  for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
    const pos = prim.getAttribute("POSITION");
    const idx = prim.getIndices();
    const count = idx ? idx.getCount() : pos.getCount();
    const get = (i) => pos.getElement(idx ? idx.getScalar(i) : i, []);
    for (let i = 0; i + 2 < count; i += 3) {
      const a = get(i), b = get(i + 1), c = get(i + 2);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const len = Math.hypot(...n);
      if (len === 0 || Math.abs(n[1]) / len < 0.85) continue;
      const y = ((a[1] + b[1] + c[1]) / 3 - min[1]) / size[1];
      bins[Math.min(49, Math.floor(y * 50))] += len / 2;
    }
  }
  const top = bins.map((area, i) => [i / 50, area]).sort((p, q) => q[1] - p[1]).slice(0, 3).map(([y, area]) => `${(y + 0.01).toFixed(2)}(${area.toFixed(3)})`);
  console.log(name.padEnd(10), `x ${size[0].toFixed(3)} y ${size[1].toFixed(3)} z ${size[2].toFixed(3)} | flat tops at`, top.join(" "));
}
