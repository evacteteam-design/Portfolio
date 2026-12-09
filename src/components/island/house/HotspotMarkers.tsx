"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { hotspotsFor } from "@/lib/island/house/house-layout";

function starShape(outer: number, inner: number, points = 5) {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = Math.PI / 2 + i * Math.PI / points;
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * A small twinkling star above every interactive object. It bobs gently, always faces the camera, and
 * grows and brightens for the one the traveller is standing next to. Everything is driven from refs,
 * so nothing in React re-renders per frame.
 */
export function HotspotMarkers({ nearest, reducedMotion, indoors }: { nearest: RefObject<string | null>; reducedMotion: boolean; indoors: boolean }) {
  const hotspots = hotspotsFor(indoors);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const faces = useRef<(THREE.Group | null)[]>([]);
  const clock = useRef(0);
  const camera = useThree((state) => state.camera);
  const { star, glow } = useMemo(() => ({
    star: new THREE.ShapeGeometry(starShape(0.13, 0.06)),
    glow: new THREE.ShapeGeometry(starShape(0.17, 0.085)),
  }), []);
  useEffect(() => () => { star.dispose(); glow.dispose(); }, [star, glow]);

  useFrame((_, delta) => {
    if (document.hidden) return;
    if (!reducedMotion) clock.current += Math.min(delta, 0.05);
    hotspots.forEach((hotspot, index) => {
      const group = groups.current[index];
      const face = faces.current[index];
      if (!group || !face) return;
      const active = nearest.current === hotspot.id;
      const bob = reducedMotion ? 0 : Math.sin(clock.current * 2.4 + index * 1.3) * 0.08;
      group.position.set(hotspot.position[0], hotspot.position[1] + bob + (active ? 0.08 : 0), hotspot.position[2]);
      // A marker the camera is close to would fill the screen, so it shrinks away instead.
      const near = THREE.MathUtils.smoothstep(group.position.distanceTo(camera.position), 1.6, 3.4);
      const target = (active ? 1.55 : 1) * near;
      group.scale.setScalar(reducedMotion ? target : THREE.MathUtils.damp(group.scale.x, target, 8, Math.min(delta, 0.05)));
      group.visible = group.scale.x > 0.02;
      face.quaternion.copy(camera.quaternion);
      if (!reducedMotion && active) face.rotateZ(Math.sin(clock.current * 1.2) * 0.08);
    });
  });

  return <>{hotspots.map((hotspot, index) => <group key={hotspot.id} ref={(node) => { groups.current[index] = node; }} position={hotspot.position}>
    <group ref={(node) => { faces.current[index] = node; }}>
      <mesh geometry={glow} position={[0, 0, -0.01]}>
        <meshBasicMaterial color="#493526" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh geometry={star}>
        <meshBasicMaterial color="#ffe27a" toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  </group>)}</>;
}
