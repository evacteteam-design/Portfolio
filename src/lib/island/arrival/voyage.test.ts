import { test } from "node:test";
import assert from "node:assert/strict";
import { Voyage, course, clearPassage, onWater, rocks, slip, stations, buoy, type Leg } from "./voyage";
import type { Point } from "./frame";

function until(v: Voyage, leg: Leg) {
  for (let i = 0; i < 3600 && v.leg !== leg; i++) v.tick(1 / 60);
  assert.equal(v.leg, leg);
}
test("a full auto sail visits both encounters and docks on the original berth", () => {
  for (const fps of [12, 30, 60, 120]) {
    const cues: string[] = [];
    const v = new Voyage(true, (key) => cues.push(key));
    const seen = new Set<Leg>();
    for (let n = 0; n < fps * 65 && v.leg !== "ashore"; n++) {
      const [x, y] = v.pos;
      seen.add(v.leg);
      v.tick(1 / fps);
      if (v.leg === "open") assert.ok(onWater(v.pos));
      assert.ok(Math.hypot(v.pos[0] - x, v.pos[1] - y) < 500 / fps, "no jumps");
    }
    assert.deepEqual([...seen], ["launch", "open", "pod", "wreck", "dock"]);
    assert.equal(v.leg, "ashore");
    assert.deepEqual(v.pos, slip);
    assert.deepEqual(v.visited, { pod: true, wreck: true });
    assert.ok(cues.includes("whistle") && cues.includes("timber") && cues.includes("splash"));
    assert.ok(v.clock > 46 && v.clock < 49);
  }
});
test("pause and takeover preserve the boat position and resume outstanding stops", () => {
  const v = new Voyage(true);
  until(v, "wreck");
  v.paused = true;
  const before = JSON.stringify(v);
  v.tick(1, [1, 0]);
  assert.equal(JSON.stringify(v), before);
  v.paused = false;
  v.tick(1 / 60, [1, 0]);
  assert.equal(v.helm, "manual");
  assert.equal(v.leg, "open");
  v.setHelm("auto");
  assert.equal(v.destination, "wreck");
  until(v, "ashore");
  assert.ok(v.visited.wreck);
});
test("return home works during launch, both encounters and free sailing", () => {
  for (const phase of ["launch", "open", "pod", "wreck"] as const) {
    const v = new Voyage(true);
    until(v, phase);
    v.setHelm("home");
    until(v, "ashore");
    assert.deepEqual(v.pos, slip);
    assert.equal(v.visited.wreck, false);
  }
});
test("manual trips allow either encounter first, then stay out at sea", () => {
  const v = new Voyage(false);
  v.navigate("wreck");
  until(v, "wreck");
  until(v, "open");
  assert.ok(v.visited.wreck);
  v.navigate("pod");
  until(v, "pod");
  until(v, "open");
  assert.ok(v.visited.pod);
  assert.equal(v.helm, "manual");
  for (let i = 0; i < 200; i++) v.tick(1 / 60, [0, -1]);
  v.setHelm("home");
  until(v, "ashore");
});
test("steering cannot cross the shore, and no guided leg can cut through it", () => {
  const v = new Voyage(false);
  until(v, "open");
  for (let i = 0; i < 420; i++) {
    v.tick(1 / 60, [0, -1]);
    assert.ok(onWater(v.pos));
  }
  const points: Point[] = [
    v.pos,
    buoy,
    stations.pod,
    stations.wreck,
    [800, -910],
    [2800, -880],
    [-1000, 175],
    [-1945, 2210],
    [766, 503],
  ];
  for (const a of points.filter(onWater))
    for (const b of points) {
      let p = a;
      const route = course(a, b);
      assert.ok(route.length);
      for (const q of route) {
        assert.ok(clearPassage(p, q));
        assert.ok(onWater(q));
        p = q;
      }
      if (onWater(b)) assert.deepEqual(p, b);
    }
});
test("reef illustrations block steering, taps and the return route", () => {
  for (const [x, y] of rocks) {
    const reef: Point = [x, y];
    assert.ok(!onWater(reef));
    const v = new Voyage(false);
    until(v, "open");
    v.navigate(reef);
    assert.ok(v.route.length);
    for (let i = 0; i < 1800 && v.route.length; i++) {
      v.tick(1 / 60);
      assert.ok(onWater(v.pos));
    }
    for (let i = 0; i < 90; i++) {
      const angle = Math.atan2(y - v.pos[1], x - v.pos[0]);
      v.tick(1 / 60, [Math.cos(angle), Math.sin(angle)]);
      assert.ok(onWater(v.pos));
    }
    v.setHelm("home");
    assert.ok(v.route.length);
    until(v, "ashore");
  }
});

test("the opening follows one straight bearing past both encounters to the pier", () => {
  for (const fps of [12, 30, 60, 120]) {
    const v = new Voyage(true, undefined, true);
    const scenes = new Set<Leg>();
    const [x, y] = v.pos;
    for (let i = 0; i < fps * 36 && v.leg !== "ashore"; i++) {
      scenes.add(v.leg);
      const prev = v.pos;
      v.tick(1 / fps);
      assert.ok(v.pos[0] >= prev[0] && v.pos[1] <= prev[1]);
      assert.ok(Math.abs((v.pos[1] - y) * (slip[0] - x) - (v.pos[0] - x) * (slip[1] - y)) < 1e-6);
      assert.ok(v.speed < 470);
      if (["pod", "wreck", "open"].includes(v.leg)) assert.ok(onWater(v.pos));
    }
    assert.deepEqual([...scenes], ["pod", "open", "wreck", "dock"]);
    assert.deepEqual(v.pos, slip);
    assert.ok(v.clock > 33 && v.clock < 35);
  }
});
