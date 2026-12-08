"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { EARTH_RADIUS } from "@/lib/pip/constants";
import { mergeParts, outlineOf, transform } from "@/lib/pip/geometry";
import { outlineMaterial, toonMaterial } from "@/lib/pip/toon";
import { getWorld } from "@/lib/pip/world";

function roundTree() {
  return mergeParts([
    { geometry: new THREE.CylinderGeometry(0.14, 0.2, 1.1, 8), color: "#8a5e3b", matrix: transform(0, 0.55, 0) },
    { geometry: new THREE.SphereGeometry(0.95, 16, 12), color: "#4fb25a", matrix: transform(0, 1.65, 0) },
    { geometry: new THREE.SphereGeometry(0.62, 14, 10), color: "#7ccf62", matrix: transform(0.52, 1.35, 0.25) },
    { geometry: new THREE.SphereGeometry(0.5, 12, 8), color: "#69c25c", matrix: transform(-0.45, 1.3, -0.3) },
  ]);
}

function pineTree() {
  return mergeParts([
    { geometry: new THREE.CylinderGeometry(0.12, 0.17, 0.9, 8), color: "#7d553a", matrix: transform(0, 0.45, 0) },
    { geometry: new THREE.ConeGeometry(0.95, 1.2, 12), color: "#2f9a6a", matrix: transform(0, 1.35, 0) },
    { geometry: new THREE.ConeGeometry(0.72, 1.05, 12), color: "#38ac74", matrix: transform(0, 2.0, 0) },
    { geometry: new THREE.ConeGeometry(0.48, 0.9, 12), color: "#45bd80", matrix: transform(0, 2.62, 0) },
  ]);
}

const UP = new THREE.Vector3(0, 1, 0);
const MATRIX = new THREE.Matrix4();
const POSITION = new THREE.Vector3();
const QUAT = new THREE.Quaternion();
const YAW = new THREE.Quaternion();
const SCALE = new THREE.Vector3();
const COLOR = new THREE.Color();

export function Trees({ count }: { count: number }) {
  const world = getWorld();
  const { round, pine, hullRound, hullPine, material } = useMemo(() => {
    const round = roundTree();
    const pine = pineTree();
    return {
      round,
      pine,
      hullRound: outlineOf(round),
      hullPine: outlineOf(pine),
      material: toonMaterial({ base: "#ffffff", shade: "#c2b2ee", light: "#ffffff", rim: "#d8ffe0", rimAmount: 0.35, vertexColors: true }),
    };
  }, []);

  const groups = useMemo(() => {
    const spots = world.trees.slice(0, count);
    return [spots.filter((spot) => spot.kind === 0), spots.filter((spot) => spot.kind === 1)];
  }, [world, count]);

  useEffect(
    () => () => {
      round.dispose();
      pine.dispose();
      hullRound.dispose();
      hullPine.dispose();
      material.dispose();
    },
    [round, pine, hullRound, hullPine, material],
  );

  const instanced = (kind: 0 | 1, geometry: THREE.BufferGeometry, outline: boolean) => {
    const spots = groups[kind];
    return (
      <instancedMesh
        key={`${kind}-${outline ? "o" : "m"}-${spots.length}`}
        args={[geometry, outline ? outlineMaterial(1.6, "#1f4a52") : material, spots.length]}
        frustumCulled={false}
        ref={(mesh) => {
          if (!mesh) return;
          spots.forEach((spot, i) => {
            QUAT.setFromUnitVectors(UP, spot.dir);
            YAW.setFromAxisAngle(UP, spot.yaw);
            QUAT.multiply(YAW);
            POSITION.copy(spot.dir).multiplyScalar(EARTH_RADIUS - 0.15);
            const s = spot.scale * (kind === 1 ? 1.15 : 1);
            SCALE.set(s, s * (0.9 + spot.tint * 0.35), s);
            MATRIX.compose(POSITION, QUAT, SCALE);
            mesh.setMatrixAt(i, MATRIX);
            const shift = 0.86 + spot.tint * 0.3;
            mesh.setColorAt(i, COLOR.setRGB(shift, 0.96 + spot.tint * 0.08, shift * (0.9 + spot.tint * 0.16)));
          });
          mesh.instanceMatrix.needsUpdate = true;
          if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        }}
      />
    );
  };

  return (
    <>
      {instanced(0, round, false)}
      {instanced(0, hullRound, true)}
      {instanced(1, pine, false)}
      {instanced(1, hullPine, true)}
    </>
  );
}
