"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { roofMaterial, wallMaterial } from "./house-paint";
import { cabinRoof } from "./cabin-roof";
import { DeckSeating } from "./DeckSeating";
import { FOOTPRINTS, TELESCOPE_LOVESEAT_POSITIONS } from "@/lib/island/house/house-layout";
import { COTTAGE_SIDES, wallBlocksView, type CottageSide } from "@/lib/island/world/island-collision";

type Box = { position: [number, number, number]; size: [number, number, number] };
type Opening = { min: number; max: number; bottom: number; top: number };
type CottageView = "island" | "house" | "inside" | "play" | "play-inside";

const WALL_HEIGHT = 4;
const FRONT_WINDOWS: Opening[] = [
  { min: -7.9, max: -2.95, bottom: 0.70, top: 3.48 },
  { min: 2.15, max: 7.85, bottom: 0.27, top: 3.54 },
];
const BACK_WINDOWS: Opening[] = [
  { min: -7.5, max: -5.5, bottom: 1.15, top: 2.9 },
  { min: -1, max: 1, bottom: 1.15, top: 2.9 },
  { min: 5.5, max: 7.5, bottom: 1.15, top: 2.9 },
];
const SIDE_WINDOWS: Opening[] = [
  { min: -3.7, max: -1.9, bottom: 1.15, top: 2.9 },
  { min: 1.5, max: 3.3, bottom: 1.15, top: 2.9 },
];

function box(position: Box["position"], size: Box["size"]): Box {
  return { position, size };
}

function combineBoxes(boxes: Box[]) {
  const parts = boxes.map(({ position, size }) => {
    const geometry = new THREE.BoxGeometry(...size);
    geometry.translate(...position);
    return geometry;
  });
  const result = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  if (!result) throw new Error("Could not build the cottage geometry");
  return result;
}

function combineParts(parts: THREE.BufferGeometry[]) {
  const result = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  if (!result) throw new Error("Could not build cottage details");
  return result;
}

function wallBoxes(start: number, end: number, openings: Opening[], axis: "x" | "z", fixed: number) {
  const cuts = Array.from(new Set([start, end, ...openings.flatMap((opening) => [opening.min, opening.max])])).sort((a, b) => a - b);
  const boxes: Box[] = [];
  for (let i = 0; i < cuts.length - 1; i++) {
    const middle = (cuts[i] + cuts[i + 1]) / 2;
    const gaps = openings.filter((opening) => middle > opening.min && middle < opening.max).sort((a, b) => a.bottom - b.bottom);
    let bottom = 0;
    for (const gap of gaps) {
      if (gap.bottom > bottom) add(bottom, gap.bottom);
      bottom = gap.top;
    }
    if (bottom < WALL_HEIGHT) add(bottom, WALL_HEIGHT);
    function add(low: number, high: number) {
      const length = cuts[i + 1] - cuts[i];
      const height = high - low;
      boxes.push(axis === "x"
        ? box([middle, (low + high) / 2, fixed], [length, height, 0.25])
        : box([fixed, (low + high) / 2, middle], [0.25, height, length]));
    }
  }
  return boxes;
}

