import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { FORWARD, angleDelta, headingOf, yawFor, type Creature } from "./creature-orientation";

test("a model rotated by yawFor ends up facing the requested heading", () => {
  for (const creature of Object.keys(FORWARD) as Creature[]) {
    for (const heading of [0, 1, -2, Math.PI]) {
      const front = new THREE.Vector3(Math.sin(FORWARD[creature]), 0, Math.cos(FORWARD[creature]));
      front.applyAxisAngle(THREE.Object3D.DEFAULT_UP, yawFor(creature, heading));
      assert.ok(Math.abs(angleDelta(headingOf(front.x, front.z), heading)) < 1e-9, `${creature} at ${heading}`);
    }
  }
});

test("a body flying around a circle faces along its path", () => {
  // Counter-clockwise in (x, z): the velocity is (-sin a, cos a), so the heading must be -a.
  for (const a of [0, 0.7, 2.4, -1.1]) assert.ok(Math.abs(angleDelta(headingOf(-Math.sin(a), Math.cos(a)), -a)) < 1e-9);
});
