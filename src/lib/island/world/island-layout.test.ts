import assert from "node:assert/strict";
import { test } from "node:test";
import {
  HOUSE_BOUNDS, PALMS, WATER_LEVEL, generateBeachProps, generateCrabs, generateFish, generateFlora, generateKrakens, generateOctopuses, generateTurtles, inDeepWater, inHouseZone,
  inSwimmerWater, isGrass, isSand, islandHeight, onPath,
} from "./island-layout";

test("plants avoid the house, the walking path and the beach", () => {
  const layout = generateFlora();
  for (const spot of Object.values(layout).flat()) {
    assert.equal(inHouseZone(spot.x, spot.z), false);
    assert.equal(onPath(spot.x, spot.z), false);
    assert.ok(isGrass(spot.x, spot.z), `plant at ${spot.x}, ${spot.z} is on grass`);
  }
  assert.ok(layout.grass.length > 200 && layout.flowers.length > 40 && layout.bushes.length > 10);
});

test("the layout is deterministic for a given seed", () => {
  assert.deepEqual(generateFlora(5).bushes, generateFlora(5).bushes);
  assert.notDeepEqual(generateFlora(5).bushes, generateFlora(6).bushes);
});

test("the cottage, palm groves and path verges are planted but the stepping stones stay open", () => {
  const { flowers, ferns, grass } = generateFlora();
  assert.ok(flowers.some(({ x, z }) => inHouseZone(x, z, 5)));
  assert.ok(flowers.some(({ x, z }) => z > 7 && Math.abs(x) < 6));
  for (const palm of PALMS) assert.ok(ferns.some((p) => Math.hypot(p.x - palm.x, p.z - palm.z) < 7));
  for (const { x, z } of grass) assert.ok(!onPath(x, z, 1.4));
});

test("shore creatures stay on sand while swimmers stay offshore in water", () => {
  assert.equal(generateCrabs().length, 6);
  for (const crab of generateCrabs()) assert.ok(isSand(crab.x, crab.z), `crab at ${crab.x}, ${crab.z}`);
  for (const prop of generateBeachProps()) assert.ok(isSand(prop.x, prop.z));
  assert.equal(generateTurtles().length, 3);
  for (const turtle of generateTurtles()) {
    assert.ok(inSwimmerWater(turtle.cx, turtle.cz));
    for (let index = 0; index < 12; index++) {
      const angle = index / 12 * Math.PI * 2;
      assert.ok(inSwimmerWater(turtle.cx + Math.cos(angle) * turtle.rx, turtle.cz + Math.sin(angle) * turtle.rz));
    }
  }
  assert.equal(generateFish().length, 9);
  for (const fish of generateFish()) assert.ok(inDeepWater(fish.cx, fish.cz));
  assert.equal(generateOctopuses().length, 2);
  assert.equal(generateKrakens().length, 1);
  for (const swimmer of [...generateOctopuses(), ...generateKrakens()]) {
    assert.ok(inSwimmerWater(swimmer.cx, swimmer.cz));
    for (let index = 0; index < 8; index++) {
      const angle = index / 8 * Math.PI * 2;
      assert.ok(inSwimmerWater(swimmer.cx + Math.cos(angle) * swimmer.rx, swimmer.cz + Math.sin(angle) * swimmer.rz));
    }
  }
  const waterCreatures = [...generateOctopuses(), ...generateKrakens()];
  for (let index = 0; index < waterCreatures.length; index++) {
    for (const other of waterCreatures.slice(index + 1)) {
      assert.ok(Math.hypot(waterCreatures[index].cx - other.cx, waterCreatures[index].cz - other.cz) >= 6);
    }
  }
  assert.deepEqual(generateOctopuses(9), generateOctopuses(9));
  assert.deepEqual(generateKrakens(9), generateKrakens(9));
});

test("the cottage and the path are level, and the ground slopes down into the sea", () => {
  for (const z of [-10, -4, 0, 6, 10]) assert.ok(Math.abs(islandHeight(0, z) - 0.08) < 1e-6, `path at z ${z}`);
  for (const x of [HOUSE_BOUNDS.minX + 1.4, 0, HOUSE_BOUNDS.maxX - 1.4]) {
    for (const z of [HOUSE_BOUNDS.minZ + 1.4, HOUSE_BOUNDS.maxZ - 1.4]) assert.ok(islandHeight(x, z) >= 0.07, `cottage corner ${x}, ${z}`);
  }
  assert.ok(islandHeight(0, 22) < islandHeight(0, 10));
  assert.ok(islandHeight(60, 0) < WATER_LEVEL - 1);
});
