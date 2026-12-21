import assert from "node:assert/strict";
import { test } from "node:test";
import * as THREE from "three";
import { cameraDistanceBeforeWall, COTTAGE_SIDES, DOCK, resolveIslandMovement, treeBlocksInterior, wallBlocksView, WALK_LEVEL } from "./island-collision";
import { seabed } from "./channels";
import { DECK_SEATING, PIER_APPROACH, PIER_ROCK, islandHeight } from "./island-layout";
import { hotspotsFor, nearestHotspot } from "../house/house-layout";

test("both deck chairs and the fire pit block walking, leaving space on either side of the pit", () => {
  for (const { x, z, radius } of Object.values(DECK_SEATING)) {
    const from = new THREE.Vector3(x, 0.1, z + radius + 0.4);
    assert.equal(resolveIslandMovement(from, from.clone().add(new THREE.Vector3(0, 0, -0.15)), false).z, from.z);
  }
  for (const chair of [DECK_SEATING.leftChair, DECK_SEATING.rightChair]) {
    const gapX = chair.x + Math.sign(DECK_SEATING.pit.x - chair.x) * (chair.radius + 0.38);
    const between = new THREE.Vector3(gapX, 0.1, -0.9);
    const next = between.clone().add(new THREE.Vector3(0, 0, -0.2));
    assert.equal(resolveIslandMovement(between, next, false).z, next.z);
  }
});

test("the cottage doorway blocks a closed door and allows an open one", () => {
  const outside = new THREE.Vector3(0, 0.08, -2.05);
  const step = new THREE.Vector3(0, 0.08, -2.25);
  assert.equal(resolveIslandMovement(outside, step, false).z, outside.z);
  assert.equal(resolveIslandMovement(outside, step, true).z, step.z);
});

test("the traveller can approach the stargazing rock on foot without passing through it", () => {
  let at = new THREE.Vector3(PIER_ROCK.x, DOCK.deckY, PIER_APPROACH.z - 1);
  for (let i = 0; i < 32; i++) at = resolveIslandMovement(at, at.clone().add(new THREE.Vector3(0, 0, .1)), false);
  assert.ok(at.z > PIER_APPROACH.z && at.z < PIER_ROCK.z - PIER_ROCK.radius);
  assert.equal(at.y, DOCK.deckY);
  assert.equal(nearestHotspot(at, hotspotsFor(false))?.id, "pier-rock");
});

test("a player slides along walls instead of walking through them", () => {
  const current = new THREE.Vector3(1.7, 0.08, -2.05);
  const proposed = new THREE.Vector3(1.9, 0.08, -2.25);
  const next = resolveIslandMovement(current, proposed, true);
  assert.equal(next.x, proposed.x);
  assert.equal(next.z, current.z);
});

test("the telescope seating leaves walking clearance without lining up exactly", () => {
  for (const drift of [-0.16, 0.16]) {
    let position = new THREE.Vector3(3.8 + drift, 0.2, -6.3);
    for (let i = 0; i < 30; i++) position = resolveIslandMovement(position, position.clone().add(new THREE.Vector3(0, 0, -0.1)), true);
    assert.ok(position.z < -9.2, "passed the divider toward the journal");
    position.set(3.8, 0.2, -5.73 + drift);
    for (let i = 0; i < 30; i++) position = resolveIslandMovement(position, position.clone().add(new THREE.Vector3(0.1, 0, 0)), true);
    assert.ok(position.x > 6.7, "passed between the seats toward the telescope");
  }
});

test("movement stays on the island without ever jumping the traveller", () => {
  let position = new THREE.Vector3(20, seabed(20, 0), 0);
  for (let step = 0; step < 300; step++) position = resolveIslandMovement(position, position.clone().add(new THREE.Vector3(0.3, 0, 0)), true);
  assert.ok(seabed(position.x, position.z) > WALK_LEVEL, `stopped on land at x=${position.x}`);
  assert.ok(position.x > 50 && position.x < 80, `walked to the shore, x=${position.x}`);
  assert.ok(seabed(position.x + 1, position.z) < WALK_LEVEL, "the next step is water");
  const inside = resolveIslandMovement(new THREE.Vector3(0, 0.08, -2.75), new THREE.Vector3(0, 0.08, -2.9), true);
  assert.equal(inside.y, 0.2);
});