function cottageGeometry() {
  const walls: Record<CottageSide, Box[]> = {
    front: wallBoxes(-8.7, 8.7, [...FRONT_WINDOWS, { min: -0.9, max: 0.9, bottom: 0, top: 2.55 }], "x", 5.35),
    back: wallBoxes(-8.7, 8.7, BACK_WINDOWS, "x", -5.35),
    left: wallBoxes(-5.2, 5.2, SIDE_WINDOWS, "z", -8.85),
    right: wallBoxes(-5.2, 5.2, SIDE_WINDOWS, "z", 8.85),
    divider: [box([3, 1.5, -2.2], [0.2, 3, 6])],
  };
  const dividerTrim: Box[] = [
    box([3, 3.05, -2.2], [0.28, 0.1, 6]),
    box([3, 1.5, 0.8], [0.28, 3, 0.18]),
  ];
  const windowParts = () => ({ trim: [] as Box[], frames: [] as Box[], glass: [] as Box[] });
  const windows = { front: windowParts(), back: windowParts(), left: windowParts(), right: windowParts(), divider: windowParts() };
  const floorLines: Box[] = [];
  const linen: THREE.BufferGeometry[] = [];

  function windowFrame(opening: Opening, axis: "x" | "z", fixed: number, side: CottageSide) {
    const middle = (opening.min + opening.max) / 2;
    const centerY = (opening.bottom + opening.top) / 2;
    const width = opening.max - opening.min;
    const height = opening.top - opening.bottom;
    const { frames: targetFrames, glass: targetGlass, trim: targetTrim } = windows[side];
    const beam = (along: number, y: number, length: number, h: number, depth = 0.1): Box => axis === "x"
      ? box([along, y, fixed], [length, h, depth])
      : box([fixed, y, along], [depth, h, length]);
    targetGlass.push(beam(middle, centerY, width - 0.08, height - 0.08, 0.025));
    for (const along of [opening.min, middle, opening.max]) targetFrames.push(beam(along, centerY, 0.1, height + 0.1));
    for (const y of [opening.bottom, opening.top]) targetFrames.push(beam(middle, y, width + 0.1, 0.1));
    targetTrim.push(beam(middle, opening.bottom - 0.12, width + 0.35, 0.12));
  }
  FRONT_WINDOWS.forEach((opening) => windowFrame(opening, "x", 5.49, "front"));
  for (const w of FRONT_WINDOWS) {
    for (const [edge, direction] of [[w.min, 1], [w.max, -1]]) {
      const drop = w.top - w.bottom - 0.08;
      const cloth = new THREE.PlaneGeometry(0.52, drop, 12, 4);
      const pos = cloth.getAttribute("position");
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i) / 0.52 + 0.5, v = pos.getY(i) / drop + 0.5;
        pos.setXYZ(i, edge + direction * u * (0.50 + 0.12 * Math.cos(v * Math.PI * 2)),
          w.bottom + 0.04 + drop * v, 5.14 + 0.068 * Math.cos(u * Math.PI * 7));
      }
      cloth.computeVertexNormals();
      linen.push(cloth);
    }
  }
  BACK_WINDOWS.forEach((opening) => windowFrame(opening, "x", -5.49, "back"));
  for (const side of [-1, 1]) SIDE_WINDOWS.forEach((opening) => windowFrame(opening, "z", side * 8.99, side < 0 ? "left" : "right"));
  for (const x of [-8.7, 8.7]) {
    windows.front.trim.push(box([x, 2, 5.5], [0.22, 4, 0.2]));
    windows.back.trim.push(box([x, 2, -5.5], [0.22, 4, 0.2]));
  }
  for (const y of [0.2, 3.85]) {
    windows.back.trim.push(box([0, y, -5.5], [18, 0.16, 0.18]));
  }
  for (const x of [-0.95, 0.95]) windows.front.frames.push(box([x, 1.275, 5.48], [0.1, 2.55, 0.2]));
  windows.front.frames.push(box([0, 2.60, 5.48], [2, 0.10, 0.2]));
  // Leaf coordinates start at the hinge. Leave a real opening for the narrow glass light.
  const doorLeaf = combineBoxes([
    box([0.15, 1.275, 0], [0.26, 2.51, 0.12]),
    box([1.195, 1.275, 0], [1.17, 2.51, 0.12]),
    box([0.445, 0.22, 0], [0.33, 0.40, 0.12]),
    box([0.445, 2.425, 0], [0.33, 0.21, 0.12]),
  ]);
  const doorPulls = combineBoxes([-1, 1].flatMap((side) => [
    box([1.56, 1.24, side * 0.13], [0.045, 0.64, 0.045]),
    ...[0.96, 1.52].map(y => box([1.56, y, side * 0.095], [0.045, 0.045, 0.07])),
  ]));
  const deck: Box[] = [];
  for (let i = 0; i < 10; i++) deck.push(box([5.35, -0.16, 5.51 + i * 0.25], [7, 0.12, 0.235]));
  for (let x = -8.5; x < 9; x += 0.55) floorLines.push(box([x, 0.008, 0], [0.012, 0.008, 10.7]));

  const sections = COTTAGE_SIDES.map(side => ({
    side, wall: combineBoxes(walls[side]), trim: combineBoxes(side === "divider" ? dividerTrim : windows[side].trim),
    frames: windows[side].frames.length ? combineBoxes(windows[side].frames) : null,
    glass: windows[side].glass.length ? combineBoxes(windows[side].glass) : null,
  }));
  const fixed = {
    floor: combineBoxes([box([0, -0.1, 0], [18, 0.2, 10.8])]),
    doorLeaf, doorPulls, deck: combineBoxes(deck), linen: combineParts(linen), floorLines: combineBoxes(floorLines), ...cabinRoof(),
  };
  return { sections, ...fixed, dispose() {
    for (const s of sections) { s.wall.dispose(); s.trim.dispose(); s.frames?.dispose(); s.glass?.dispose(); }
    Object.values(fixed).forEach(item => item.dispose());
  } };
}

