import { test } from "node:test";
import assert from "node:assert/strict";
import { decisionFor } from "./decisions";
import {
  advance,
  choose,
  nextStop,
  isDecision,
  start,
  toggleTimeOfDay,
  length,
  duration,
  walkTime,
  progress,
  type Shot,
} from "./journey";
import { followPath, pathLens } from "./pathCamera";
import { departureLayout, lens, screen } from "./camera";
import { places, stops, Walker, walkable, stickVector } from "./walk";

test("the timed legs include four walks and return to the pier around two untimed decisions", () => {
  assert.equal(length, 38);
  let v = start();
  let seconds = 0;
  for (const [i, n] of duration.entries()) {
    assert.equal(v.shot, i);
    assert.equal(v.night, i === 5);
    if (walkTime[i]) {
      assert.ok(v.walking);
      assert.equal(progress(v.shot, 0, true), seconds / length);
      assert.equal(advance(v, walkTime[i] - 0.01), v);
      v = advance(v, walkTime[i]);
      seconds += walkTime[i];
    }
    assert.ok(!v.walking);
    assert.equal(v.night, i >= 4);
    assert.equal(progress(v.shot, 0), seconds / length);
    v = isDecision(v.shot) ? nextStop(choose(v, 0)) : advance(v, n);
    seconds += n;
  }
  assert.equal(seconds, length);
  assert.ok(v.complete);
  assert.equal(progress(v.shot, 5), 1);
});
test("both cards wait before and after selection, with a manual way to skip or continue", () => {
  for (const shot of [1, 2] as Shot[]) {
    const question = start(shot);
    for (const age of [5.65, 11, 60, 3600]) {
      assert.equal(advance(question, age), question);
      assert.equal(progress(shot, age), progress(shot, 0));
    }
    const shown = { ...question, revealed: true };
    assert.equal(advance(shown, 3600), shown);
    const skipped = nextStop(question);
    assert.equal(skipped.shot, shot + 1);
    assert.ok(skipped.walking);
    for (const answer of [0, 1] as const) {
      const v = choose(start(shot), answer);
      assert.ok(v.revealed);
      assert.equal(advance(v, 3600), v);
      assert.deepEqual(nextStop(v), skipped);
      assert.equal(nextStop(choose(start(shot, { free: true }), answer)).shot, 6);
    }
  }
  for (const v of [start(1, { free: true }), start(2, { paused: true })]) assert.equal(advance(v, 30), v);
});
test("each design choice explains its own outcome, including after changing the selection", () => {
  for (const shot of [1, 2] as const) {
    const visit = start(shot);
    const { project, feedback: prompt } = decisionFor(visit);
    const reveal = decisionFor({ ...visit, revealed: true }).feedback;
    const first = choose(visit, 0);
    const second = choose(first, 1);
    const left = decisionFor(first).feedback;
    const right = decisionFor(second).feedback;
    assert.equal(decisionFor(choose(second, 0)).feedback, left);
    assert.equal(shot === 1 ? right : left, project.match);
    assert.equal(shot === 1 ? left : right, project.alternative);
    for (const field of ["title", "body"] as const) {
      assert.equal(new Set([prompt, reveal, left, right].map((answer) => answer[field])).size, 4);
    }
  }
});
test("all island landmarks connect bidirectionally, on foot and without crossing obstacles", () => {
  for (const a of stops)
    for (const b of stops) {
      if (a === b) continue;
      for (const fps of [15, 60]) {
        const actor = new Walker();
        actor.pos = [...places[a].at];
        assert.ok(walkable(...actor.pos), a);
        actor.go(b);
        let visit = null;
        for (let i = 0; i < fps * 12 && !visit; i++) {
          visit = actor.tick(1 / fps);
          assert.ok(walkable(...actor.pos), a + " to " + b);
        }
        assert.equal(visit, b, a + " to " + b + " at " + actor.pos);
      }
    }
});
test("manual input takes over guided walks and cannot walk off the pier", () => {
  const actor = new Walker();
  actor.go("home");
  actor.stick = stickVector(0, 70);
  for (let i = 0; i < 100; i++) actor.tick(0.05);
  assert.equal(actor.destination, null);
  assert.ok(actor.pos[1] <= 832);
});

