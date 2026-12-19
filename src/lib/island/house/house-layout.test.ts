import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { test } from "node:test";
import * as THREE from "three";
import { DIMS, FOOTPRINTS, FURNITURE, HOTSPOTS, RESTS_ON, SOLID_MODELS, TELESCOPE_LOVESEAT_POSITIONS, footprintOf, nearestHotspot } from "./house-layout";
import { cottageSeating } from "./seating";
import { panelContent } from "./house-content";
import { resolveIslandMovement } from "../world/island-collision";

test("story objects open panels; the lamp, firepit and stargazing seat act in the world", () => {
  for (const hotspot of HOTSPOTS) {
    if (hotspot.id === "lamp" || hotspot.id === "firepit" || hotspot.id === "pier-rock") continue;
    const content = panelContent(hotspot.id);
    assert.ok(content.title.trim() && content.items.length > 0, hotspot.id);
    assert.notEqual(content.title, content.items[0].heading, hotspot.id);
    assert.ok(content.items.every((item) => item.heading.length > 0 && item.body.length > 20), hotspot.id);
  }
  assert.equal(new Set(HOTSPOTS.map((hotspot) => hotspot.id)).size, HOTSPOTS.length);
});

test("panel links point at real pages on the site", () => {
  const routes = new Set(["/ux-architect", "/design-system", "/work/ccs-trade-center", "/work/axiom-ci"]);
  for (const hotspot of HOTSPOTS) {
    if (hotspot.id === "lamp" || hotspot.id === "firepit" || hotspot.id === "pier-rock") continue;
    const panel = panelContent(hotspot.id);
    const links = [...panel.links, ...panel.items.flatMap(item => item.link ? [item.link] : [])];
    for (const link of links) assert.ok(routes.has(link.href), link.href);
    if (hotspot.id === "bookshelf") {
      assert.deepEqual(links.map(link => link.href), ["/work/ccs-trade-center", "/work/axiom-ci"]);
    }
  }
  assert.ok(existsSync("src/app/ux-architect/page.tsx") && existsSync("src/app/design-system/page.tsx") && existsSync("src/app/work/[slug]/page.tsx"));
});

test("the nearest hotspot is chosen, and none far from every object", () => {
  assert.equal(nearestHotspot({ x: -0.5, z: -11.2 })?.id, "laptop");
  assert.equal(nearestHotspot({ x: -6.9, z: -9 })?.id, "bookshelf");
  assert.equal(nearestHotspot({ x: 0, z: -5 }), null);
  assert.equal(nearestHotspot({ x: 0, z: 14 }), null);
});

test("furniture and footprints stay inside the house and clear of the doorway", () => {
  for (const [name, item] of Object.entries(FURNITURE)) {
    assert.ok(Math.abs(item.position[0]) < 8.7 && item.position[2] > -13.2 && item.position[2] < -2.8, name);
  }
  for (const box of FOOTPRINTS) {
    assert.ok(box.minX >= -8.7 && box.maxX <= 8.7 && box.minZ >= -13.2 && box.maxZ <= -2.8);
    assert.ok(!(box.minX < 1.4 && box.maxX > -1.4 && box.maxZ > -6), "keeps the entrance clear");
  }
});

test("every hotspot can be reached on foot", () => {
  for (const hotspot of HOTSPOTS) {
    // Walk a grid of floor points near the hotspot; at least one must be reachable and inside its radius.
    let reachable = false;
    for (let dx = -hotspot.radius; dx <= hotspot.radius && !reachable; dx += 0.25) {
      for (let dz = -hotspot.radius; dz <= hotspot.radius && !reachable; dz += 0.25) {
        const x = hotspot.position[0] + dx;
        const z = hotspot.position[2] + dz;
        if (nearestHotspot({ x, z })?.id !== hotspot.id) continue;
        const step = resolveIslandMovement(new THREE.Vector3(x, 0.2, z), new THREE.Vector3(x + 0.001, 0.2, z), true);
        if (step.x !== x + 0.001) continue;
        reachable = true;
      }
    }
    assert.ok(reachable, `${hotspot.id} has no reachable standing spot`);
  }
});