function Rug({ position, radius, color }: { position: [number, number, number]; radius: number; color: string }) {
  const dots = useMemo(() => {
    const parts = Array.from({ length: 8 }, (_, i) => {
      const angle = i * Math.PI / 4;
      const geometry = new THREE.CircleGeometry(radius * 0.055, 8);
      geometry.translate(Math.cos(angle) * radius * 0.65, Math.sin(angle) * radius * 0.65, 0.006);
      return geometry;
    });
    const merged = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!merged) throw new Error("Could not build the rug pattern");
    return merged;
  }, [radius]);
  useEffect(() => () => dots.dispose(), [dots]);
  return (
    <group position={position} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh><circleGeometry args={[radius, 48]} /><meshStandardMaterial color={color} roughness={1} /></mesh>
      <mesh position={[0, 0, 0.004]}><ringGeometry args={[radius * 0.78, radius * 0.82, 48]} /><meshStandardMaterial color="#f4e3bf" roughness={1} /></mesh>
      <mesh geometry={dots}><meshStandardMaterial color="#f7ecd9" roughness={1} /></mesh>
    </group>
  );
}

function Plants() {
  const geometry = useMemo(() => {
    const groups: THREE.BufferGeometry[][] = [[], [], [], []];
    const plants = [[-8.1, -4.4, 1.1], [2.35, -4.35, 0.8], [8.1, 3.9, 1.15]];
    for (const [x, z, scale] of plants) {
      const pot = new THREE.CylinderGeometry(0.24, 0.17, 0.5, 12);
      pot.scale(scale, scale, scale);
      pot.translate(x, 0.25 * scale, z);
      groups[0].push(pot);
      const leaves = [
        [0, 0.67, 0, 0.37, 0.42, 0.32],
        [-0.22, 0.65, 0.12, 0.25, 0.3, 0.22],
        [0.22, 0.72, -0.08, 0.23, 0.32, 0.2],
      ];
      leaves.forEach(([dx, y, dz, sx, sy, sz], index) => {
        const leaf = new THREE.SphereGeometry(1, 12, 10);
        leaf.scale(sx * scale, sy * scale, sz * scale);
        leaf.translate(x + dx * scale, y * scale, z + dz * scale);
        groups[index + 1].push(leaf);
      });
    }
    return groups.map(combineParts);
  }, []);
  useEffect(() => () => geometry.forEach((item) => item.dispose()), [geometry]);
  return <>{geometry.map((item, index) => <mesh key={index} geometry={item}>
    <meshStandardMaterial color={["#c9886e", "#79a887", "#97bd90", "#8bb68b"][index]} roughness={1} />
  </mesh>)}</>;
}

function Curtains() {
  const geometry = useMemo(() => {
    const curtains: THREE.BufferGeometry[] = [];
    const ties: THREE.BufferGeometry[] = [];
    const rods: Box[] = [];
    for (const x of [-6.5, 0, 6.5]) {
      for (const dx of [-0.93, 0.93]) {
        const curtain = new THREE.SphereGeometry(1, 12, 12);
        curtain.scale(0.24, 0.95, 0.1);
        curtain.translate(x + dx, 2.05, -5.18);
        curtains.push(curtain);
        const tie = new THREE.SphereGeometry(0.09, 8, 8);
        tie.translate(x + dx, 1.8, -5.1);
        ties.push(tie);
      }
      rods.push(box([x, 3.08, -5.15], [2.35, 0.09, 0.1]));
    }
    return [combineParts(curtains), combineParts(ties), combineBoxes(rods)];
  }, []);
  useEffect(() => () => geometry.forEach((item) => item.dispose()), [geometry]);
  return <>{geometry.map((item, index) => <mesh key={index} geometry={item}>
    <meshStandardMaterial color={["#f9eddb", "#dfb4aa", "#c59a72"][index]} roughness={1} />
  </mesh>)}</>;
}

