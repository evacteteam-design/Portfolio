"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { flight } from "@/lib/pip/state";
import { particles } from "@/lib/pip/particles";
import { outlineMaterial } from "@/lib/pip/toon";
import {
  BendyTube,
  createEyeMaterial,
  createFlameMaterial,
  createGeometries,
  createMaterials,
  createMouthMaterial,
} from "./pipParts";

const ANTENNA_POINTS = 9;
const PUFF_PINK = new THREE.Color("#ff8cc4");
const PUFF_BLUE = new THREE.Color("#8fd0ff");
const PUFF_WHITE = new THREE.Color("#fff2d6");
const SPARKLE = new THREE.Color("#ffd9f0");

interface Spring {
  x: number;
  v: number;
}

function stepSpring(s: Spring, target: number, stiffness: number, damping: number, dt: number) {
  s.v += ((target - s.x) * stiffness - s.v * damping) * dt;
  s.x += s.v * dt;
  return s.x;
}

function damp(current: number, target: number, rate: number, dt: number) {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

function wrapAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/** Ink outline hull sharing the geometry of a toon mesh. */
function Hull({ geometry, px = 2.6 }: { geometry: THREE.BufferGeometry; px?: number }) {
  return <mesh geometry={geometry} material={outlineMaterial(px)} />;
}

export function Pip() {
  const { camera } = useThree();
  const materials = useMemo(() => createMaterials(), []);
  const geometries = useMemo(() => createGeometries(), []);
  const eyeMaterial = useMemo(() => createEyeMaterial(), []);
  const mouthMaterial = useMemo(() => createMouthMaterial(), []);
  const flameMaterial = useMemo(() => createFlameMaterial(), []);
  const antenna = useMemo(
    () => new BendyTube(ANTENNA_POINTS, 8, (t) => 0.075 - 0.03 * t),
    [],
  );

  const root = useRef<THREE.Group>(null);
  const tilt = useRef<THREE.Group>(null);
  const face = useRef<THREE.Group>(null);
  const squash = useRef<THREE.Group>(null);
  const eyeGroup = useRef<THREE.Group>(null);
  const bulb = useRef<THREE.Mesh>(null);
  const wingL = useRef<THREE.Group>(null);
  const wingR = useRef<THREE.Group>(null);
  const gimbalL = useRef<THREE.Group>(null);
  const gimbalR = useRef<THREE.Group>(null);
  const flameL = useRef<THREE.Mesh>(null);
  const flameR = useRef<THREE.Mesh>(null);
  const mouth = useRef<THREE.Mesh>(null);

  const anim = useRef({
    yaw: Math.PI * 0.9,
    roll: 0,
    pitch: 0,
    stretch: { x: 0, v: 0 } as Spring,
    bob: { x: 0, v: 0 } as Spring,
    tip: new THREE.Vector3(),
    tipVel: new THREE.Vector3(),
    look: new THREE.Vector2(),
    lookVel: new THREE.Vector2(),
    blinkTimer: 2.2,
    blink: 0,
    blinkPhase: -1,
    doubleBlink: false,
    saccade: new THREE.Vector2(),
    saccadeTimer: 0.8,
    happy: 0,
    pupil: 1,
    wingSweep: 0.3,
    wingFlap: 0,
    emitAcc: 0,
    prevBoost: 0,
    greetPrev: 0,
    mouthOpen: 0,
    points: Array.from({ length: ANTENNA_POINTS }, () => new THREE.Vector3()),
  });

  const tmp = useMemo(
    () => ({
      frame: new THREE.Matrix4(),
      left: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      v1: new THREE.Vector3(),
      v2: new THREE.Vector3(),
      v3: new THREE.Vector3(),
      eyeWorld: new THREE.Vector3(),
      local: new THREE.Vector3(),
      exhaust: new THREE.Vector3(),
      down: new THREE.Vector3(0, -1, 0),
      quat2: new THREE.Quaternion(),
    }),
    [],
  );

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as { __pipAnim?: unknown }).__pipAnim = anim.current;
    return () => {
      delete (window as unknown as { __pipAnim?: unknown }).__pipAnim;
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
      Object.values(geometries).forEach((g) => g.dispose());
      antenna.geometry.dispose();
      eyeMaterial.dispose();
      mouthMaterial.dispose();
      flameMaterial.dispose();
    };
  }, [materials, geometries, antenna, eyeMaterial, mouthMaterial, flameMaterial]);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = state.clock.elapsedTime;
    const a = anim.current;
    const rm = flight.reducedMotion;
    if (!root.current || !tilt.current || !face.current || !squash.current) return;

    // Frame: X is Pip's left, Y up, Z the travel direction.
    tmp.left.crossVectors(flight.up, flight.fwd).normalize();
    tmp.frame.makeBasis(tmp.left, flight.up, flight.fwd);
    root.current.quaternion.setFromRotationMatrix(tmp.frame);
    root.current.position.copy(flight.pos);

    const speedNorm = Math.min(1, flight.speed / 22);
    const boost = flight.boost;

    // Facing: Pip shows its face to the camera when drifting and turns to dive forward on boost.
    // The camera's bearing in Pip's travel frame is kept on one side of the half-turn so the face never flips sides.
    tmp.v1.subVectors(camera.position, flight.pos);
    tmp.v1.addScaledVector(flight.up, -tmp.v1.dot(flight.up));
    let camBearing = Math.PI;
    if (tmp.v1.lengthSq() > 1e-4) {
      camBearing = Math.atan2(tmp.v1.dot(tmp.left), tmp.v1.dot(flight.fwd));
      if (Math.abs(camBearing) > Math.PI * 0.85 && camBearing < 0) camBearing += Math.PI * 2;
    }
    // Facing: while moving Pip faces its travel direction (we see its back); once it slows to a stop it turns to face the camera.
    const g = Math.min(1, Math.max(0, (flight.speed - 1.5) / 5.5));
    const moving = g * g * (3 - 2 * g);
    let yawTarget = camBearing * (1 - moving) + flight.turn * 0.25 * moving;

    // Look target: a nearby star, otherwise the camera, leaning toward the travel direction when fast.
    tmp.eyeWorld.set(0, 0.1, 0.8);
    squash.current.localToWorld(tmp.eyeWorld);
    const lookStrength = flight.lookTarget ? 1 : 0;
    if (flight.lookTarget) {
      tmp.v1.subVectors(flight.lookTarget, flight.pos);
      tmp.v2.copy(tmp.v1).addScaledVector(flight.up, -tmp.v1.dot(flight.up));
      if (tmp.v2.lengthSq() > 1e-4) {
        tmp.v2.normalize();
        const targetYaw = Math.atan2(tmp.v2.dot(tmp.left), tmp.v2.dot(flight.fwd));
        yawTarget += wrapAngle(targetYaw - yawTarget) * 0.12 * (1 - moving);
      }
    }
    // Idle Pip turns fully to the camera; moving Pip can turn all the way to face forward.
    yawTarget = camBearing + wrapAngle(yawTarget - camBearing);
    a.yaw += wrapAngle(yawTarget - a.yaw) * (1 - Math.exp(-dt * 4.5));

    const turnRoll = -flight.turn * 0.42;
    a.roll = damp(a.roll, turnRoll, 6, dt);
    a.pitch = damp(a.pitch, flight.thrust * 0.12 + boost * 0.18, 5, dt);
    tilt.current.rotation.set(a.pitch, 0, a.roll);
    face.current.rotation.y = a.yaw;

    // Squash and stretch: an underdamped spring makes boost snap out and rebound on release.
    const boostEdge = boost - a.prevBoost;
    a.prevBoost = boost;
    stepSpring(a.stretch, boost * 0.32 + flight.thrust * 0.05, 120, 9, dt);
    if (boostEdge > 0.03) a.stretch.v += boostEdge * 20;
    if (flight.bounce > 0) {
      a.bob.v += 14 * dt * (flight.bounce > 0.4 ? 1 : 0);
      flight.bounce = Math.max(0, flight.bounce - dt);
    }
    stepSpring(a.bob, 0, 90, 7, dt);
    const nod = flight.talk > 0 ? Math.sin(t * 9) * 0.025 * flight.talk : 0;
    const stretchZ = 1 + a.stretch.x + a.bob.x * 0.15;
    const squeeze = 1 - a.stretch.x * 0.4 - a.bob.x * 0.08 + nod;
    squash.current.scale.set(squeeze, squeeze, stretchZ);
    const hover = rm ? 0 : Math.sin(t * 1.7) * 0.07;
    squash.current.position.set(0, hover + a.bob.x * 0.12, 0);

    // Eyes: blink, double blink, saccades, gaze toward the target.
    a.blinkTimer -= dt;
    if (a.blinkTimer <= 0 && a.blinkPhase < 0) {
      a.blinkPhase = 0;
      a.doubleBlink = Math.random() < 0.22;
    }
    if (a.blinkPhase >= 0) {
      a.blinkPhase += dt * 9;
      a.blink = Math.sin(Math.min(1, a.blinkPhase) * Math.PI);
      if (a.blinkPhase >= 1) {
        a.blinkPhase = -1;
        a.blink = 0;
        a.blinkTimer = a.doubleBlink ? 0.12 : 2 + Math.random() * 3.5;
        a.doubleBlink = false;
      }
    }
    a.saccadeTimer -= dt;
    if (a.saccadeTimer <= 0) {
      a.saccadeTimer = 0.6 + Math.random() * 1.8;
      a.saccade.set((Math.random() - 0.5) * 0.18, (Math.random() - 0.5) * 0.12);
    }
    tmp.v3.copy(flight.lookTarget ?? camera.position);
    tmp.local.subVectors(tmp.v3, tmp.eyeWorld);
    squash.current.getWorldQuaternion(tmp.q);
    tmp.q.invert();
    tmp.local.applyQuaternion(tmp.q).normalize();
    if (!flight.lookTarget) {
      tmp.v1.copy(flight.vel).normalize().applyQuaternion(tmp.q);
      tmp.local.lerp(tmp.v1, Math.min(0.75, boost * 0.8 + speedNorm * 0.25));
    }
    const lookX = Math.max(-1, Math.min(1, tmp.local.x * 1.15)) * (lookStrength ? 1 : 0.75) + a.saccade.x;
    const lookY = Math.max(-1, Math.min(1, tmp.local.y * 1.15 + 0.05)) * (lookStrength ? 1 : 0.75) + a.saccade.y;
    a.lookVel.x += ((lookX - a.look.x) * 160 - a.lookVel.x * 16) * dt;
    a.lookVel.y += ((lookY - a.look.y) * 160 - a.lookVel.y * 16) * dt;
    a.look.x += a.lookVel.x * dt;
    a.look.y += a.lookVel.y * dt;

    a.happy = damp(a.happy, flight.greet > 0 ? 0.62 : 0, 9, dt);
    a.pupil = damp(a.pupil, 1 + flight.talk * 0.12 + (flight.greet > 0 ? 0.25 : 0) - boost * 0.25, 8, dt);
    if (flight.greet > 0) flight.greet = Math.max(0, flight.greet - dt);
    const eyeUniforms = eyeMaterial.uniforms;
    eyeUniforms.uLook.value.set(a.look.x, a.look.y);
    eyeUniforms.uBlink.value = Math.min(1, a.blink + boost * 0.18);
    eyeUniforms.uHappy.value = a.happy;
    eyeUniforms.uPupil.value = a.pupil;

    // Mouth: a small smile that opens in syllables while talking.
    const syllable = flight.talk > 0.02 ? (0.35 + 0.65 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3 + 1.1))) * flight.talk : 0;
    a.mouthOpen = damp(a.mouthOpen, syllable, 18, dt);
    mouthMaterial.uniforms.uOpen.value = a.mouthOpen;

    // Wings sweep back on boost, flutter when talking or greeting.
    const flutter = (flight.talk > 0.05 || flight.greet > 0 ? 0.12 : 0.03) * (rm ? 0.2 : 1);
    a.wingSweep = damp(a.wingSweep, 0.28 + boost * 0.95, 6, dt);
    a.wingFlap = Math.sin(t * (flight.greet > 0 ? 18 : 7)) * flutter;
    if (wingL.current) {
      wingL.current.rotation.set(0, a.wingSweep, a.wingFlap - a.roll * 0.25);
    }
    if (wingR.current) {
      wingR.current.rotation.set(0, a.wingSweep, a.wingFlap + a.roll * 0.25);
    }

    // Antenna: a damped spring reacts to acceleration, so it lags, whips back and settles with a wobble.
    tmp.v1.copy(flight.accel).applyQuaternion(root.current.quaternion.clone().invert());
    tmp.v1.multiplyScalar(-0.018);
    tmp.v1.y += rm ? 0 : Math.sin(t * 1.3) * 0.05;
    tmp.v1.x += rm ? 0 : Math.cos(t * 0.9) * 0.04;
    tmp.v1.z += -boost * 0.35;
    tmp.v1.addScaledVector(tmp.exhaust.set(0, 0, 1), flight.talk * Math.sin(t * 11) * 0.06);
    a.tipVel.addScaledVector(tmp.v2.subVectors(tmp.v1, a.tip), 70 * dt).multiplyScalar(Math.exp(-dt * 5.5));
    a.tip.addScaledVector(a.tipVel, dt);
    a.tip.clampLength(0, 0.85);
    for (let i = 0; i < ANTENNA_POINTS; i++) {
      const u = i / (ANTENNA_POINTS - 1);
      a.points[i].set(a.tip.x * u * u, 0.78 + 0.68 * u - Math.abs(a.tip.length()) * 0.1 * u * u + a.tip.y * u * u, -0.12 + a.tip.z * u * u);
    }
    antenna.update(a.points);
    if (bulb.current) {
      const tip = a.points[ANTENNA_POINTS - 1];
      bulb.current.position.set(tip.x, tip.y + 0.05, tip.z);
      const pulse = 0.82 + 0.18 * Math.sin(t * 3.2) + flight.talk * 0.35 + (flight.greet > 0 ? 0.3 : 0);
      bulb.current.scale.setScalar(0.12 * pulse);
    }

    // Nav lights blink out of phase.
    const blinkOn = (phase: number) => (Math.sin(t * 4 + phase) > 0.3 ? 1 : 0.3);
    materials.lightRed.uniforms.uEmit.value.setRGB(2.2 * blinkOn(0), 0.2, 0.3);
    materials.lightGreen.uniforms.uEmit.value.setRGB(0.2, 2.2 * blinkOn(Math.PI), 1.1);

    // Thrusters gimbal opposite to the intended acceleration and spit toon puffs.
    tmp.v2.copy(flight.accel).multiplyScalar(0.5).addScaledVector(flight.fwd, Math.max(0, flight.thrust) * 24 * (1 + 1.6 * boost));
    tmp.v2.applyQuaternion(squash.current.getWorldQuaternion(tmp.quat2).invert());
    const accelMag = Math.min(1, tmp.v2.length() / 24);
    tmp.exhaust.copy(tmp.v2).multiplyScalar(-1);
    if (tmp.exhaust.lengthSq() > 1e-4) tmp.exhaust.normalize();
    tmp.exhaust.multiplyScalar(Math.min(1, accelMag * 1.6)).addScaledVector(tmp.down, 1 - Math.min(1, accelMag * 1.2));
    tmp.exhaust.normalize();
    const flameLen = 0.5 + accelMag * 0.7 + boost * 0.7;
    for (const [gimbal, flame] of [
      [gimbalL.current, flameL.current],
      [gimbalR.current, flameR.current],
    ] as const) {
      if (!gimbal || !flame) continue;
      tmp.quat2.setFromUnitVectors(tmp.down, tmp.exhaust);
      gimbal.quaternion.slerp(tmp.quat2, 1 - Math.exp(-dt * 12));
      const flicker = rm ? 1 : 0.88 + Math.random() * 0.24;
      flame.scale.set(1 + boost * 0.4, flameLen * flicker, 1 + boost * 0.4);
    }
    flameMaterial.uniforms.uPower.value = accelMag + boost;

    // Emit exhaust puffs from both nozzles.
    a.emitAcc += dt * (6 + accelMag * 16 + boost * 14);
    while (a.emitAcc >= 1) {
      a.emitAcc -= 1;
      for (const gimbal of [gimbalL.current, gimbalR.current]) {
        if (!gimbal) continue;
        gimbal.getWorldPosition(tmp.v1);
        tmp.v2.copy(tmp.exhaust).applyQuaternion(squash.current.getWorldQuaternion(tmp.quat2));
        const speed = 4 + accelMag * 9 + boost * 9;
        const color = Math.random() < 0.5 ? PUFF_PINK : Math.random() < 0.5 ? PUFF_BLUE : PUFF_WHITE;
        tmp.v1.addScaledVector(tmp.v2, 0.5);
        particles.emit(
          tmp.v1.x, tmp.v1.y, tmp.v1.z,
          flight.vel.x * 0.55 + tmp.v2.x * speed + (Math.random() - 0.5) * 1.5,
          flight.vel.y * 0.55 + tmp.v2.y * speed + (Math.random() - 0.5) * 1.5,
          flight.vel.z * 0.55 + tmp.v2.z * speed + (Math.random() - 0.5) * 1.5,
          0.5 + Math.random() * 0.5, 0.5 + Math.random() * 0.5 + boost * 0.4, color,
        );
      }
    }
    if (!rm && Math.random() < dt * (1.5 + flight.talk * 6)) {
      const tip = a.points[ANTENNA_POINTS - 1];
      tmp.v1.set(tip.x, tip.y + 0.05, tip.z);
      squash.current.localToWorld(tmp.v1);
      particles.emit(
        tmp.v1.x, tmp.v1.y, tmp.v1.z,
        (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2, (Math.random() - 0.5) * 1.2,
        0.9, 0.55, SPARKLE, 1,
      );
    }
    // Greeting sparkle burst when a greet starts.
    if (flight.greet > a.greetPrev + 0.2) {
      squash.current.getWorldPosition(tmp.v1);
      particles.burst(tmp.v1, 14, 6, SPARKLE);
    }
    a.greetPrev = flight.greet;
  });

  const { body, eye, socket, arm, nozzle, lamp, panel, flame, mouth: mouthGeometry } = geometries;

  return (
    <group ref={root}>
      <group ref={tilt}>
        <group ref={face}>
          <group ref={squash}>
            {/* Body */}
            <group scale={[1, 0.9, 0.95]}>
              <mesh geometry={body} material={materials.body} />
              <Hull geometry={body} px={3} />
            </group>

            {/* Eye lens with socket ring */}
            <group ref={eyeGroup} position={[0, 0.1, 0.64]}>
              <group scale={[0.6, 0.6, 0.46]}>
                <mesh geometry={eye} material={eyeMaterial} />
                <Hull geometry={eye} px={2.2} />
              </group>
              <group scale={0.64} position={[0, 0, -0.02]}>
                <mesh geometry={socket} material={materials.metal} />
                <mesh geometry={socket} material={outlineMaterial(2)} />
              </group>
            </group>
            <mesh ref={mouth} geometry={mouthGeometry} material={mouthMaterial} position={[0, -0.62, 0.71]} rotation={[0.78, 0, 0]} scale={1.25} />

            {/* Antenna */}
            <mesh geometry={antenna.geometry} material={materials.antenna} frustumCulled={false} />
            <mesh geometry={antenna.geometry} material={outlineMaterial(1.3)} frustumCulled={false} />
            <mesh ref={bulb} geometry={lamp} material={materials.bulb} scale={0.12} frustumCulled={false}>
              <mesh geometry={lamp} material={outlineMaterial(2)} />
            </mesh>

            {/* Solar wings */}
            <group ref={wingL} position={[0.92, 0.02, -0.02]}>
              <mesh geometry={arm} material={materials.metal} />
              <group position={[0.4, 0, 0]}>
                <mesh geometry={panel} material={materials.panel} />
                <Hull geometry={panel} px={2.4} />
                <mesh geometry={lamp} material={materials.lightRed} position={[0.88, 0, 0]} scale={0.07} />
              </group>
            </group>
            <group ref={wingR} position={[-0.92, 0.02, -0.02]} scale={[-1, 1, 1]}>
              <mesh geometry={arm} material={materials.metal} />
              <group position={[0.4, 0, 0]}>
                <mesh geometry={panel} material={materials.panel} />
                <Hull geometry={panel} px={2.4} />
                <mesh geometry={lamp} material={materials.lightGreen} position={[0.88, 0, 0]} scale={0.07} />
              </group>
            </group>

            {/* Thrusters */}
            {([
              [0.62, gimbalL, flameL],
              [-0.62, gimbalR, flameR],
            ] as const).map(([x, gimbalRef, flameRef]) => (
              <group key={x} position={[x, -0.68, -0.12]}>
                <mesh geometry={nozzle} material={materials.nozzle} position={[0, 0.02, 0]} />
                <Hull geometry={nozzle} px={2} />
                <group ref={gimbalRef} position={[0, -0.12, 0]}>
                  <mesh ref={flameRef} geometry={flame} material={flameMaterial} />
                </group>
              </group>
            ))}
          </group>
        </group>
      </group>
    </group>
  );
}