test("everything that sits on something really sits on it, at the right height and inside its outline", () => {
  for (const [name, parent] of Object.entries(RESTS_ON)) {
    const item = FURNITURE[name];
    const base = FURNITURE[parent];
    const surface = base.position[1] + base.height * DIMS[parent].top;
    assert.ok(Math.abs(item.position[1] - surface) < 1e-9, `${name} rests on the top of the ${parent}`);
    const over = footprintOf(name);
    const under = footprintOf(parent);
    assert.ok(over.minX >= under.minX && over.maxX <= under.maxX && over.minZ >= under.minZ && over.maxZ <= under.maxZ, `${name} is inside the ${parent}'s outline`);
  }
});

test("furniture from the models sits against walls, not through them or each other", () => {
  const solid = [...SOLID_MODELS.map((name) => [name, footprintOf(name)] as const), ...FOOTPRINTS.slice(SOLID_MODELS.length).map((box, i) => [`built-in ${i}`, box] as const)];
  for (const [name, box] of solid) {
    assert.ok(box.minX >= -8.71 && box.maxX <= 8.71 && box.minZ >= -13.21 && box.maxZ <= -2.79, `${name} is inside the house`);
  }
  for (let i = 0; i < solid.length; i++) {
    for (let j = i + 1; j < solid.length; j++) {
      const [a, boxA] = solid[i], [b, boxB] = solid[j];
      const overlap = boxA.minX < boxB.maxX - 0.02 && boxA.maxX > boxB.minX + 0.02 && boxA.minZ < boxB.maxZ - 0.02 && boxA.maxZ > boxB.minZ + 0.02;
      assert.ok(!overlap, `${a} and ${b} do not overlap`);
    }
  }
  // The partition at x = 3 stands from z = -13.2 to -7.2; nothing may poke through it.
  for (const [name, box] of solid) assert.ok(!(box.minZ < -7.2 && box.minX < 3.08 && box.maxX > 2.92), `${name} clears the partition`);
});

test("each cottage seat has four grounded feet and an upholstered back", () => {
  const seats = cottageSeating();
  const position = seats.getAttribute("position");
  assert.equal(seats.getAttribute("color").count, position.count);
  const centers = [[-5.6, -4.5], [.6, -3.15], ...TELESCOPE_LOVESEAT_POSITIONS];
  const feet = centers.map(() => new Set<number>());
  const tops = centers.map(() => 0);
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    assert.ok(Number.isFinite(x + y + z) && y >= -.001);
    const index = centers.findIndex(([cx, cz]) => Math.hypot(cx - x, cz - z) < 1.7);
    assert.ok(index >= 0);
    tops[index] = Math.max(tops[index], y);
    if (y > .001) continue;
    const [cx, cz, yaw = 0] = centers[index];
    const localX = Math.cos(yaw) * (x - cx) - Math.sin(yaw) * (z - cz);
    const localZ = Math.sin(yaw) * (x - cx) + Math.cos(yaw) * (z - cz);
    feet[index].add((localX > 0 ? 2 : 0) + (localZ > 0 ? 1 : 0));
  }
  assert.deepEqual(feet.map(group => group.size), [4, 4, 4, 4]);
  assert.ok(tops.every(y => y >= 1.2));
  seats.dispose();
});

test("the loveseat gap leaves a clear walking route to the telescope", () => {
  const first = FOOTPRINTS[FOOTPRINTS.length - 2];
  const second = FOOTPRINTS[FOOTPRINTS.length - 1];
  const walkableGap = second.minZ - first.maxZ - 2 * 0.35;
  assert.ok(walkableGap >= 1, `loveseats leave ${walkableGap.toFixed(2)}m of player clearance`);
  assert.equal(TELESCOPE_LOVESEAT_POSITIONS.length, 2);
});