test("walking out along the pier is smooth and sliding off its side does not snap back", () => {
  let position = new THREE.Vector3(0, islandHeight(0, 18), 18);
  let lastY = position.y;
  for (let step = 0; step < 70; step++) {
    const next = resolveIslandMovement(position, position.clone().add(new THREE.Vector3(0, 0, 0.15)), true);
    assert.ok(Math.abs(next.y - lastY) < 0.08, `y jumped ${lastY} -> ${next.y} at z=${next.z}`);
    assert.ok(next.z >= position.z);
    lastY = next.y;
    position = next;
  }
  assert.ok(position.z > 26, `reached the pier end, z=${position.z}`);
  assert.equal(position.y, DOCK.deckY);
  const edge = new THREE.Vector3(1.1, DOCK.deckY, 27);
  const stepOff = resolveIslandMovement(edge, edge.clone().add(new THREE.Vector3(0.3, 0, 0.1)), true);
  assert.equal(stepOff.x, edge.x);
  assert.ok(Math.abs(stepOff.z - edge.z - 0.1) < 1e-9);
  assert.equal(stepOff.y, DOCK.deckY);
});

test("the lawn rises smoothly to the doorway without an invisible ramp", () => {
  let position = new THREE.Vector3(0.3, islandHeight(0.3, 1), 1);
  let lastY = position.y;
  for (let step = 0; step < 40; step++) {
    const next = resolveIslandMovement(position, position.clone().add(new THREE.Vector3(0, 0, -0.1)), true);
    if (next.z >= -2.8) assert.equal(next.y, islandHeight(next.x, next.z));
    assert.ok(Math.abs(next.y - lastY) < 0.03, `y jumped ${lastY} -> ${next.y} at z=${next.z}`);
    lastY = next.y;
    position = next;
  }
  assert.equal(position.y, 0.2);
  assert.ok(position.z < -2.8);
});

test("only foreground trees obstructing the telescope view are cut away", () => {
  const player = new THREE.Vector3(6.7, .2, -5.6);
  const palmAtWindow = (x: number, y: number, z: number) =>
    treeBlocksInterior(new THREE.Vector3(x, y, z), player, 11.9, -5.8, 7.6, false);
  assert.equal(palmAtWindow(18.8, 5.2, -5.5), true);
  assert.equal(palmAtWindow(10.8, 5, -5.8), true, "camera in the canopy");
  assert.equal(palmAtWindow(-5, 4, -6), false, "behind the traveller");
  assert.equal(palmAtWindow(7, 5.5, 6), false, "to the side");
  assert.equal(palmAtWindow(12, 13, -5.8), false, "above the crown");
});

test("the following camera stops before crossing a wall", () => {
  const target = new THREE.Vector3(0, 1.4, -4);
  const desired = new THREE.Vector3(4, 1.4, 2);
  assert.ok(cameraDistanceBeforeWall(target, desired, true) < desired.distanceTo(target));
  const throughDoor = new THREE.Vector3(0, 1.4, 2);
  assert.equal(cameraDistanceBeforeWall(target, throughDoor, true), throughDoor.distanceTo(target));
  assert.ok(cameraDistanceBeforeWall(target, throughDoor, false) < throughDoor.distanceTo(target));
});

test("the indoor cutaway hides only walls between the camera and traveller", () => {
  const target = new THREE.Vector3(1, 1.55, -10);
  const hidden = (x: number, y: number, z: number) => COTTAGE_SIDES.filter(side =>
    wallBlocksView(side, new THREE.Vector3(x, y, z), target, false));
  assert.deepEqual(hidden(1, 4, 0), ["front"]);
  assert.deepEqual(hidden(1, 3, -18), ["back"]);
  assert.deepEqual(hidden(10, 2, -10), ["right", "divider"]);
  assert.deepEqual(hidden(-12, 3, -10), ["left"]);
  assert.deepEqual(hidden(4.5, 2, -10), ["divider"]);
  assert.deepEqual(hidden(1.5, 2, -10), [], "a divider beyond the camera stays visible");
  assert.deepEqual(hidden(1, 12, 0), [], "an overhead view clears the front wall");
});

test("a grazing divider stays cut away until it clears the traveller", () => {
  const camera = new THREE.Vector3(5, 2, -6.8), target = new THREE.Vector3(1, 1.55, -6.8);
  assert.equal(wallBlocksView("divider", camera, target, false), false);
  assert.equal(wallBlocksView("divider", camera, target, true), true);
  camera.z = target.z = -6.6;
  assert.equal(wallBlocksView("divider", camera, target, true), false);
});
