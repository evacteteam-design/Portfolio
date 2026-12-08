import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CREATURES } from "./creatures";
import { EARTH_RADIUS } from "./constants";
import { localAnswer, routeForAnswer, TOPICS } from "./knowledge";
import { angleBetween, buildWorld } from "./world";

describe("Pip's world", () => {
  const world = buildWorld();

  it("places every topic as a building, with the six hubs on separate islands", () => {
    assert.equal(world.placements.length, TOPICS.length);
    assert.equal(new Set(world.placements.map((placement) => placement.topic.id)).size, TOPICS.length);
    const hubs = world.placements.filter((placement) => placement.isHub);
    assert.equal(hubs.length, 6);
    for (const a of hubs) {
      for (const b of hubs) if (a !== b) assert.ok(angleBetween(a.dir, b.dir) > 1, "hubs are far apart");
    }
  });

  it("keeps every building on land and clear of its neighbours", () => {
    for (const placement of world.placements) {
      assert.ok(world.landField(placement.dir.x, placement.dir.y, placement.dir.z) > 0.55, `${placement.topic.id} is on land`);
      for (const other of world.placements) {
        if (other === placement) continue;
        assert.ok(angleBetween(placement.dir, other.dir) * EARTH_RADIUS > 7, `${placement.topic.id} is not crowded`);
      }
    }
  });

  it("starts Pip over open ground, away from every building's footprint", () => {
    for (const placement of world.placements) {
      assert.ok(angleBetween(placement.dir, world.start.dir) * EARTH_RADIUS > 14, placement.topic.id);
    }
  });

  it("plants trees only on land and never on top of buildings", () => {
    assert.ok(world.trees.length > 500);
    for (const tree of world.trees) {
      assert.ok(world.landField(tree.dir.x, tree.dir.y, tree.dir.z) > 0.55);
      for (const placement of world.placements) {
        assert.ok(angleBetween(placement.dir, tree.dir) * EARTH_RADIUS > 7);
      }
    }
  });

  it("builds the same world every time", () => {
    const again = buildWorld();
    assert.deepEqual(again.placements.map((p) => p.dir.toArray()), world.placements.map((p) => p.dir.toArray()));
    assert.equal(again.trees.length, world.trees.length);
  });
});

describe("Pip's creatures", () => {
  it("defines twelve distinct constellation characters that fit the shader limits", () => {
    assert.equal(CREATURES.length, 12);
    assert.equal(new Set(CREATURES.map((creature) => creature.id)).size, 12);
    for (const creature of CREATURES) {
      assert.ok(creature.points.length <= 16 && creature.edges.length <= 20, creature.id);
      for (const [a, b] of creature.edges) assert.ok(a < creature.points.length && b < creature.points.length, creature.id);
    }
  });
});

describe("Pip's building route", () => {
  it("visits the buildings an answer names, and nothing for small talk or refusals", () => {
    const quest = localAnswer("tell me about Quest accessibility");
    assert.deepEqual(routeForAnswer(quest, quest.reply, "q").map((item) => item.id), ["quest", "accessibility"]);
    assert.deepEqual(routeForAnswer(localAnswer("hi"), "Hi", "hi"), []);
    assert.deepEqual(routeForAnswer(localAnswer("what is his salary"), "no", "salary"), []);
  });
});
