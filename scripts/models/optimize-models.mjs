// Builds the lightweight runtime models in public/island/models from the full-size Tripo exports in
// assets-src/island/models (not committed, not served). Both folders use the same groups.
// Usage: node scripts/models/optimize-models.mjs [name ...]   (no names = every model below)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { NodeIO } from "@gltf-transform/core";
import { prune, simplify, weld } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const sources = join("assets-src", "island", "models");
const output = join("public", "island", "models");

// "group/name": [triangle ratio, texture size, allowed simplification error]
const targets = {
  "flora/grass": [0.018, 512, 0.5],
  "flora/flowers": [0.018, 512, 0.4],
  "flora/fern": [0.068, 512, 0.15],
  "flora/bush": [0.05, 512, 0.05],
  "flora/palm": [0.45, 1024, 0.02],
  "flora/fruit": [0.25, 1024, 0.02],
  "flora/rock": [0.1, 512, 0.08],
  "flora/shell": [0.1, 512, 0.08],
  "creatures/crab": [0.2, 512, 0.03],
  "creatures/fish": [0.2, 512, 0.03],
  "creatures/turtle": [0.2, 512, 0.03],
};

const run = (...args) => execFileSync("npx", ["--no-install", "gltf-transform", ...args.map((arg) => `"${arg}"`)], { stdio: "pipe", shell: true });

const wanted = process.argv.slice(2);
const closeFoliage = { "flora/flowers": 0.22, "flora/grass": 0.12, "flora/fern": 0.19, "flora/bush": 0.20 };
for (const [id, [ratio, size, error]] of Object.entries(targets)) {
  if (wanted.length && !wanted.some((name) => id.endsWith(`/${name}`) || id === name)) continue;
  const input = join(sources, `${id}.glb`);
  if (!existsSync(input)) {
    console.warn(`skipped ${id}: ${input} is missing`);
    continue;
  }
  const target = join(output, `${id}.glb`);
  mkdirSync(join(output, id.split("/")[0]), { recursive: true });
  const tmp = (step) => `${target}.${step}.glb`;
  if (id in closeFoliage) {
    const io = new NodeIO();
    const doc = await io.read(input);
    await MeshoptSimplifier.ready;
    await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: closeFoliage[id], error: 0.12 }), prune());
    for (const texture of doc.getRoot().listTextures()) {
      const image = await sharp(texture.getImage()).resize({ width: 1024, withoutEnlargement: true }).jpeg({ quality: 90 }).toBuffer();
      texture.setImage(image).setMimeType("image/jpeg");
    }
    await io.write(join(output, `${id}-near.glb`), doc);
  }
  const tinyFoliage = ["flora/grass", "flora/flowers", "flora/fern"].includes(id);
  if (tinyFoliage) {
    // At tuft size, painted vertex colours preserve the variation without thousands of locked UV seams.
    const io = new NodeIO();
    const doc = await io.read(input);
    const palette = new Map();
    for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
      const mat = prim.getMaterial(), uv = prim.getAttribute("TEXCOORD_0");
      const { data, info } = await sharp(mat.getBaseColorTexture().getImage()).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let i = 0; i < uv.getCount(); i++) {
        const color = [];
        const [u, v] = uv.getElement(i, []);
        const px = Math.max(0, Math.min(info.width - 1, Math.round(u * (info.width - 1))));
        const py = Math.max(0, Math.min(info.height - 1, Math.round(v * (info.height - 1))));
        for (let c = 0; c < 3; c++) {
          const s = data[(py * info.width + px) * info.channels + c] / 255;
          color.push(Math.round(255 * (s < 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4)));
        }
        palette.set(prim.getAttribute("POSITION").getElement(i, []).join(","), { color, normal: prim.getAttribute("NORMAL").getElement(i, []) });
      }
      prim.setAttribute("TEXCOORD_0", null).setAttribute("NORMAL", null);
      mat.setBaseColorTexture(null);
    }
    await MeshoptSimplifier.ready;
    await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio, error }));
    for (const mesh of doc.getRoot().listMeshes()) for (const prim of mesh.listPrimitives()) {
      const positions = prim.getAttribute("POSITION"), colors = new Uint8Array(positions.getCount() * 3);
      const normals = new Float32Array(positions.getCount() * 3);
      for (let i = 0; i < positions.getCount(); i++) {
        const { color, normal } = palette.get(positions.getElement(i, []).join(","));
        colors.set(color, i * 3);
        normals.set(normal, i * 3);
      }
      prim.setAttribute("NORMAL", doc.createAccessor().setBuffer(positions.getBuffer()).setType("VEC3").setArray(normals));
      prim.setAttribute("COLOR_0", doc.createAccessor().setBuffer(positions.getBuffer()).setType("VEC3").setArray(colors).setNormalized(true));
    }
    await doc.transform(prune());
    await io.write(target, doc);
    continue;
  }
  run("weld", input, tmp("a"));
  run("simplify", tmp("a"), tmp("b"), "--ratio", String(ratio), "--error", String(error));
  run("resize", tmp("b"), tmp("c"), "--width", String(size), "--height", String(size));
  run("webp", tmp("c"), target, "--slots", "*", "--quality", "85");
  for (const step of ["a", "b", "c"]) rmSync(tmp(step), { force: true });
  console.log(`optimized ${id}`);
}
