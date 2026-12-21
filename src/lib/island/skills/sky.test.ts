import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BLACK_HOLE, CREATURES, FIELD_GRID, GROUP_POSITIONS, GROUP_SIZE, RINGED_PLANET, SKILL_STARS, WORLD,
  atlasFlight, chartRadius, clampView, constellationLinks, easeView, fitTarget, eyepieceView, lensRadius, toScreen, toWorld, viewOnGroup, zoomAt,
  layerView, throughGlass,
} from "./sky";
import { SKILL_GROUPS } from "./skills";
import { zodiacMotion } from "@/components/island/telescope/zodiac-motion";

test("the finder frames each zodiac and all skill stars on wide and narrow screens", () => {
  assert.equal(new Set(CREATURES.map(c => c.glyph)).size, 12);
  for (const [w, h] of [[338, 602], [1010, 675]]) {
    const r = lensRadius(w, h);
    for (const c of CREATURES) {
      assert.ok(c.counterpart);
      const v = fitTarget(c.name, w, h);
      assert.deepEqual(toScreen(v,w,h,c.x,c.y,c.depth), { x: w / 2, y: h / 2 });
      assert.ok(c.width * .78 * v.zoom < 2 * r);
    }
    for (const star of SKILL_STARS) {
      const v = fitTarget(star.group.id,w,h);
      const p = toScreen(v,w,h,star.x,star.y);
      assert.ok(Math.hypot(p.x - w / 2, p.y - h / 2) < r - 14);
    }
  }
});

test("long telescope moves widen, then resolve to the exact target at any frame rate", () => {
  const start = fitTarget("aries", 1150, 812), end = fitTarget("scorpio", 1150, 812);
  assert.deepEqual(atlasFlight(start,end,0), start);
  assert.ok(atlasFlight(start,end,.5).zoom < Math.min(start.zoom,end.zoom));
  for (const fps of [30,60,120]) {
    let prev = start;
    for (let i = 1; i <= fps; i++) {
      const next = atlasFlight(start,end,i/fps);
      assert.ok(next.x >= prev.x && next.y >= prev.y);
      prev = next;
    }
    assert.deepEqual(prev,end);
  }
});

test("damped zoom holds a pointer anchor at every intermediate scale", () => {
  const start = fitTarget("research", 840, 620);
  const args = [576, 204, 840, 620] as const;
  const goal = zoomAt(start, 1.82, ...args);
  const before = toWorld(start, 840, 620, 576, 204);
  for (const t of [.01, .25, .55, .98, 1]) {
    const p = toScreen(easeView(start, goal, t), 840, 620, before.x, before.y);
    assert.ok(Math.hypot(p.x - 576, p.y - 204) < 1e-6);
  }
});

test("both views can trace every skill once from the central star", () => {
  for (const group of SKILL_GROUPS) {
    const stars = SKILL_STARS.filter(s => s.group === group);
    const visited = new Set([stars[0]]);
    for (const { from, to } of constellationLinks(stars)) {
      assert.ok(visited.has(from));
      assert.ok(!visited.has(to));
      visited.add(to);
    }
    assert.equal(visited.size, stars.length);
  }
});

test("every zodiac has its own articulated motion rather than translating the entire image", () => {
  const signatures = new Set<string>();
  for (const { name } of CREATURES) {
    const motion = zodiacMotion(name, 1.75);
    const signature: string[] = [];
    for (const t of [.4, 1.3, 2.8]) {
      const base = motion(0, 0, t);
      let bend = 0;
      for (let x = 0; x <= 8; x++) for (let y = 0; y <= 8; y++) {
        const [dx, dy] = motion(x / 8, y / 8, t);
        assert.ok(Number.isFinite(dx) && Number.isFinite(dy));
        bend = Math.max(bend, Math.hypot(dx - base[0], dy - base[1]));
      }
      signature.push(bend.toFixed(5));
    }
    assert.ok(signature.some(v => Number(v) > .015), name);
    signatures.add(signature.join(","));
  }
  assert.equal(signatures.size, CREATURES.length);
});

test("the resume index and plotted sky contain the same 63 individually accessible skills", () => {
  assert.equal(new Set(SKILL_STARS.map(s => s.key)).size, 63);
  assert.ok(FIELD_GRID.columns * FIELD_GRID.rows >= 2_000_000);
  for (const group of SKILL_GROUPS) {
    const stars = SKILL_STARS.filter(star => star.group === group);
    assert.deepEqual(stars.map(s => s.skill), group.skills);
    for (const [i, star] of stars.entries()) {
      assert.ok(star.skill.note.length > 20);
      assert.ok(stars.slice(i + 1).every(other => Math.hypot(star.x - other.x, star.y - other.y) > 60));
    }
  }
});

