import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

function section(left: number, right: number, bottomLeft: number, bottomRight: number, topLeft: number, topRight: number, back: number, front: number) {
  const shape = new THREE.Shape();
  shape.moveTo(left, bottomLeft);
  shape.lineTo(right, bottomRight);
  shape.lineTo(right, topRight);
  shape.lineTo(left, topLeft);
  shape.closePath();
  const mesh = new THREE.ExtrudeGeometry(shape, { depth: front - back, bevelEnabled: false });
  return mesh.translate(0, 0, back);
}

export function cabinRoof() {
  const caps: THREE.BufferGeometry[] = [], walls: THREE.BufferGeometry[] = [], soffits: THREE.BufferGeometry[] = [];
  // The lower eastern roof projects over the deck; the taller western volume shelters the doorway.
  for (const [left, right, low, high, overhang] of [[-8.98, 1.8, 4.26, 5.75, 6.35], [1.8, 8.98, 4.75, 4.18, 7.94]]) {
    const height = (x: number) => low + (high - low) * (x - left) / (right - left);
    walls.push(section(left, right, 3.98, 3.98, low, high, -5.46, 5.46));
    const x0 = left - 0.45, x1 = right + 0.45, y0 = height(x0), y1 = height(x1);
    soffits.push(section(x0, x1, y0, y1, y0 + 0.13, y1 + 0.13, -5.92, overhang));
    caps.push(section(x0 - 0.04, x1 + 0.04, y0 + 0.13, y1 + 0.13, y0 + 0.24, y1 + 0.24, -5.96, overhang + 0.04));
  }
  function batch(parts: THREE.BufferGeometry[]) {
    const mesh = mergeGeometries(parts);
    parts.forEach((g) => g.dispose());
    if (!mesh) throw new Error("Could not assemble cabin roof");
    return mesh;
  }
  return { roof: batch(caps), soffit: batch(soffits), upperWalls: batch(walls) };
}
