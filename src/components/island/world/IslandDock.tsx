"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { DOCK, deckHeight } from "@/lib/island/world/island-layout";

const PLANK = 0.62;
const POSTS_PER_SIDE = 5;
const POST_BOTTOM = -1.9;

// The deck rises out of the sand and levels off over the water. Planks, side beams and posts are
// each one instanced mesh, so the whole pier costs three draw calls.
export function IslandDock() {
  const parts = useMemo(() => {
    const length = DOCK.maxZ - DOCK.minZ;
    const count = Math.ceil(length / PLANK);
    const width = DOCK.maxX - DOCK.minX;
    const planks = new THREE.InstancedMesh(new THREE.BoxGeometry(width, 0.16, PLANK - 0.04), new THREE.MeshStandardMaterial({ roughness: 0.9 }), count);
    const beams = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.16, PLANK + 0.02), new THREE.MeshStandardMaterial({ color: "#a87858", roughness: 1 }), count * 2);
    const posts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.17, 1, 10), new THREE.MeshStandardMaterial({ color: "#9a6f4f", roughness: 1 }), POSTS_PER_SIDE * 2);
    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion();
    const euler = new THREE.Euler();
    const light = new THREE.Color("#d8a97c");
    const dark = new THREE.Color("#c9966b");
    for (let i = 0; i < count; i++) {
      const z = DOCK.minZ + (i + 0.5) * PLANK;
      const y = deckHeight(z) - 0.1;
      const pitch = Math.atan2(deckHeight(z + PLANK / 2) - deckHeight(z - PLANK / 2), PLANK);
      quaternion.setFromEuler(euler.set(-pitch, 0, 0));
      planks.setMatrixAt(i, matrix.compose(new THREE.Vector3(0, y, z), quaternion, new THREE.Vector3(1, 1, 1)));
      planks.setColorAt(i, i % 2 ? dark : light);
      for (const [side, slot] of [[-1, 0], [1, 1]] as const) {
        beams.setMatrixAt(i * 2 + slot, matrix.compose(new THREE.Vector3(side * (width / 2 - 0.08), y - 0.16, z), quaternion, new THREE.Vector3(1, 1, 1)));
      }
    }
    for (let side = 0; side < 2; side++) {
      for (let i = 0; i < POSTS_PER_SIDE; i++) {
        const z = DOCK.minZ + 0.6 + i * ((length - 1.2) / (POSTS_PER_SIDE - 1));
        const top = deckHeight(z) + 0.45;
        const x = (side ? 1 : -1) * (width / 2 - 0.08);
        posts.setMatrixAt(side * POSTS_PER_SIDE + i, matrix.compose(new THREE.Vector3(x, (top + POST_BOTTOM) / 2, z), new THREE.Quaternion(), new THREE.Vector3(1, top - POST_BOTTOM, 1)));
      }
    }
    for (const mesh of [planks, beams, posts]) mesh.instanceMatrix.needsUpdate = true;
    planks.receiveShadow = posts.castShadow = true;
    if (planks.instanceColor) planks.instanceColor.needsUpdate = true;
    return [planks, beams, posts];
  }, []);

  useEffect(() => () => parts.forEach((mesh) => {
    mesh.geometry.dispose();
    (mesh.material as THREE.Material).dispose();
    mesh.dispose();
  }), [parts]);

  return <>{parts.map((mesh, index) => <primitive key={index} object={mesh} dispose={null} />)}</>;
}
