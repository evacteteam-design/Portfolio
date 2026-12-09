"use client";

import { MODEL } from "@/lib/island/assets";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { angleDelta, headingOf, yawFor } from "@/lib/island/world/creature-orientation";
import {
  PIP_PERCH, WATER_LEVEL, generateCrabs, generateFish, generateKrakens, generateOctopuses, generateTurtles, isSand, islandHeight, onDock,
  type WaterSwimmerSpot,
} from "@/lib/island/world/island-layout";

const CREATURES = MODEL.creatures;

type Status = (url: string, failed: boolean) => void;

function useGLTF(url: string, onStatus: Status) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  useEffect(() => {
    let cancelled = false;
    new GLTFLoader().load(url, (gltf) => {
      if (cancelled) return;
      setScene(gltf.scene);
      onStatus(url, false);
    }, undefined, (error) => {
      if (cancelled) return;
      console.error(`Could not load ${url}`, error);
      onStatus(url, true);
    });
    return () => { cancelled = true; };
  }, [url, onStatus]);
  return scene;
}

/** Clones a model, centres it on the origin with its feet on y=0 and scales its longest side to `size`. */
function fitted(source: THREE.Group, size: number) {
  const clone = SkeletonUtils.clone(source) as THREE.Group;
  const bounds = new THREE.Box3().setFromObject(clone);
  const extent = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const holder = new THREE.Group();
  clone.position.set(-center.x, -bounds.min.y, -center.z);
  const scaler = new THREE.Group();
  scaler.add(clone);
  scaler.scale.setScalar(size / Math.max(extent.x, extent.y, extent.z));
  holder.add(scaler);
  return holder;
}

function turn(current: number, target: number, dt: number, rate: number) {
  return current + angleDelta(current, target) * Math.min(1, dt * rate);
}

function Bodies({ bodies }: { bodies: THREE.Object3D[] }) {
  return <>{bodies.map((body, index) => <primitive key={index} object={body} dispose={null} />)}</>;
}

type CrabState = { x: number; z: number; face: number; tx: number; tz: number; mode: "idle" | "walk" | "flee"; timer: number; stride: number };

const onSand = (x: number, z: number) => isSand(x, z) && !onDock({ x, z }, 1.5) && z > -12;

export function Crabs({ player, reducedMotion, onStatus }: {
  player: RefObject<THREE.Vector3>;
  reducedMotion: boolean;
  onStatus: Status;
}) {
  const source = useGLTF(CREATURES.crab, onStatus);
  const homes = useMemo(() => generateCrabs(), []);
  const bodies = useMemo(() => source ? homes.map(() => fitted(source, 0.6)) : [], [source, homes]);
  const state = useRef<CrabState[]>(homes.map((crab, index) => ({
    x: crab.x, z: crab.z, face: crab.rotation, tx: crab.x, tz: crab.z, mode: "idle", timer: index * 0.7, stride: 0,
  })));
  const clock = useRef(0);

  useFrame((_, delta) => {
    if (document.hidden) return;
    const dt = Math.min(delta, 0.05);
    if (!reducedMotion) clock.current += dt;
    homes.forEach((home, index) => {
      const body = bodies[index];
      const crab = state.current[index];
      if (!body) return;
      const toPlayerX = player.current.x - crab.x;
      const toPlayerZ = player.current.z - crab.z;
      const distance = Math.hypot(toPlayerX, toPlayerZ);
      const playerHeading = headingOf(toPlayerX, toPlayerZ);

      if (!reducedMotion && distance < 2.8 && crab.mode !== "flee") {
        // Dash sideways away from the traveller along the sand.
        const away = playerHeading + Math.PI + (index % 2 ? 0.9 : -0.9);
        crab.tx = crab.x + Math.sin(away) * 2.6;
        crab.tz = crab.z + Math.cos(away) * 2.6;
        crab.mode = "flee";
      }
      crab.timer -= dt;
      if (crab.mode === "idle" && crab.timer <= 0 && !reducedMotion) {
        const angle = Math.random() * Math.PI * 2;
        const reach = 0.5 + Math.random() * 1.1;
        const tx = crab.x + Math.sin(angle) * reach;
        const tz = crab.z + Math.cos(angle) * reach;
        if (onSand(tx, tz) && Math.hypot(tx - home.x, tz - home.z) < home.radius + 2) {
          crab.tx = tx;
          crab.tz = tz;
          crab.mode = "walk";
        } else crab.timer = 0.3;
      }

      let moving = false;
      let desiredFace = crab.face;
      if (crab.mode === "idle") {
        // Square up to the traveller, claws first, when they come close.
        if (distance < 6.5) desiredFace = playerHeading;
      } else {
        const dx = crab.tx - crab.x;
        const dz = crab.tz - crab.z;
        const left = Math.hypot(dx, dz);
        const moveHeading = headingOf(dx, dz);
        // Crabs walk sideways, so the claws point across the direction of travel.
        desiredFace = moveHeading + Math.PI / 2;
        const speed = crab.mode === "flee" ? 2.2 : 0.65;
        const step = Math.min(left, speed * dt);
        const nx = crab.x + (left > 1e-4 ? dx / left * step : 0);
        const nz = crab.z + (left > 1e-4 ? dz / left * step : 0);
        if (left < 0.05 || !onSand(nx, nz)) {
          crab.mode = "idle";
          crab.timer = 1.2 + Math.random() * 2.8;
        } else {
          crab.x = nx;
          crab.z = nz;
          moving = true;
          crab.stride += dt * (crab.mode === "flee" ? 22 : 12);
        }
      }
      crab.face = turn(crab.face, desiredFace, dt, crab.mode === "flee" ? 14 : 7);
      const hop = moving ? Math.abs(Math.sin(crab.stride)) * 0.03 : 0;
      const sway = moving ? Math.sin(crab.stride) * 0.07 : Math.sin(clock.current * 1.4 + index) * 0.02;
      body.position.set(crab.x, islandHeight(crab.x, crab.z) + 0.01 + hop, crab.z);
      body.rotation.set(0, yawFor("crab", crab.face), sway, "YXZ");
    });
  });
  return <Bodies bodies={bodies} />;
}

