import assert from "node:assert/strict";
import { test } from "node:test";
import { PerspectiveCamera, Vector3 } from "three";
import { DOCK, PIER_APPROACH, PIER_ROCK } from "./island-layout";
import { advancePier, capturePierShot, pierFrame, walkingFov } from "./pier-shot";

const start = new Vector3(PIER_APPROACH.x, DOCK.deckY, PIER_APPROACH.z);
const seat = new Vector3(PIER_ROCK.x, DOCK.deckY, PIER_ROCK.z);

test("the orbit and the step reverse to the original view from either side of the pier", () => {
  for (const side of [-1, 0, 1]) {
    const camera = new PerspectiveCamera(48, 1.6, .1, 220);
    camera.position.copy(start).add(new Vector3(7 * side, 4, 9));
    camera.lookAt(start.x, start.y + 1.85, start.z);
    const original = camera.clone();
    const sample = capturePierShot(camera, start);
    const frame = pierFrame();
    const frames = [];
    for (let i = 0; i <= 100; i++) {
      frame.progress = i / 100;
      sample(frame);
      assert.ok(camera.position.y > DOCK.deckY);
      assert.ok(camera.position.distanceTo(frame.position) >= 5);
      frames.push(camera.clone());
    }
    assert.ok(frame.position.equals(seat));
    assert.ok(camera.position.z < seat.z);
    assert.ok(camera.getWorldDirection(new Vector3()).y > .12);
    for (let i = 100; i >= 0; i--) {
      frame.progress = i / 100;
      sample(frame);
      assert.ok(camera.position.equals(frames[i].position));
      assert.ok(camera.quaternion.equals(frames[i].quaternion));
    }
    assert.ok(frame.position.equals(start));
    assert.ok(camera.position.equals(original.position));
    assert.ok(camera.quaternion.equals(original.quaternion));
    assert.equal(camera.fov, original.fov);
  }
});

test("the tilt keeps both the moon and seated traveller in frame across orientation changes", () => {
  const camera = new PerspectiveCamera();
  camera.position.set(0, 5, 40);
  const frame = pierFrame();
  const sample = capturePierShot(camera, start);
  frame.progress = 1;
  for (const aspect of [16 / 9, 390 / 844, .28, 4 / 3]) {
    camera.aspect = aspect;
    sample(frame);
    camera.updateMatrixWorld();
    const moon = new Vector3(.155, .242, 1).multiplyScalar(150).add(camera.position).project(camera);
    const head = seat.clone().add(new Vector3(0, 1.26, 0)).project(camera);
    assert.ok(moon.x > -.85 && moon.x < 0 && Math.abs(moon.y) < .65);
    assert.ok(head.x > 0 && head.x < .7 && head.y < 0 && head.y > -.65);
  }
});

test("standing after a rotation returns to the new walking field of view without a zoom jump", () => {
  for (const [from, to] of [[16 / 9, 390 / 844], [390 / 844, 16 / 9]]) {
    const camera = new PerspectiveCamera(walkingFov(from) + 1.5, from);
    camera.position.copy(start).add(new Vector3(0, 4, 9));
    const sample = capturePierShot(camera, start);
    const frame = pierFrame();
    frame.progress = 1;
    sample(frame);
    camera.aspect = to;
    sample(frame);
    frame.progress = .005;
    sample(frame);
    const before = camera.fov;
    frame.progress = 0;
    sample(frame);
    assert.ok(Math.abs(before - camera.fov) < .001);
    assert.equal(camera.fov, walkingFov(to) + 1.5);
  }
});

test("a partial orbit rewinds immediately and Calm reaches both endpoints in one frame", () => {
  for (const fps of [30, 60, 120]) {
    let t = 0;
    for (let i = 0; i < fps * 2.6; i++) t = advancePier(t, "entering", 1 / fps, false);
    assert.ok(Math.abs(t - .5) < 1e-10);
    for (let i = 0; i < fps * 2; i++) t = advancePier(t, "leaving", 1 / fps, false);
    assert.ok(t < 1e-10);
  }
  assert.equal(advancePier(0, "entering", 0, true), 1);
  assert.equal(advancePier(1, "leaving", 0, true), 0);
});
