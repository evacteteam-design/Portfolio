"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FLIGHT, ORBIT_RADIUS, EARTH_RADIUS } from "@/lib/pip/constants";
import { flight, input } from "@/lib/pip/state";
import { shared } from "@/lib/pip/toon";
import { session } from "@/lib/pip/topicState";
import { getView } from "@/lib/pip/view";
import { angleBetween, getWorld, tangentToward } from "@/lib/pip/world";

const AXIS = new THREE.Vector3();
const ROT = new THREE.Quaternion();
const DESIRED = new THREE.Vector3();
const LOOK = new THREE.Vector3();
const RIGHT = new THREE.Vector3();
const CAM_UP = new THREE.Vector3(0, 1, 0);

interface Props {
  /** Pixels of the viewport covered by UI on the right, so Pip stays centered in the free area. */
  rightInset?: number;
}

/** Flies Pip around the low-orbit shell and drives the smooth follow camera. */
export function FlightController({ rightInset = 0 }: Props) {
  const { camera, size } = useThree();
  const started = useRef(false);
  useEffect(() => {
    const { dir, front } = getWorld().start;
    flight.pos.copy(dir).multiplyScalar(ORBIT_RADIUS);
    flight.up.copy(dir);
    flight.fwd.copy(front);
    flight.vel.set(0, 0, 0);
  }, []);

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const t = state.clock.elapsedTime;
    const keys = input.keys;
    const rm = flight.reducedMotion;

    shared.uTime.value = rm ? 0 : t;
    shared.uInvRes.value.set(2 / size.width, 2 / size.height);

    let turn = (keys.has("a") || keys.has("arrowleft") ? 1 : 0) - (keys.has("d") || keys.has("arrowright") ? 1 : 0);
    let thrust = (keys.has("w") || keys.has("arrowup") ? 1 : 0) - (keys.has("s") || keys.has("arrowdown") ? 0.55 : 0);

    // Holding the sky steers toward the pointer, like a joystick centered on the screen.
    if (input.pointerDown) {
      const nx = (input.pointerX - size.width / 2) / (size.width * 0.3);
      const ny = (size.height * 0.55 - input.pointerY) / (size.height * 0.3);
      if (Math.hypot(nx, ny) > 0.08) {
        turn += -Math.max(-1, Math.min(1, nx));
        thrust += Math.max(-0.55, Math.min(1, 0.45 + ny * 0.7));
      }
    }
    turn = Math.max(-1, Math.min(1, turn));
    thrust = Math.max(-0.55, Math.min(1, thrust));

    // Autopilot: after an answer Pip flies to the buildings it mentions, until the visitor steers.
    const manual = Math.abs(turn) > 0.05 || Math.abs(thrust) > 0.05;
    if (manual) session.route.length = 0;
    if (!manual && session.started && session.route.length) {
      const target = getWorld().placements.find((placement) => placement.topic.id === session.route[0]);
      if (!target) {
        session.route.shift();
      } else {
        const ground = angleBetween(target.dir, flight.up) * EARTH_RADIUS;
        if (ground < (target.isHub ? 10 : 7)) {
          session.route.shift();
        } else {
          const to = tangentToward(flight.up, target.dir);
          const left = AXIS.crossVectors(flight.up, flight.fwd).normalize();
          const bearing = Math.atan2(to.dot(left), to.dot(flight.fwd));
          turn = Math.max(-1, Math.min(1, bearing * 2.4));
          thrust = Math.abs(bearing) > 1.2 ? 0.3 : Math.max(0.3, Math.min(0.9, ground / 28));
        }
      }
    }

    const boosting = (keys.has("shift") || input.boostHeld) && thrust > 0.05;
    flight.boost += ((boosting ? 1 : 0) - flight.boost) * (1 - Math.exp(-dt * 3.2));
    flight.turn += (turn - flight.turn) * (1 - Math.exp(-dt * 7));
    flight.thrust += (thrust - flight.thrust) * (1 - Math.exp(-dt * 8));

    // Heading: steering rotates the forward vector around the local up axis.
    flight.fwd.applyAxisAngle(flight.up, flight.turn * FLIGHT.turnRate * dt * (0.6 + 0.4 * Math.min(1, flight.speed / 8 + 0.4)));

    // Velocity along the heading is driven by thrust; sideways velocity is gripped away.
    const boostScale = 1 + (FLIGHT.boostMultiplier - 1) * flight.boost;
    const forward = flight.vel.dot(flight.fwd);
    const lateral = AXIS.copy(flight.vel).addScaledVector(flight.fwd, -forward);
    const previous = DESIRED.copy(flight.vel);
    let nextForward = forward + flight.thrust * FLIGHT.accel * boostScale * dt;
    nextForward *= Math.exp(-FLIGHT.drag * dt);
    nextForward = Math.max(-6, Math.min(FLIGHT.cruiseSpeed * boostScale, nextForward));
    lateral.multiplyScalar(Math.exp(-FLIGHT.grip * dt));
    flight.vel.copy(lateral).addScaledVector(flight.fwd, nextForward);
    flight.accel.copy(flight.vel).sub(previous).divideScalar(Math.max(dt, 1e-3));
    flight.speed = flight.vel.length();

    // Move along the sphere: rotate position, heading and velocity together about the orbit axis.
    if (flight.speed > 1e-4) {
      AXIS.crossVectors(flight.pos, flight.vel);
      if (AXIS.lengthSq() > 1e-10) {
        AXIS.normalize();
        ROT.setFromAxisAngle(AXIS, (flight.speed * dt) / ORBIT_RADIUS);
        flight.pos.applyQuaternion(ROT);
        flight.fwd.applyQuaternion(ROT);
        flight.vel.applyQuaternion(ROT);
      }
    }
    const hover = rm ? 0 : Math.sin(t * 0.6) * 0.25;
    flight.pos.setLength(ORBIT_RADIUS + hover);
    flight.up.copy(flight.pos).normalize();
    flight.fwd.addScaledVector(flight.up, -flight.fwd.dot(flight.up)).normalize();
    flight.vel.addScaledVector(flight.up, -flight.vel.dot(flight.up));

    // Camera: smooth follow by default, with a few fixed-framing presets.
    const zoom = input.zoom;
    RIGHT.crossVectors(flight.fwd, flight.up).normalize();
    const preset = getView().camera;
    // Narrow portrait screens need the camera further back to keep the wings in frame.
    const aspect = size.width / Math.max(1, size.height);
    const portraitPull = aspect < 1 ? 1 + (1 - aspect) * 0.95 : 1;
    let distance = (10.5 / Math.pow(zoom, 0.9)) * (1 - 0.06 * flight.boost) * portraitPull;
    let height = (3.7 / Math.pow(zoom, 0.75)) * (1 - 0.04 * flight.boost) * portraitPull;
    let lookAhead = 5.5;
    let lookUp = 1.2;
    let side = 0;
    let rate = (rm ? 8 : 4.2) + 5 * flight.boost;
    if (preset === "hero") {
      distance = -8.5 / Math.pow(zoom, 0.8);
      height = 3.6 / Math.pow(zoom, 0.5);
      side = -2.8;
      lookAhead = 0;
      lookUp = 0.2;
      rate = 2.6;
    } else if (preset === "overEarth") {
      distance = 24 / Math.pow(zoom, 0.7);
      height = 58 / Math.pow(zoom, 0.7);
      lookAhead = 0;
      lookUp = 0;
      rate = 2.4;
    } else if (preset === "nightSide") {
      distance = 15 / Math.pow(zoom, 0.8);
      height = 2.4 / Math.pow(zoom, 0.5);
      lookAhead = 16;
      lookUp = -9;
      rate = 2.8;
    }
    const camUp: THREE.Vector3 = flight.up;
    // Shift the view so Pip sits in the middle of the area not covered by the chat dock.
    const insetShift = (rightInset / Math.max(1, size.width)) * 0.5 * Math.abs(distance || 9) * 0.9;
    DESIRED.copy(flight.pos)
      .addScaledVector(flight.up, height)
      .addScaledVector(flight.fwd, -distance)
      .addScaledVector(RIGHT, insetShift + side)
      // Lead the camera by most of its expected lag so Pip stays framed at boost speed.
      .addScaledVector(flight.vel, preset === "follow" ? 0.6 / rate : 0);
    const first = !started.current;
    started.current = true;
    camera.position.lerp(DESIRED, first ? 1 : 1 - Math.exp(-dt * rate));
    CAM_UP.lerp(camUp, first ? 1 : 1 - Math.exp(-dt * 3.5)).normalize();
    camera.up.copy(CAM_UP);
    LOOK.copy(flight.pos)
      .addScaledVector(flight.fwd, lookAhead)
      .addScaledVector(flight.up, lookUp)
      .addScaledVector(RIGHT, insetShift);
    camera.lookAt(LOOK);

    const perspective = camera as THREE.PerspectiveCamera;
    const targetFov = 50 + (rm ? 0 : 13) * flight.boost;
    if (Math.abs(perspective.fov - targetFov) > 0.01) {
      perspective.fov += (targetFov - perspective.fov) * (1 - Math.exp(-dt * 4));
      perspective.updateProjectionMatrix();
    }
  }, -2);

  return null;
}
