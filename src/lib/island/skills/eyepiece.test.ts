import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { advanceScope, axis, captureApproach, glassRadius, lens, travellerCoverage } from "./eyepiece";

test("a slow sky load can hold the close-up but cannot block an interrupted return", () => {
  let t = 0;
  for (let i = 0; i < 180; i++) t = advanceScope(t, true, 1 / 60, false);
  assert.equal(t, .43);
  assert.ok(advanceScope(t, true, 1 / 60, true) > t);
  for (let i = 0; i < 80; i++) t = advanceScope(t, false, 1 / 60, false);
  assert.equal(t, 0);
});

test("the approach and return run at the same speed across refresh rates", () => {
  for (const fps of [30, 60, 120]) {
    let t = 0;
    for (let i = 0; i < 1.9 * fps; i++) t = advanceScope(t, true, 1 / fps, true);
    assert.ok(Math.abs(t - .5) < 1e-10);
    for (let i = 0; i < 2 * fps; i++) t = advanceScope(t, true, 1 / fps, true);
    assert.equal(t, 1);
    for (let i = 0; i < 3 * fps; i++) t = advanceScope(t, false, 1 / fps, true);
    assert.equal(t, 0);
  }
});

test("the explorer only dissolves on the side the camera passes through", () => {
  const camera = new Vector3(6.9, 5, 8);
  const beside = new Vector3(6.9, .2, -6.5);
  const inFront = new Vector3(6.9, .2, lens.z);
  assert.equal(travellerCoverage(beside, camera, .25), 1);
  assert.equal(travellerCoverage(inFront, camera, 0), 1);
  assert.equal(travellerCoverage(inFront, camera, .25), 0);
});

test("the emerging sky tracks the projected glass even across an orientation change", () => {
  const camera = new PerspectiveCamera(55, 1, .1, 220);
  camera.position.set(6.9, 5, 8);
  camera.lookAt(6.9, 1.5, -6.5);
  const sample = captureApproach(camera);
  for (const [w, h] of [[1440, 900], [390, 844], [844, 390]]) {
    camera.aspect = w / h;
    for (const t of [.44, .5, .61, .74, .8]) {
      const diameter = sample(t, w, h);
      camera.updateMatrixWorld();
      const centre = lens.clone().project(camera);
      const rim = lens.clone().add(new Vector3(0, 0, glassRadius)).project(camera);
      assert.ok(Math.hypot(centre.x * w, centre.y * h) < .01);
      assert.ok(Math.abs(Math.abs(rim.x) * w - diameter) < .01);
      assert.ok(camera.getWorldDirection(new Vector3()).dot(axis) < -.99999);
      if (t === .8) assert.ok(Math.abs(diameter - .97 * Math.min(w, h)) < .01);
    }
  }
});

test("an approach from the opposite end of the tube retraces the same path without a camera flip", () => {
  const camera = new PerspectiveCamera(51, 1.6, .12, 220);
  camera.position.copy(lens).addScaledVector(axis, -8);
  camera.lookAt(6.9, 1.5, -6.5);
  const start = camera.clone();
  const sample = captureApproach(camera);
  const frames = [];
  for (let i = 0; i <= 100; i++) {
    const previous = camera.quaternion.clone();
    sample(i / 100, 1280, 800);
    assert.ok(previous.angleTo(camera.quaternion) < .3);
    frames.push(camera.clone());
  }
  for (let i = 100; i >= 0; i--) {
    sample(i / 100, 1280, 800);
    assert.ok(camera.position.equals(frames[i].position));
    assert.ok(camera.quaternion.equals(frames[i].quaternion));
  }
  assert.ok(camera.position.equals(start.position));
  assert.ok(camera.quaternion.equals(start.quaternion));
  assert.equal(camera.fov, start.fov);
  assert.equal(camera.near, start.near);
});
