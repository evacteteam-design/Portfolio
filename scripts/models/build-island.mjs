// node scripts/models/build-island.mjs
// Project the Tripo island's upper surface and paint onto a continuous, walkable mesh.
import { mkdirSync, writeFileSync } from "node:fs";
import { Document, NodeIO } from "@gltf-transform/core";
import sharp from "sharp";

const io = new NodeIO();
const source = await io.read("assets-src/island/models/world/island-ground.glb");
const primitive = source.getRoot().listMeshes()[0].listPrimitives()[0];
const pos = primitive.getAttribute("POSITION"), uv = primitive.getAttribute("TEXCOORD_0");
const indices = primitive.getIndices();
const { data: paint, info } = await sharp(primitive.getMaterial().getBaseColorTexture().getImage())
  .removeAlpha().raw().toBuffer({ resolveWithObject: true });
const midX = (pos.getMin([])[0] + pos.getMax([])[0]) / 2;
const size = 112, cell = 0.75, minX = -42, minZ = -38, floor = -1.7, ceiling = 1.1;
const width = (size - 1) * cell;
const vertices = Array.from({ length: pos.getCount() }, (_, i) => {
  const [x, y, z] = pos.getElement(i, []);
  const [u, v] = uv.getElement(i, []);
  const h = y < 0.03 ? -0.22 + (y - 0.03) * 8
    : y < 0.17 ? -0.22 + (y - 0.03) / 0.14 * 0.3 : 0.08 + (y - 0.17) * 4;
  return { x: (x - midX) * 66, z: z * 56 - 3, h, u, v };
});

// Keep only the uppermost face at each sample: compressed overhangs must not fold over the beach.
function raster(n, write) {
  const depth = new Float32Array(n * n).fill(-Infinity);
  const scale = (n - 1) / width;
  for (let t = 0; t < indices.getCount(); t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => vertices[indices.getScalar(t + k)]);
    const det = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(det) < 1e-10) continue;
    for (let j = Math.ceil((Math.min(a.z, b.z, c.z) - minZ) * scale); j <= (Math.max(a.z, b.z, c.z) - minZ) * scale; j++) {
      for (let i = Math.ceil((Math.min(a.x, b.x, c.x) - minX) * scale); i <= (Math.max(a.x, b.x, c.x) - minX) * scale; i++) {
        const x = minX + i / scale - c.x, z = minZ + j / scale - c.z;
        const l = ((b.z - c.z) * x + (c.x - b.x) * z) / det;
        const m = ((c.z - a.z) * x + (a.x - c.x) * z) / det, r = 1 - l - m;
        if (Math.min(l, m, r) < 0) continue;
        const k = j * n + i, y = l * a.h + m * b.h + r * c.h;
        if (y <= depth[k]) continue;
        depth[k] = y;
        write?.(k, l * a.u + m * b.u + r * c.u, l * a.v + m * b.v + r * c.v);
      }
    }
  }
  return depth;
}