// The wall map from the brief: a framed chart whose pins stand for the places Akhil has worked.
// It sits on the left wall above the sea chest, facing into the room.
function WallMap() {
  const pins: [number, number, string][] = [
    [-0.55, 0.3, "#e98e87"], [0.1, 0.38, "#f3c35a"], [0.45, 0.05, "#7cc4a8"],
    [-0.15, -0.12, "#6fa8dc"], [0.55, -0.32, "#b995d9"], [-0.5, -0.3, "#f3a56a"],
  ];
  return <group position={[-8.66, 2.45, 0.42]} rotation={[0, Math.PI / 2, 0]} scale={[0.75, 0.9, 1]}>
    <mesh><boxGeometry args={[1.9, 1.4, 0.08]} /><meshStandardMaterial color="#b98f6c" roughness={1} /></mesh>
    <mesh position={[0, 0, 0.045]}><planeGeometry args={[1.7, 1.2]} /><meshStandardMaterial color="#bfe0e0" roughness={1} /></mesh>
    {[[-0.45, 0.2, 0.34], [0.1, 0.08, 0.46], [0.5, -0.18, 0.3], [-0.2, -0.3, 0.26]].map(([x, y, r], i) =>
      <mesh key={i} position={[x, y, 0.052]}><circleGeometry args={[r, 20]} /><meshStandardMaterial color="#f1e2bf" roughness={1} /></mesh>)}
    {pins.map(([x, y, color], i) => <group key={i} position={[x, y, 0.09]}>
      <mesh><sphereGeometry args={[0.06, 12, 8]} /><meshStandardMaterial color={color} roughness={0.5} /></mesh>
      <mesh position={[0, -0.06, -0.02]} rotation={[0.3, 0, 0]}><cylinderGeometry args={[0.008, 0.008, 0.12, 6]} /><meshStandardMaterial color="#8a7a68" /></mesh>
    </group>)}
  </group>;
}

function WallPicture({ position, color }: { position: [number, number, number]; color: string }) {
  return <group position={position}>
    <mesh><boxGeometry args={[1.5, 1.05, 0.09]} /><meshStandardMaterial color="#cda276" roughness={1} /></mesh>
    <mesh position={[0, 0, 0.055]}><planeGeometry args={[1.28, 0.83]} /><meshStandardMaterial color={color} /></mesh>
    <mesh position={[0, -0.23, 0.06]}><planeGeometry args={[1.28, 0.25]} /><meshStandardMaterial color="#d5ddc1" /></mesh>
    <mesh position={[-0.3, 0.15, 0.065]}><circleGeometry args={[0.12, 16]} /><meshStandardMaterial color="#f8e6bb" /></mesh>
  </group>;
}

function FurnitureShadows() {
  const { geometry, texture } = useMemo(() => {
    const spots = FOOTPRINTS.map((box) => [(box.minX + box.maxX) / 2, (box.minZ + box.maxZ) / 2 + 8, box.maxX - box.minX + 0.5, box.maxZ - box.minZ + 0.5]);
    const parts = spots.map(([x, z, width, depth]) => {
      const part = new THREE.PlaneGeometry(width, depth);
      part.rotateX(-Math.PI / 2);
      part.translate(x, 0.035, z);
      return part;
    });
    const geometry = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!geometry) throw new Error("Could not build furniture shadows");
    const size = 64;
    const pixels = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const distance = Math.hypot((x + 0.5 - size / 2) / (size / 2), (y + 0.5 - size / 2) / (size / 2));
        const index = (y * size + x) * 4;
        pixels[index] = 87;
        pixels[index + 1] = 65;
        pixels[index + 2] = 52;
        pixels[index + 3] = Math.round(100 * Math.pow(Math.max(0, 1 - distance), 1.6));
      }
    }
    const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
    texture.needsUpdate = true;
    return { geometry, texture };
  }, []);
  useEffect(() => () => { geometry.dispose(); texture.dispose(); }, [geometry, texture]);
  return <mesh geometry={geometry}>
    <meshBasicMaterial map={texture} transparent depthWrite={false} />
  </mesh>;
}

