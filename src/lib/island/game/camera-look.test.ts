import assert from "node:assert/strict";
import { test } from "node:test";

const { cameraLookStep } =
  await import(new URL("./camera-look.ts", import.meta.url).href) as typeof import("./camera-look");

test("mouse movement is spread across frames without changing the final turn", () => {
  let pending = 160;
  const first = cameraLookStep(pending, 1 / 60, false);
  assert.ok(first > 0 && first < 64);
  for (let frame = 0; frame < 60; frame++) pending -= cameraLookStep(pending, 1 / 60, false);
  assert.equal(pending, 0);
});

test("smoothing is consistent across frame rates and reduced motion remains immediate", () => {
  const after = (fps: number) => {
    let pending = -120;
    for (let frame = 0; frame < fps / 10; frame++) pending -= cameraLookStep(pending, 1 / fps, false);
    return pending;
  };
  assert.ok(Math.abs(after(30) - after(60)) < 1e-10);
  assert.ok(Math.abs(after(120) - after(60)) < 1e-10);
  assert.equal(cameraLookStep(-120, 1 / 60, true), -120);
});