test("a guided walk from the pier reaches the fork before turning toward the lighthouse", () => {
  const actor = new Walker();
  actor.go("beacon");
  assert.ok(actor.route.some(([x, y]) => Math.abs(x - 754) < 12 && Math.abs(y - 508) < 12));
});

test("visiting a place twice still opens it", () => {
  for (const place of stops) {
    const actor = new Walker();
    actor.pos = [...places[place].at];
    actor.go(place);
    assert.equal(actor.tick(1 / 60), place);
  }
});
test("every walk joins the previous stop and keeps Akhil in frame on the painted trails", () => {
  let previous = places.pier.at;
  for (const id of [1, 2, 3, 4] as const) {
    const end = walkTime[id];
    assert.deepEqual(followPath(id, 0).feet, previous);
    for (let i = 0; i <= end * 60; i++) {
      const t = i / 60;
      const { feet } = followPath(id, t);
      assert.ok(walkable(...feet));
      for (const [w, h] of [
        [320, 670],
        [390, 844],
        [844, 390],
        [1024, 768],
        [1280, 720],
        [2560, 1080],
      ]) {
        const view = pathLens(id, t, w, h);
        const [x, y] = screen(view, feet);
        assert.ok(
          x > 45 * view.scale && x < w - 45 * view.scale && y > 118 * view.scale && y < h - 46,
          JSON.stringify({ id, t, w, h, x, y }),
        );
      }
    }
    previous = followPath(id, end).feet;
  }
  assert.deepEqual(previous, places.pier.at);
});

test("night after stargazing carries through project visits and docking", () => {
  const early = start(6, { free: true });
  assert.equal(early.night, false);
  const returnWalk = start(4, { walking: true });
  assert.equal(start(6, { free: true, night: returnWalk.night }).night, false);
  for (const sky of [
    start(4, { free: true }),
    start(4, { paused: true }),
    advance(returnWalk, walkTime[4]),
  ]) {
    assert.ok(sky.night);
    let current = sky;
    for (const shot of [6, 1, 6, 2, 6, 3, 6, 6] as const) {
      current = start(shot, { free: true, night: current.night });
      assert.ok(current.night);
    }
    assert.equal(start(0, { night: current.night }).night, false);
  }
});

test("free exploration can switch either way before or after stargazing", () => {
  const day = start(6, { free: true });
  const night = nextStop(start(4, { free: true }));
  assert.deepEqual(toggleTimeOfDay(night), day);
  assert.deepEqual(toggleTimeOfDay(day), night);
  for (const visit of [day, night]) {
    const changed = toggleTimeOfDay(visit);
    for (const shot of [1, 2, 3] as const) {
      const project = start(shot, { free: true, night: changed.night });
      assert.deepEqual(nextStop(project), changed);
      assert.equal(toggleTimeOfDay(project), project);
    }
    assert.equal(start(0, { night: changed.night }).night, false);
  }
  for (const v of [start(), start(4, { free: true }), start(5), start(6)]) {
    assert.equal(toggleTimeOfDay(v), v);
  }
});

test("the traveller and departure board fit beside or above the trip choices", () => {
  for (const [w, h] of [
    [320, 568],
    [375, 667],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1280, 720],
    [1560, 730],
    [3440, 1440],
    [3840, 1080],
  ]) {
    for (const calm of [false, true]) {
      const view = lens(1, w, h, 0, calm, places.pier.at);
      const { shift, fit, feet } = departureLayout(view, w, h);
      const [left, top] = screen(view, [shift + 170 * fit, feet - 361 * fit]);
      const [right, bottom] = screen(view, [shift + 782 * fit, feet + 10 * fit]);
      const available = h >= w ? w : w * (h <= 525 ? 0.46 : Math.max(0.49, Math.min(0.6, 0.96 - 640 / w)));
      assert.ok(
        left >= 0 && right <= available && top >= 0 && bottom <= (h >= w ? h - (h <= 730 ? 380 : 458) : h),
        JSON.stringify({ w, h, left, top, right, bottom }),
      );
    }
  }
});
