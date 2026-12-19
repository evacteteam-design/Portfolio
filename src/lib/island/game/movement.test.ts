import assert from "node:assert/strict";
import { test } from "node:test";
import { glideAxis, shortestTurn, stickAmount } from "./movement";

test("a walk, direction reversal and stop travel the same distance at different frame rates", () => {
  function travel(fps: number) {
    let v = 0, x = 0;
    for (const speed of [3, -5, 0]) {
      for (let i = 0; i < fps; i++) {
        const step = glideAxis(v, speed, 1 / fps, speed ? 16 : 22);
        x += step.distance;
        v = step.velocity;
      }
    }
    assert.ok(Math.abs(v) < .001);
    return x;
  }
  for (const fps of [30, 60, 90, 144]) assert.ok(Math.abs(travel(fps) - travel(120)) < 1e-9);
});

test("stick ignores thumb jitter and preserves slow movement", () => {
  assert.equal(stickAmount(.11), 0);
  assert.ok(stickAmount(.3) > 0 && stickAmount(.3) < stickAmount(.7));
  assert.equal(stickAmount(2), 1);
});

test("orbit follows the short arc across the angle seam", () => {
  assert.ok(Math.abs(shortestTurn(2 * Math.PI - .2) + .2) < 1e-9);
});