function InteriorDetails() {
  const sofaShape = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 3, 0.12), []);
  const sofaBody = useMemo(() => {
    const pieces = [
      { position: [0, 0.36, 0], size: [3, 0.55, 1.15] },
      { position: [0, 0.9, -0.46], size: [3, 0.9, 0.3] },
      { position: [-1.28, 0.7, 0], size: [0.3, 0.65, 1.15] },
      { position: [1.28, 0.7, 0], size: [0.3, 0.65, 1.15] },
    ];
    return combineParts(pieces.map(({ position, size }) => {
      const part = sofaShape.clone();
      part.scale(size[0], size[1], size[2]);
      part.translate(position[0], position[1], position[2]);
      return part;
    }));
  }, [sofaShape]);
  useEffect(() => () => { sofaShape.dispose(); sofaBody.dispose(); }, [sofaShape, sofaBody]);
  return <>
    <FurnitureShadows />
    <Rug position={[-5.6, 0.025, -1.6]} radius={1.9} color="#83b5c3" />
    <Rug position={[5.2, 0.026, 2.45]} radius={1.85} color="#a6c9bf" />
    <mesh position={[0, 0.026, 2.55]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.7, 4.6]} /><meshStandardMaterial color="#b4caca" roughness={1} />
    </mesh>
    {[-0.62, 0.62].map((x) => <mesh key={x} position={[x, 0.032, 2.55]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.1, 4.3]} /><meshStandardMaterial color="#f4e4cd" roughness={1} />
    </mesh>)}
    {/* A soft little sofa and a low coffee table make the living area feel inhabited. */}
    <group position={[-5.6, 0, -4.5]}>
      <mesh geometry={sofaBody}><meshStandardMaterial color="#e8d9c6" roughness={1} /></mesh>
      {[-0.9, 0.9].map((x, i) => <mesh key={x} geometry={sofaShape} position={[x, 0.91, -0.15]} rotation={[-0.24, 0, x * 0.18]} scale={[0.65, 0.59, 0.23]}>
        <meshStandardMaterial color={["#85b9b1", "#e7b6a4"][i]} roughness={1} />
      </mesh>)}
    </group>
    <group position={[-5.6, 0, -1.6]}>
      <mesh position={[0, 0.48, 0]}><cylinderGeometry args={[0.76, 0.76, 0.12, 24]} /><meshStandardMaterial color="#bc8d66" roughness={0.9} /></mesh>
      <mesh position={[0, 0.24, 0]}><cylinderGeometry args={[0.12, 0.22, 0.48, 12]} /><meshStandardMaterial color="#bc8d66" roughness={0.9} /></mesh>
      <mesh position={[-0.14, 0.57, 0]} rotation={[0, 0.3, 0]}><boxGeometry args={[0.45, 0.08, 0.35]} /><meshStandardMaterial color="#7daebc" roughness={1} /></mesh>
      <mesh position={[0.28, 0.61, 0.05]}><cylinderGeometry args={[0.1, 0.1, 0.17, 12]} /><meshStandardMaterial color="#f7e8d5" roughness={1} /></mesh>
    </group>
    <group position={[0.6, 0, -3.15]}>
      <mesh geometry={sofaShape} position={[0, 0.6, 0]} scale={[0.9, 0.22, 0.85]}><meshStandardMaterial color="#9dc6bd" roughness={1} /></mesh>
      <mesh geometry={sofaShape} position={[0, 1.05, 0.34]} scale={[0.9, 0.85, 0.2]}><meshStandardMaterial color="#9dc6bd" roughness={1} /></mesh>
      {[-0.32, 0.32].flatMap((x) => [-0.28, 0.28].map((z) => <mesh key={`${x}-${z}`} position={[x, 0.28, z]}>
        <cylinderGeometry args={[0.055, 0.055, 0.56, 8]} /><meshStandardMaterial color="#bd906c" roughness={1} />
      </mesh>))}
    </group>
    {/* Two loveseats angled in a V toward the telescope window on the right wall. */}
    {TELESCOPE_LOVESEAT_POSITIONS.map(([x, z, yaw], index) => {
      const color = index === 0 ? "#a6c8c0" : "#b9c8e0";
      const cushion = index === 0 ? "#f1c8b7" : "#f3dba9";
      return <group key={z} position={[x, 0, z]} rotation={[0, yaw, 0]}>
      <mesh geometry={sofaShape} position={[0, 0.34, 0]} scale={[1.6, 0.5, 1.1]}><meshStandardMaterial color={String(color)} roughness={1} /></mesh>
      <mesh geometry={sofaShape} position={[0, 0.82, -0.42]} scale={[1.6, 0.85, 0.26]}><meshStandardMaterial color={String(color)} roughness={1} /></mesh>
      {[-0.74, 0.74].map((dx) => <mesh key={dx} geometry={sofaShape} position={[dx, 0.6, 0]} scale={[0.22, 0.6, 1.1]}><meshStandardMaterial color={String(color)} roughness={1} /></mesh>)}
      <mesh geometry={sofaShape} position={[0.3, 0.7, 0.02]} scale={[0.42, 0.2, 0.4]}><meshStandardMaterial color={String(cushion)} roughness={1} /></mesh>
      </group>;
    })}
    <group position={[2.4, 0.97, -1.8]}>
      <mesh rotation={[-Math.PI / 2, 0, 0.18]}><planeGeometry args={[0.6, 0.42]} /><meshStandardMaterial color="#fff4df" /></mesh>
      <mesh position={[0.3, 0.03, 0.1]} rotation={[Math.PI / 2, 0, 0.35]}><cylinderGeometry args={[0.025, 0.025, 0.45, 8]} /><meshStandardMaterial color="#d49582" /></mesh>
    </group>
    <group position={[7.6, 0, -4.35]}>
      <mesh position={[0, 0.33, 0]}><cylinderGeometry args={[0.48, 0.5, 0.65, 16]} /><meshStandardMaterial color="#e9ddc9" roughness={1} /></mesh>
      <mesh position={[0, 0.67, 0]}><cylinderGeometry args={[0.52, 0.52, 0.08, 16]} /><meshStandardMaterial color="#be916c" roughness={1} /></mesh>
    </group>
    <group position={[7.9, 0, 4.4]}>
      <mesh position={[0, 0.18, 0]} rotation={[0, 0.2, 0]}><cylinderGeometry args={[0.42, 0.32, 0.36, 12]} /><meshStandardMaterial color="#c79b75" roughness={1} /></mesh>
      <mesh position={[-0.1, 0.37, 0]} rotation={[0.1, 0.3, 0.2]}><boxGeometry args={[0.3, 0.1, 0.4]} /><meshStandardMaterial color="#f1d4c3" roughness={1} /></mesh>
    </group>
    <Plants />
  </>;
}

