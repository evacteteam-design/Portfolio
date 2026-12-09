import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

interface BoatGltf {
  meshes: { primitives: {
    attributes: { POSITION: number; TEXCOORD_0?: number };
    indices?: number;
    material: number;
    mode?: number;
  }[] }[];
  accessors: { count: number }[];
  materials: { pbrMetallicRoughness?: { baseColorTexture?: { index: number } } }[];
  textures: { source: number }[];
  images: { bufferView?: number; mimeType?: string }[];
  bufferViews: { byteOffset?: number; byteLength: number }[];
}

const file = readFileSync(join(process.cwd(), "public", "island", "models", "vehicles", "boat.glb"));
assert.equal(file.readUInt32LE(0), 0x46546c67);
assert.equal(file.readUInt32LE(4), 2);
assert.equal(file.readUInt32LE(8), file.length);
const jsonLength = file.readUInt32LE(12);
assert.equal(file.readUInt32LE(16), 0x4e4f534a);
const gltf = JSON.parse(file.subarray(20, 20 + jsonLength).toString("utf8")) as BoatGltf;
const binHeader = 20 + jsonLength;
assert.equal(file.readUInt32LE(binHeader + 4), 0x004e4942);
const bin = file.subarray(binHeader + 8, binHeader + 8 + file.readUInt32LE(binHeader));

test("the boat stays within the hero-item triangle budget", () => {
  let triangles = 0;
  for (const mesh of gltf.meshes) {
    for (const primitive of mesh.primitives) {
      assert.equal(primitive.mode ?? 4, 4);
      const count = gltf.accessors[primitive.indices ?? primitive.attributes.POSITION].count;
      assert.equal(count % 3, 0);
      triangles += count / 3;
    }
  }
  assert.ok(triangles > 0 && triangles <= 8000, `Boat has ${triangles} triangles`);
});

test("the boat includes a usable embedded base-color texture", () => {
  for (const mesh of gltf.meshes) {
    for (const primitive of mesh.primitives) {
      assert.notEqual(primitive.attributes.TEXCOORD_0, undefined);
      const textureIndex = gltf.materials[primitive.material].pbrMetallicRoughness?.baseColorTexture?.index;
      assert.notEqual(textureIndex, undefined);
      const image = gltf.images[gltf.textures[textureIndex!].source];
      assert.notEqual(image.bufferView, undefined);
      const view = gltf.bufferViews[image.bufferView!];
      const offset = view.byteOffset ?? 0;
      assert.ok(view.byteLength > 0 && offset + view.byteLength <= bin.length);
      const bytes = bin.subarray(offset, offset + view.byteLength);
      if (image.mimeType === "image/jpeg") {
        assert.deepEqual([...bytes.subarray(0, 3)], [0xff, 0xd8, 0xff]);
      } else {
        assert.equal(image.mimeType, "image/png");
        assert.deepEqual([...bytes.subarray(0, 8)], [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      }
    }
  }
});
