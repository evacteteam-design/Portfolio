import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export interface Part {
  geometry: THREE.BufferGeometry;
  color: THREE.ColorRepresentation;
  /** 1 marks window or lamp surfaces that glow at night. */
  emit?: number;
  matrix?: THREE.Matrix4;
}

/** Merges colored parts into one non-indexed geometry with `color` and `aEmit` attributes. */
export function mergeParts(parts: Part[]) {
  const prepared = parts.map((part) => {
    const geometry = part.geometry.clone();
    if (part.matrix) geometry.applyMatrix4(part.matrix);
    geometry.deleteAttribute("uv");
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const count = flat.attributes.position.count;
    const color = new THREE.Color(part.color);
    const colors = new Float32Array(count * 3);
    const emits = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
      emits[i] = part.emit ?? 0;
    }
    flat.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    flat.setAttribute("aEmit", new THREE.BufferAttribute(emits, 1));
    return flat;
  });
  const merged = mergeGeometries(prepared, false);
  prepared.forEach((geometry) => geometry.dispose());
  if (!merged) throw new Error("Could not merge building parts");
  return merged;
}

/** A copy whose normals are averaged across coincident vertices, so the ink outline has no gaps at hard edges. */
export function outlineOf(source: THREE.BufferGeometry) {
  const geometry = source.index ? source.toNonIndexed() : source.clone();
  const position = geometry.attributes.position;
  const normal = geometry.attributes.normal;
  const sums = new Map<string, THREE.Vector3>();
  const keys: string[] = [];
  const key = (i: number) =>
    `${Math.round(position.getX(i) * 400)}|${Math.round(position.getY(i) * 400)}|${Math.round(position.getZ(i) * 400)}`;
  for (let i = 0; i < position.count; i++) {
    const k = key(i);
    keys.push(k);
    const sum = sums.get(k) ?? new THREE.Vector3();
    sum.x += normal.getX(i);
    sum.y += normal.getY(i);
    sum.z += normal.getZ(i);
    sums.set(k, sum);
  }
  const normals = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i++) {
    const sum = sums.get(keys[i])!.clone().normalize();
    normals[i * 3] = sum.x;
    normals[i * 3 + 1] = sum.y;
    normals[i * 3 + 2] = sum.z;
  }
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  for (const name of Object.keys(geometry.attributes)) {
    if (name !== "position" && name !== "normal") geometry.deleteAttribute(name);
  }
  return geometry;
}

export const translate = (x: number, y: number, z: number) => new THREE.Matrix4().makeTranslation(x, y, z);

export function transform(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  return new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );
}
