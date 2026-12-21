import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { boardingPort, canSail, distance, HOME, landingPort, LIMIT, PORTS, sailStep } from "./channels";
import { canStandAt, groundHeightAt, cottageObstacles, PLAYER_RADIUS } from "./island-collision";
import { cruiseStep, joinPassage, passage } from "./passage";
import { landmarkAt, landmarks } from "./landmarks";
import { attack, cameraBlend, leap, sceneAt, seaScenes } from "./encounters";
import { orchard } from "./grove";
import { WRECK, buildings, seabed } from "./channels";
import { HARBOURS } from "../game/world-places";
import { panelContent } from "../house/house-content";

test("every chart destination has a usable jetty and a navigable berth", () => {
  assert.equal(PORTS.length, 3);
  for (const port of PORTS) {
    assert.ok(HARBOURS.some((place) => place.port === port));
    assert.equal(landingPort(port.boat), port);
    assert.equal(boardingPort(port.land), port);
    assert.ok(canSail(port.boat.x, port.boat.z), port.name);
    assert.ok(!canSail(port.land.x, port.land.z), port.name);
    assert.ok(canStandAt(port.land.x, port.land.z), port.name);
    if (port === HOME) continue;
    assert.notEqual(joinPassage(port.boat), null, port.name);
    let height = groundHeightAt(port.land.x, port.land.z);
    for (let j = 1; j <= 40; j++) {
      const x = port.land.x - 0.2 * j * Math.sin(port.yaw);
      const z = port.land.z - 0.2 * j * Math.cos(port.yaw);
      assert.ok(canStandAt(x, z), port.name);
      const next = groundHeightAt(x, z);
      assert.ok(Math.abs(next - height) < 0.46, port.name);
      height = next;
    }
    assert.equal(landmarkAt(port.land), undefined);
  }
});

test("each portfolio landmark and every pier is walkable from the garden", () => {
  const open = [[0, 6]],
    seen = new Set<string>();
  const walls = cottageObstacles(false);
  while (open.length) {
    const [x, z] = open.pop()!;
    const k = x + "," + z;
    if (seen.has(k) || !canStandAt(x, z) || Math.abs(x) > 100 || Math.abs(z) > 110) continue;
    if (
      walls.some(
        (box) =>
          x > box.minX - PLAYER_RADIUS &&
          x < box.maxX + PLAYER_RADIUS &&
          z > box.minZ - PLAYER_RADIUS &&
          z < box.maxZ + PLAYER_RADIUS,
      )
    )
      continue;
    seen.add(k);
    open.push([x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]);
  }
  assert.equal(landmarks.length, 5);
  for (const place of HARBOURS) {
    assert.ok(seen.has(Math.round(place.x) + "," + Math.round(place.z)), place.label);
    if (!place.port) {
      const stop = landmarkAt(place);
      assert.ok(stop && stop.panel === place.hotspot);
      assert.ok(panelContent(stop.panel).items.length);
    }
  }
  assert.equal(panelContent("bookshelf").items.length, 2);
});
test("tree trunks block walking and shop windows sit above level ground", () => {
  for (const tree of orchard) assert.ok(!canStandAt(tree.x, tree.z));
  for (const b of buildings) {
    const foundation = seabed(b.x, b.z);
    for (const dx of [-3.6, 0, 3.6]) {
      assert.equal(seabed(b.x + dx, b.z + 3.2), foundation, b.id);
      assert.equal(seabed(b.x + dx, b.z - 3.2), foundation, b.id);
    }
  }
});

test("the boat tour crosses the two cinematic zones in order and leaves room for the shots", () => {
  const order: string[] = [];
  const duration = { dolphins: 0, kraken: 0 };
  const ride = { next: 0 };
  let p = passage[0];
  for (let tick = 0; tick < 9000; tick++) {
    const next = cruiseStep(ride, p, 1 / 60);
    if (!next) break;
    const scene = sceneAt(next);
    if (scene) {
      if (!duration[scene]) order.push(scene);
      duration[scene] += 1 / 60;
    }
    p = next;
  }
  assert.deepEqual(order, ["dolphins", "kraken"]);
  for (const name of ["dolphins", "kraken"] as const) {
    const length = seaScenes[name].length;
    assert.ok(duration[name] > length);
    assert.equal(cameraBlend(0, length), 0);
    assert.equal(cameraBlend(length, length), 0);
    assert.equal(cameraBlend(length / 2, length), 1);
  }
  assert.ok(leap(1, 0).pitch > 0 && leap(3, 0).pitch < 0);
  assert.equal(attack(3).sink, 0);
  assert.equal(attack(9).opacity, 0);
  assert.equal(attack(11).rise, 0);
});
test("the auto ride clears the island and docks at a consistent time across frame rates", () => {
  let duration = 0;
  for (const hz of [20, 30, 60, 120]) {
    let at = passage[0].clone();
    const ride = { next: 0 };
    let frames = 0;
    for (; frames < hz * 150; frames++) {
      const next = cruiseStep(ride, at, 1 / hz);
      if (!next) break;
      assert.ok(canSail(next.x, next.z), `Blocked near ${next.x}, ${next.z}`);
      assert.ok(distance(at, next) <= 7.71 / hz);
      at = next;
    }
    assert.ok(distance(at, HOME.boat) < 0.21);
    assert.equal(ride.next, passage.length);
    if (duration) assert.ok(Math.abs(duration - frames / hz) < 0.06);
    duration = frames / hz;
  }
});

test("manual sailing slides along the edge and stays outside the kraken", () => {
  const from = new Vector3(LIMIT - 0.1, 0, 0);
  const next = sailStep(from, new Vector3(LIMIT + 0.3, 0, 1));
  assert.equal(next.x, from.x);
  assert.equal(next.z, 1);
  assert.ok(canSail(WRECK.x + 12, WRECK.z));
  assert.ok(!canSail(WRECK.x, WRECK.z));
});

test("rejoining the tour from every outer harbor clears land", () => {
  for (const port of PORTS.slice(1)) {
    const next = joinPassage(port.boat);
    assert.ok(next !== null);
    const ride = { next };
    let at = new Vector3(port.boat.x, passage[0].y, port.boat.z);
    for (let i = 0; i < 5000 && ride.next === next; i++) {
      const step = cruiseStep(ride, at, 1 / 30);
      assert.ok(step && canSail(step.x, step.z), port.name);
      at = step;
    }
    assert.ok(ride.next > next);
  }
  assert.equal(joinPassage(HOME.boat), null);
  assert.ok(joinPassage(passage[100])! > 100);
});