const heights = raster(size);
// Extend the sandy skirt into the water rather than overlaying a second mesh.
for (let pass = 0; pass < 12; pass++) {
  const prev = heights.slice();
  for (let k = size; k < heights.length - size; k++) {
    if (Number.isFinite(prev[k])) continue;
    const edge = Math.max(prev[k - 1], prev[k + 1], prev[k - size], prev[k + size]);
    if (Number.isFinite(edge)) heights[k] = Math.max(floor, Math.min(-0.22, edge) - 0.18);
  }
}
const heightAt = k => Math.max(floor, heights[k] ?? floor);
const bytes = Buffer.from(heights.map((_, k) => {
  const h = (4 * heightAt(k) + heightAt(k - 1) + heightAt(k + 1) + heightAt(k - size) + heightAt(k + size)) / 8;
  return Math.round((h - floor) / (ceiling - floor) * 255);
}));
const texSize = 2048;
const rgb = Buffer.alloc(texSize * texSize * 3, Buffer.from([232, 192, 132]));
raster(texSize, (k, u, v) => {
  const col = Math.min(info.width - 1, Math.max(0, Math.round(u * (info.width - 1))));
  const row = Math.min(info.height - 1, Math.max(0, Math.round(v * (info.height - 1))));
  const src = (row * info.width + col) * info.channels;
  rgb[k * 3] = paint[src]; rgb[k * 3 + 1] = paint[src + 1]; rgb[k * 3 + 2] = paint[src + 2];
});
// The island-wide paint carries the broad washes. Small strokes give the turf a readable
// scale beside the traveller without adding geometry or changing the collision surface.
let seed = 5041;
const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
const turf = (i) => rgb[i + 1] > rgb[i] * 1.03 && rgb[i + 1] > rgb[i + 2] * 1.35;
for (let clump = 0; clump < 84000; clump++) {
  const x = 8 + random() * (texSize - 16), y = 8 + random() * (texSize - 16);
  if (!turf((Math.floor(y) * texSize + Math.floor(x)) * 3)) continue;
  const lean = random() * 2 - 1;
  const tint = random() < 0.62 ? -0.060 : 0.048;
  for (let blade = -1; blade <= 1; blade++) {
    const length = 2.4 + random() * 3;
    for (let step = 0; step < length; step += 0.5) {
      const t = step / length;
      const px = x + blade * (0.55 + 1.8 * t) + lean * t * t * 2, py = y - step;
      const ix = Math.floor(px), iy = Math.floor(py);
      for (let dy = 0; dy <= 1; dy++) for (let dx = 0; dx <= 1; dx++) {
        const i = ((iy + dy) * texSize + ix + dx) * 3;
        if (!turf(i)) continue;
        const weight = (1 - Math.abs(px - ix - dx)) * (1 - Math.abs(py - iy - dy)) * (1 - t * 0.75);
        for (let c = 0; c < 3; c++) rgb[i + c] = Math.min(255, Math.round(rgb[i + c] * (1 + tint * weight)));
      }
    }
  }
}
const image = await sharp(rgb, { raw: { width: texSize, height: texSize, channels: 3 } }).jpeg({ quality: 90 }).toBuffer();
const doc = new Document(), buffer = doc.createBuffer();
const positions = [], uvs = [], faces = [];
for (let z = 0; z < size; z++) for (let x = 0; x < size; x++) {
  const k = z * size + x;
  positions.push(minX + x * cell, floor + bytes[k] / 255 * (ceiling - floor), minZ + z * cell);
  uvs.push(x / (size - 1), z / (size - 1));
  if (z + 1 < size && x + 1 < size && Math.max(bytes[k], bytes[k + 1], bytes[k + size], bytes[k + size + 1]) > 0) {
    faces.push(k, k + size, k + 1, k + 1, k + size, k + size + 1);
  }
}
const acc = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
const texture = doc.createTexture().setImage(image).setMimeType("image/jpeg");
const mesh = doc.createMesh().addPrimitive(doc.createPrimitive()
  .setIndices(acc("SCALAR", new Uint16Array(faces)))
  .setAttribute("POSITION", acc("VEC3", new Float32Array(positions)))
  .setAttribute("TEXCOORD_0", acc("VEC2", new Float32Array(uvs)))
  .setMaterial(doc.createMaterial().setMetallicFactor(0).setBaseColorTexture(texture)));
doc.createScene().addChild(doc.createNode().setMesh(mesh));
mkdirSync("public/island/models/world", { recursive: true });
await io.write("public/island/models/world/island.glb", doc);
writeFileSync("src/lib/island/world/island-heightmap.ts", `// Generated by scripts/models/build-island.mjs. Do not edit.
export const ISLAND_HEIGHTMAP = ${JSON.stringify({ size, cell, minX, minZ, floor, ceiling, data: bytes.toString("base64") }, null, 2)};
`);
console.log(`Baked painted terrain: ${faces.length / 3} triangles.`);