export function Fish({ reducedMotion, onStatus }: { reducedMotion: boolean; onStatus: Status }) {
  const source = useGLTF(CREATURES.fish, onStatus);
  const school = useMemo(() => generateFish(), []);
  const bodies = useMemo(() => source ? school.map((fish) => fitted(source, 0.9 * fish.scale)) : [], [source, school]);
  const clock = useRef(0);
  useFrame((_, delta) => {
    if (document.hidden) return;
    if (!reducedMotion) clock.current += Math.min(delta, 0.05);
    const t = clock.current;
    school.forEach((fish, index) => {
      const body = bodies[index];
      if (!body) return;
      const angle = fish.phase + t * fish.speed / Math.max(fish.radius * 0.35, 0.5);
      const direction = Math.sign(fish.speed);
      const x = fish.cx + Math.cos(angle) * fish.radius;
      const z = fish.cz + Math.sin(angle) * fish.radius * 0.8;
      const heading = headingOf(-Math.sin(angle) * fish.radius * direction, Math.cos(angle) * fish.radius * 0.8 * direction);
      body.position.set(x, WATER_LEVEL - fish.depth - Math.sin(t * 1.6 + fish.phase) * 0.06, z);
      body.rotation.set(Math.sin(t * 3 + fish.phase) * 0.05, yawFor("fish", heading) + Math.sin(t * 7 + fish.phase) * 0.18, 0, "YXZ");
    });
  });
  return <Bodies bodies={bodies} />;
}

export function Turtles({ reducedMotion, onStatus }: { reducedMotion: boolean; onStatus: Status }) {
  const source = useGLTF(CREATURES.turtle, onStatus);
  const swimmers = useMemo(() => generateTurtles(), []);
  const bodies = useMemo(() => source ? swimmers.map((turtle) => fitted(source, 1.5 * turtle.scale)) : [], [source, swimmers]);
  const clock = useRef(0);
  useFrame((_, delta) => {
    if (document.hidden) return;
    if (!reducedMotion) clock.current += Math.min(delta, 0.05);
    const t = clock.current;
    swimmers.forEach((turtle, index) => {
      const body = bodies[index];
      if (!body) return;
      const angle = turtle.phase + t * turtle.speed;
      const direction = Math.sign(turtle.speed);
      const heading = headingOf(-Math.sin(angle) * turtle.rx * direction, Math.cos(angle) * turtle.rz * direction);
      // Sink the body into the surface so the turtle swims through the water rather than riding on top.
      body.position.set(
        turtle.cx + Math.cos(angle) * turtle.rx,
        WATER_LEVEL - 0.48 + Math.sin(t * 0.9 + turtle.phase) * 0.03,
        turtle.cz + Math.sin(angle) * turtle.rz,
      );
      body.rotation.set(Math.sin(t * 1.3 + index) * 0.03, yawFor("turtle", heading), Math.sin(t * 2 + turtle.phase) * 0.07, "YXZ");
    });
  });
  return <Bodies bodies={bodies} />;
}

