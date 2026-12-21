import { flightPoint } from "./flight";
import test from "node:test";
import assert from "node:assert/strict";
import { camera, landscape, portrait, tallRatio } from "./frame";
import { lens, screen, telescopeShot } from "./camera";

test("the telescope stays aligned to the glass and reverses to the original island camera", () => {
  for (const [w, h] of [[320, 568], [390, 844], [844, 390], [1280, 720], [2560, 1080]]) {
    const start = lens(6, w, h, 4, false, [773, 292]);
    const frames = Array.from({ length: 101 }, (_, i) => telescopeShot(start, w, h, i / 100));
    assert.deepEqual(frames[0].camera, start);
    for (const [i, frame] of frames.entries()) {
      const [x, y] = screen(frame.camera, [736, 199]);
      assert.ok(Math.hypot(x - frame.center.x, y - frame.center.y) < 1e-6);
      if (i > 0) assert.ok(frame.diameter >= frames[i - 1].diameter);
      if (i >= 46) assert.ok(Math.hypot(x - w / 2, y - h / 2) < 1e-6);
    }
    for (let i = 100; i >= 0; i--) assert.deepEqual(telescopeShot(start, w, h, i / 100), frames[i]);
  }
});

test("the wave, landing and boat hull remain visible throughout the arrival", () => {
  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [600, 800],
    [768, 1024],
    [820, 820],
    [1024, 900],
    [1440, 900],
    [1920, 1080],
    [2560, 1080],
    [844, 390],
  ]) {
    const tall = width / height < tallRatio;
    const art = tall ? portrait : landscape;
    const [fx, fy] = art.feet,
      [bx, by, s] = art.boat;
    for (const t of [0, 2, 5])
      for (const pan of [-1, 1]) {
        const view = camera(width, height, tall, t, pan, pan);
        const label = `${width}×${height}, t=${t}, pan=${pan}`;
        const contains = (x: number, y: number) =>
          x >= view.x && x <= view.x + view.width && y >= view.y && y <= view.y + view.height;
        assert.ok(contains(fx - 138, fy - 309) && contains(fx + 115, fy + 18), label + " character");
        const plane = flightPoint(art, view.x, 1.63);
        assert.ok(
          contains(plane.x - 85, plane.y - 55) && contains(plane.x + 85, plane.y + 55),
          label + " paper plane",
        );
        assert.ok(contains(art.landing[0], art.landing[1]), label + " landing");
        assert.ok(contains(bx + 90 * s, by + 1305 * s), label + " bow");
        assert.ok(contains(bx + 930 * s, by + 719 * s), label + " stern");
        assert.ok(view.y >= 0 && view.y + view.height <= art.size[1] + 0.01, label + " vertical bounds");
        assert.ok(view.x + view.width <= art.size[0] + 0.01, label + " right edge");
      }
  }
});
