"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { paintSeatPart } from "@/lib/island/house/seating";
import { DECK_SEATING } from "@/lib/island/world/island-layout";

function deckSeating() {
  const { leftChair, rightChair, pit } = DECK_SEATING;
  const parts: THREE.BufferGeometry[] = [];
  function add(shape: THREE.BufferGeometry, color: string, x: number, y: number, z: number, isChair = false) {
    const g = paintSeatPart(shape, color).translate(x, y, z);
    if (isChair) {
      parts.push(g.clone().rotateY(-Math.PI / 2).translate(rightChair.x, -0.1, rightChair.z + 8));
      parts.push(g.rotateY(Math.PI / 2).translate(leftChair.x, -0.1, leftChair.z + 8));
    } else {
      parts.push(g.translate(pit.x, -0.1, pit.z + 8));
    }
  }
  const cedar = "#a87350";
  for (const x of [-0.46, 0.46]) {
    for (const z of [-.36, .36]) add(new RoundedBoxGeometry(.135, .66, .14, 1, .023), cedar, x, .33, z, true);
    add(new RoundedBoxGeometry(.095, .095, .72, 1, .016), "#845334", x, .166, 0, true);
    add(new RoundedBoxGeometry(.175, .105, 1, 1, .035), "#c28f67", x, .68, 0, true);
  }
  add(new RoundedBoxGeometry(1.02, 0.13, 0.94, 1, 0.04), cedar, 0, 0.34, 0, true);
  add(new RoundedBoxGeometry(0.86, 0.17, 0.83, 2, 0.07), "#a3d2c7", 0, 0.48, 0, true);
  add(new RoundedBoxGeometry(1, 0.76, 0.14, 2, 0.065).rotateX(-0.2), cedar, 0, 0.78, -0.44, true);
  add(new RoundedBoxGeometry(0.87, 0.64, 0.17, 2, 0.07).rotateX(-0.2), "#9dcfc4", 0, 0.80, -0.34, true);

  add(new THREE.CylinderGeometry(0.65, 0.65, 0.07, 32), "#d8cbb5", 0, 0.035, 0);
  add(new THREE.CylinderGeometry(0.37, 0.29, 0.19, 28), "#536567", 0, 0.16, 0);
  add(new THREE.CylinderGeometry(0.53, 0.35, 0.22, 32), "#405557", 0, 0.34, 0);
  add(new THREE.TorusGeometry(0.50, 0.036, 8, 32).rotateX(Math.PI / 2), "#839392", 0, 0.46, 0);
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7;
    add(new THREE.SphereGeometry(0.105, 10, 7).scale(1.2, 0.6, 1), "#75524b", 0.30 * Math.cos(a), 0.46, 0.30 * Math.sin(a));
  }
  const furnitureCount = parts.length;
  for (const [x, z, height, tilt] of [[-0.13, 0, 0.34, 0.25], [0.07, -0.05, 0.44, -0.17], [0.10, 0.12, 0.26, 0.12]]) {
    const flame = new THREE.LatheGeometry([
      new THREE.Vector2(0, 0), new THREE.Vector2(0.085, 0.025),
      new THREE.Vector2(0.097, height * 0.28), new THREE.Vector2(0.053, height * 0.68), new THREE.Vector2(0, height),
    ], 12);
    add(flame.rotateZ(tilt), height > 0.4 ? "#ffb34e" : "#ff8653", x, 0.45, z);
  }
  const furniture = mergeGeometries(parts.slice(0, furnitureCount));
  const flames = mergeGeometries(parts.slice(furnitureCount));
  parts.forEach((g) => g.dispose());
  if (!furniture || !flames) throw new Error("Could not assemble the deck seating and firepit");
  return { furniture, flames };
}

export function DeckSeating({ lit, reducedMotion }: { lit: boolean; reducedMotion: boolean }) {
  const light = useRef<THREE.PointLight>(null);
  const flame = useRef<THREE.Mesh>(null);
  const clock = useRef(0);
  useFrame((_, dt) => {
    if (!flame.current || !light.current) return;
    const t = clock.current += (reducedMotion || !lit) ? 0 : Math.min(dt, .05);
    const flicker = reducedMotion ? 0 : Math.sin(t * 11) * .11 + Math.sin(t * 17.2) * .07 + Math.cos(t * 6.7) * .16;
    light.current.intensity = lit ? 8 + 5 * flicker : 0;
    flame.current.scale.y = 1.1 + flicker;
    flame.current.position.y = .35 * (1 - flame.current.scale.y);
  });
  const { furniture, flames } = useMemo(() => deckSeating(), []);
  useEffect(() => () => { furniture.dispose(); flames.dispose(); }, [furniture, flames]);
  return <>
    <mesh castShadow receiveShadow geometry={furniture}><meshStandardMaterial vertexColors roughness={0.85} /></mesh>
    <mesh ref={flame} geometry={flames} visible={lit}><meshStandardMaterial vertexColors emissive="#ff792f" emissiveIntensity={.85} /></mesh>
    <pointLight ref={light} position={[DECK_SEATING.pit.x, .7, DECK_SEATING.pit.z + 8]} color="#ffac59" intensity={lit ? 9 : 0} distance={6} decay={1.6} />
  </>;
}