function WaterSwimmers({ source, swimmers, reducedMotion, size = 1.15, motionScale = 1 }: {
  source: THREE.Group | null;
  swimmers: WaterSwimmerSpot[];
  reducedMotion: boolean;
  size?: number;
  motionScale?: number;
}) {
  const bodies = useMemo(() => source ? swimmers.map((swimmer) => fitted(source, size * swimmer.scale)) : [], [source, size, swimmers]);
  const clock = useRef(0);
  useFrame((_, delta) => {
    if (document.hidden) return;
    if (!reducedMotion) clock.current += Math.min(delta, 0.05);
    const t = clock.current;
    swimmers.forEach((swimmer, index) => {
      const body = bodies[index];
      if (!body) return;
      const angle = swimmer.phase + t * swimmer.speed;
      const direction = Math.sign(swimmer.speed);
      const dx = -Math.sin(angle) * swimmer.rx * direction;
      const dz = Math.cos(angle) * swimmer.rz * direction;
      const bodySize = size * swimmer.scale;
      body.position.set(
        swimmer.cx + Math.cos(angle) * swimmer.rx,
        WATER_LEVEL - bodySize * 0.62 + Math.sin(t * 1.1 + swimmer.phase) * 0.025 * motionScale,
        swimmer.cz + Math.sin(angle) * swimmer.rz,
      );
      body.rotation.set(
        Math.sin(t * 0.8 + index) * 0.04 * motionScale,
        yawFor("fish", headingOf(dx, dz)) + Math.sin(t * 0.65 + swimmer.phase) * 0.08,
        Math.sin(t * 1.2 + swimmer.phase) * 0.055 * motionScale,
        "YXZ",
      );
    });
  });
  return <Bodies bodies={bodies} />;
}

/** Octopuses and the larger Kraken drift through the shallows using the Desktop model. */
export function WaterCreatures({ reducedMotion, onStatus }: { reducedMotion: boolean; onStatus: Status }) {
  const source = useGLTF(CREATURES.octopus, onStatus);
  const octopuses = useMemo(() => generateOctopuses(), []);
  const krakens = useMemo(() => generateKrakens(), []);
  return <>
    <WaterSwimmers source={source} swimmers={octopuses} reducedMotion={reducedMotion} />
    <WaterSwimmers source={source} swimmers={krakens} reducedMotion={reducedMotion} size={1.45} motionScale={1.7} />
  </>;
}

interface Wing { bones: THREE.Bone[]; rest: THREE.Quaternion[]; axes: THREE.Vector3[]; sign: number }

/** Finds the two wing chains and the axis that raises each tip, whatever the bone orientations are. */
function findWings(root: THREE.Object3D): Wing[] {
  root.updateMatrixWorld(true);
  const bones = new Map<string, THREE.Bone>();
  root.traverse((object) => { if ((object as THREE.Bone).isBone) bones.set(object.name, object as THREE.Bone); });
  return [["bone_2", "bone_3", "bone_4", "bone_5"], ["bone_6", "bone_7", "bone_8", "bone_9"]].flatMap((names) => {
    const chain = names.map((name) => bones.get(name)).filter((bone): bone is THREE.Bone => !!bone);
    if (chain.length < 3) return [];
    const base = chain[0].getWorldPosition(new THREE.Vector3());
    const tip = chain[chain.length - 1].getWorldPosition(new THREE.Vector3());
    const along = tip.clone().sub(base).normalize();
    const worldAxis = new THREE.Vector3().crossVectors(THREE.Object3D.DEFAULT_UP, along).normalize();
    const raised = along.clone().applyAxisAngle(worldAxis, 0.2);
    const sign = raised.y >= along.y ? 1 : -1;
    const axes = chain.map((bone) => {
      const parentQuat = bone.parent!.getWorldQuaternion(new THREE.Quaternion());
      return worldAxis.clone().applyQuaternion(parentQuat.invert());
    });
    return [{ bones: chain, rest: chain.map((bone) => bone.quaternion.clone()), axes, sign }];
  });
}