function BackWallDetails() {
  return <>
    <Curtains />
    <WallPicture position={[-4.53, 2.28, -5.18]} color="#a6c8cf" />
    <WallPicture position={[4.25, 2.28, -5.18]} color="#e7c7b5" />
    <group position={[-2.6, 2.3, -5.18]}>
      <mesh><boxGeometry args={[2, 1.2, 0.08]} /><meshStandardMaterial color="#b98f6c" roughness={1} /></mesh>
      {[[-0.55, 0.12, "#f7e9d1"], [0.05, -0.1, "#b9d6d1"], [0.57, 0.15, "#f1c8b7"]].map(([x, y, color], i) =>
        <mesh key={i} position={[Number(x), Number(y), 0.06]} rotation={[0, 0, (i - 1) * 0.08]}>
          <planeGeometry args={[0.45, 0.54]} /><meshStandardMaterial color={String(color)} />
        </mesh>)}
    </group>
  </>;
}

export function IslandCottage({ view, doorOpen, reducedMotion, renderInterior = true, player, fireLit = true }: {
  view: CottageView;
  doorOpen: boolean;
  reducedMotion: boolean;
  renderInterior?: boolean;
  fireLit?: boolean;
  player?: RefObject<THREE.Vector3>;
}) {
  const geometry = useMemo(() => cottageGeometry(), []);
  const materials = useMemo(() => ({ roof: roofMaterial(), wall: wallMaterial() }), []);
  const door = useRef<THREE.Group>(null);
  const sections = useRef<Partial<Record<CottageSide, THREE.Group | null>>>({});
  const sightTarget = useMemo(() => new THREE.Vector3(), []);
  const cutaway = view === "inside";
  const roofHidden = cutaway || view === "play-inside";
  useEffect(() => () => {
    geometry.dispose();
    Object.values(materials).forEach((item) => item.dispose());
  }, [geometry, materials]);
  useFrame(({ camera }, delta) => {
    if (player) {
      sightTarget.copy(player.current);
      sightTarget.y += 1.35;
      for (const side of COTTAGE_SIDES) {
        const group = sections.current[side];
        if (group) group.visible = view !== "play-inside" || !wallBlocksView(side, camera.position, sightTarget, !group.visible);
      }
    }
    if (!door.current) return;
    const target = doorOpen ? -Math.PI * 0.55 : 0;
    door.current.rotation.y = reducedMotion ? target : THREE.MathUtils.damp(door.current.rotation.y, target, 6, delta);
  });
  return <group position={[0, 0.2, -8]}>
    <mesh geometry={geometry.floor}><meshStandardMaterial color="#d5aa78" roughness={0.9} /></mesh>
    <mesh geometry={geometry.floorLines}><meshStandardMaterial color="#bc926c" /></mesh>
    {renderInterior && <InteriorDetails />}
    {geometry.sections.map(({ side, wall, trim, frames, glass }) => {
      const front = side === "front";
      if (front && cutaway) return null;
      return <group key={side} ref={node => { sections.current[side] = node; }}>
        <mesh geometry={wall} material={materials.wall} />
        <mesh geometry={trim}><meshStandardMaterial color={front ? "#d5aa86" : side === "divider" ? "#d5aa78" : "#e6b778"} roughness={0.8} /></mesh>
        {frames && <mesh geometry={frames}><meshStandardMaterial color="#526f72" roughness={0.7} /></mesh>}
        {glass && <mesh geometry={glass}><meshStandardMaterial color="#b4dce4" roughness={front ? 0.2 : 0.25} transparent opacity={front ? 0.4 : 0.65} depthWrite={!front} /></mesh>}
        {(front || side === "back") && [-8.72, 8.72].map(x =>
          <mesh key={x} position={[x, 2, front ? 5.2 : -5.2]} material={materials.wall}>
            <cylinderGeometry args={[0.29, 0.29, 4, 20]} />
          </mesh>)}
        {renderInterior && side === "left" && <WallMap />}
        {renderInterior && side === "back" && <BackWallDetails />}
        {front && <>
          <mesh geometry={geometry.linen}><meshLambertMaterial color="#fff4e2" side={THREE.DoubleSide} /></mesh>
          <group ref={door} position={[-0.9, 0, 5.5]}>
            <mesh geometry={geometry.doorLeaf}><meshStandardMaterial color="#ff765b" roughness={0.65} /></mesh>
            <mesh position={[0.445, 1.37, 0]}>
              <boxGeometry args={[0.33, 1.90, 0.035]} />
              <meshStandardMaterial color="#a6cdd0" transparent opacity={0.55} depthWrite={false} roughness={0.25} />
            </mesh>
            <mesh geometry={geometry.doorPulls}><meshStandardMaterial color="#40585a" roughness={0.5} /></mesh>
          </group>
        </>}
      </group>;
    })}
    {!cutaway && <>
      <mesh geometry={geometry.deck}><meshStandardMaterial color="#bf9777" roughness={0.9} /></mesh>
      <DeckSeating lit={fireLit} />
      {!roofHidden && <>
        <mesh geometry={geometry.upperWalls} material={materials.wall} />
        <mesh geometry={geometry.roof} material={materials.roof} />
        <mesh geometry={geometry.soffit}><meshStandardMaterial color="#c59d76" roughness={0.9} /></mesh>
      </>}
    </>}
  </group>;
}