test("constellations, creatures, the planet and the black hole are well spaced inside the sky", () => {
  const groups = Object.values(GROUP_POSITIONS);
  for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) assert.ok(Math.hypot(groups[i].x - groups[j].x, groups[i].y - groups[j].y) > GROUP_SIZE * 2, "constellations do not crowd each other");
  }
  const things = [...groups.map((p) => ({ ...p, keep: GROUP_SIZE })), { ...BLACK_HOLE, keep: 450 }, { ...RINGED_PLANET, keep: 450 }];
  for (const creature of CREATURES) {
    assert.ok(Math.abs(creature.x) < WORLD.x && Math.abs(creature.y) < WORLD.y, `${creature.name} is inside the sky`);
    for (const thing of things) assert.ok(Math.hypot(creature.x - thing.x, creature.y - thing.y) > thing.keep + creature.width / 2.6, `${creature.name} keeps clear`);
  }
  for (let i = 0; i < CREATURES.length; i++) for (let j = i + 1; j < CREATURES.length; j++) {
    assert.ok(Math.hypot(CREATURES[i].x - CREATURES[j].x, CREATURES[i].y - CREATURES[j].y) > 700, "creatures do not overlap");
  }
  assert.equal(CREATURES.length, 12);
});

test("screen and world positions convert both ways, and zooming keeps the point under the pointer", () => {
  const view = { x: 120, y: -80, zoom: 0.8 };
  const screen = toScreen(view, 1000, 600, 400, 250);
  const world = toWorld(view, 1000, 600, screen.x, screen.y);
  assert.ok(Math.abs(world.x - 400) < 1e-9 && Math.abs(world.y - 250) < 1e-9);
  const before = toWorld(view, 1000, 600, 700, 200);
  const zoomed = zoomAt(view, 1.5, 700, 200, 1000, 600);
  const after = toWorld(zoomed, 1000, 600, 700, 200);
  assert.ok(Math.abs(before.x - after.x) < 1e-6 && Math.abs(before.y - after.y) < 1e-6);
  assert.ok(zoomed.zoom > view.zoom);
  assert.equal(clampView({ x: 99999, y: -99999, zoom: 50 }).x, WORLD.x);
  assert.ok(clampView({ x: 0, y: 0, zoom: 0.001 }).zoom > 0.1);
});

test("the chart's field of view follows the eyepiece as it aims and magnifies", () => {
  for (const [w, h] of [[360, 800], [1200, 750]]) {
    const view = viewOnGroup("research");
    const edge = toWorld(view, w, h, w / 2 + lensRadius(w, h), h / 2);
    assert.ok(Math.abs(edge.x - GROUP_POSITIONS.research.x - chartRadius(view, w, h)) < 1e-8);
    const closer = zoomAt(view, 2, w / 2, h / 2, w, h);
    assert.equal(chartRadius(closer, w, h), chartRadius(view, w, h) / 2);
  }
});

test("the ringed planet approach lands exactly on the skill group and a custom aim exits in place", () => {
  const aim = fitTarget("research", 1200, 740);
  const approach = throughGlass(aim, .25, true);
  assert.ok(Math.hypot(approach.x - RINGED_PLANET.x, approach.y - RINGED_PLANET.y) < RINGED_PLANET.r);
  assert.deepEqual(throughGlass(aim, 1, true), aim);
  const custom = fitTarget("aries", 390, 680);
  for (let i = 0; i <= 100; i++) {
    const p = i / 100;
    const shot = throughGlass(custom, p, false);
    assert.equal(shot.x, custom.x);
    assert.equal(shot.y, custom.y);
    assert.ok(shot.zoom > 0 && shot.zoom <= custom.zoom);
  }
});

test("parallax keeps skill hit targets fixed while the near and far planes travel in opposite directions", () => {
  const shift = { x: 38, y: -17 };
  for (const zoom of [.3, .9, 2.4]) {
    const v = { x: 100, y: 20, zoom };
    for (const depth of [.18, .55, 1, 1.65, 3.3]) {
      const shifted = layerView(v, depth, shift);
      const delta = toScreen(shifted, 800, 600, v.x, v.y, depth);
      assert.ok(Math.abs(delta.x - 400 - (1 - depth) * shift.x) < 1e-6);
      assert.ok(Math.abs(delta.y - 300 - (1 - depth) * shift.y) < 1e-6);
      if (depth === 1) assert.deepEqual(shifted, v);
      assert.deepEqual(layerView(v, depth, { x: 0, y: 0 }), v);
    }
  }
});

test("looking across the lens separates depths without changing aim or magnifying pointer motion", () => {
  for (const zoom of [.3, 1, 2.4]) {
    const aim = { x: 100, y: -300, zoom };
    const peek = eyepieceView(aim, 18, -9);
    for (const depth of [.48, 1, 3.3]) {
      const before = toScreen(aim, 900, 600, 100, -300, depth);
      const after = toScreen(peek, 900, 600, 100, -300, depth);
      assert.ok(Math.abs(before.x - after.x - 18 * depth) < 1e-8);
      assert.ok(Math.abs(after.y - before.y - 9 * depth) < 1e-8);
    }
    assert.deepEqual(eyepieceView(aim, 0, 0), { x: 100, y: -300, zoom });
    const world = toWorld(peek, 900, 600, 320, 180);
    const zoomed = eyepieceView(zoomAt(aim, 1.3, 320 + 18, 180 - 9, 900, 600), 18, -9);
    const point = toScreen(zoomed, 900, 600, world.x, world.y);
    assert.ok(Math.hypot(point.x - 320, point.y - 180) < 1e-8, "wheel zoom stays anchored to the reference plane");
  }
});