export function Gulls({ reducedMotion, onStatus, count = 4 }: { reducedMotion: boolean; onStatus: Status; count?: number }) {
  const source = useGLTF(CREATURES.gull, onStatus);
  const flock = useMemo(() => source ? Array.from({ length: count }, (_, index) => {
    const body = fitted(source, 2.4);
    return { body, wings: findWings(body), radius: 24 + index * 9, height: 13 + (index % 3) * 4, speed: 0.07 + index * 0.012, phase: index * 1.9 };
  }) : [], [source, count]);
  const clock = useRef(0);
  const quaternion = useMemo(() => new THREE.Quaternion(), []);
  useFrame((_, delta) => {
    if (document.hidden) return;
    if (!reducedMotion) clock.current += Math.min(delta, 0.05);
    const t = clock.current;
    flock.forEach((gull, index) => {
      const angle = gull.phase + t * gull.speed;
      gull.body.position.set(Math.cos(angle) * gull.radius * 1.15, gull.height + Math.sin(t * 0.6 + index) * 0.8, Math.sin(angle) * gull.radius * 0.95);
      // Face along the flight path and bank into the turn.
      const heading = headingOf(-Math.sin(angle) * 1.15, Math.cos(angle) * 0.95);
      gull.body.rotation.set(0, yawFor("gull", heading), -0.22, "YXZ");
      const flap = reducedMotion ? 0 : Math.sin(t * 5 + index) * (Math.sin(t * 0.4 + index * 2) > 0.2 ? 1 : 0.25);
      gull.wings.forEach((wing) => wing.bones.forEach((bone, depth) => {
        quaternion.setFromAxisAngle(wing.axes[depth], wing.sign * flap * (0.55 - depth * 0.1) * (depth === 0 ? 1 : 0.7));
        bone.quaternion.copy(quaternion).multiply(wing.rest[depth]);
      }));
    });
  });
  return <Bodies bodies={flock.map((gull) => gull.body)} />;
}

/** Pip waits at the edge of the path, turns to watch the traveller and hops now and then. */
export function PipPerch({ player, reducedMotion, onStatus, petKey }: {
  player: RefObject<THREE.Vector3>;
  reducedMotion: boolean;
  onStatus: Status;
  petKey: number;
}) {
  const source = useGLTF(MODEL.characters.pip, onStatus);
  const body = useMemo(() => source ? fitted(source, 1.15) : null, [source]);
  const state = useRef({ face: -Math.PI / 2, hop: 0, nextHop: 3, clock: 0 });
  const lastPetKey = useRef(petKey);
  useFrame((_, delta) => {
    if (!body || document.hidden) return;
    const dt = Math.min(delta, 0.05);
    const pip = state.current;
    if (lastPetKey.current !== petKey) {
      lastPetKey.current = petKey;
      if (!reducedMotion) {
        pip.hop = 0.001;
        pip.nextHop = 4;
      }
    }
    if (!reducedMotion) pip.clock += dt;
    const toX = player.current.x - PIP_PERCH.x;
    const toZ = player.current.z - PIP_PERCH.z;
    pip.face = turn(pip.face, headingOf(toX, toZ), dt, 4);
    const near = Math.hypot(toX, toZ) < 5;
    pip.nextHop -= reducedMotion ? 0 : dt * (near ? 2 : 1);
    if (pip.nextHop <= 0) {
      pip.hop = 0.001;
      pip.nextHop = 3 + Math.random() * 4;
    }
    let lift = 0;
    if (pip.hop > 0) {
      pip.hop += dt / 0.55;
      lift = Math.sin(Math.min(pip.hop, 1) * Math.PI) * 0.35;
      if (pip.hop >= 1) pip.hop = 0;
    }
    const breathe = 1 + Math.sin(pip.clock * 2.4) * 0.02;
    body.position.set(PIP_PERCH.x, islandHeight(PIP_PERCH.x, PIP_PERCH.z) + lift, PIP_PERCH.z);
    body.rotation.set(0, yawFor("pip", pip.face), Math.sin(pip.clock * 1.1) * 0.03, "YXZ");
    body.scale.set(1 / breathe, breathe, 1 / breathe);
  });
  return body ? <primitive object={body} dispose={null} /> : null;
}
