"use client";

import { Suspense, useMemo } from "react";
import { useLoader } from "@react-three/fiber";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MODEL } from "@/lib/island/assets";
import { SEABED_LEVEL, levelled } from "@/lib/island/world/island-layout";

function PaintedGround() {
  const { scene } = useLoader(GLTFLoader, MODEL.world.island);
  const { geometry, map } = useMemo(() => {
    const mesh = scene.getObjectByProperty("isMesh", true);
    if (!(mesh instanceof THREE.Mesh) || !(mesh.material instanceof THREE.MeshStandardMaterial) || !mesh.material.map) {
      throw new Error("The island model must contain a mesh with its painted ground texture.");
    }
    const geometry = mesh.geometry.clone();
    const positions = geometry.getAttribute("position");
    for (let i = 0; i < positions.count; i++) {
      positions.setY(i, levelled(positions.getY(i), positions.getX(i), positions.getZ(i)));
    }
    geometry.computeVertexNormals();
    return { geometry, map: mesh.material.map };
  }, [scene]);
  return <mesh><primitive attach="geometry" object={geometry} /><meshLambertMaterial map={map} /></mesh>;
}

export function IslandGround() {
  return <>
    <mesh position={[0, SEABED_LEVEL - 0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[220, 48]} />
      {/* Match the baked sandy skirt's edge texel and its lighting on both sides of the mesh seam. */}
      <meshLambertMaterial color="#e8c083" />
    </mesh>
    <Suspense fallback={null}><PaintedGround /></Suspense>
  </>;
}
