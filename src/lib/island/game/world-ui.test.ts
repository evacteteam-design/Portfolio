import assert from "node:assert/strict";
import { test } from "node:test";
import { HOTSPOTS, nearestHotspot } from "../house/house-layout";
import { canStandAt, cottageObstacles, insideCottage, onDock, PLAYER_RADIUS } from "../world/island-collision";
import { BEACH_BOTTLE, DOCK_ENTRY, isSand, PIP_PERCH } from "../world/island-layout";
import { seabed } from "../world/channels";
import { objectiveFor } from "./world-guide";
import { COTTAGE_VIEW, HOTSPOT_LABELS, ISLAND_VIEW, PLACES, mapFraction, petTargetAt, shorePoints } from "./world-places";
import { DEFAULT_SAVE, DISCOVERABLE, parseSave, recordConstellation, recordDiscovery, serializeSave } from "./world-save";

test("every fast-travel place is walkable, and discovery places put you next to their own object", () => {
  const solid = cottageObstacles(true);
  for (const place of PLACES) {
    assert.ok(canStandAt(place.x, place.z), `${place.id} is on land or the pier`);
    assert.equal(insideCottage(place), place.zone === "inside", `${place.id} zone`);
    const blocked = solid.some((box) =>
      place.x > box.minX - PLAYER_RADIUS && place.x < box.maxX + PLAYER_RADIUS
      && place.z > box.minZ - PLAYER_RADIUS && place.z < box.maxZ + PLAYER_RADIUS);
    assert.ok(!blocked, `${place.id} is not inside a wall or furniture`);
    if (place.hotspot) assert.equal(nearestHotspot(place)?.id, place.hotspot, `${place.id} triggers its own prompt`);
  }
  assert.equal(new Set(PLACES.map((place) => place.id)).size, PLACES.length);
  assert.ok(canStandAt(DOCK_ENTRY.x, DOCK_ENTRY.z));
  assert.ok(onDock(DOCK_ENTRY));
});

test("every hotspot has a place and a friendly label", () => {
  for (const hotspot of HOTSPOTS) {
    assert.ok(PLACES.some((place) => place.hotspot === hotspot.id), hotspot.id);
    assert.ok(HOTSPOT_LABELS[hotspot.id].name.length > 0);
  }
});

test("Pip is pettable only outdoors and within reach", () => {
  const pip = PLACES.find((place) => place.id === "pip")!;
  assert.equal(petTargetAt(pip, false), "pip");
  assert.equal(petTargetAt(pip, true), null);
  assert.equal(petTargetAt({ x: PIP_PERCH.x + 2, z: PIP_PERCH.z }, false), null);
});

test("map outlines follow the real ground and map views contain their places", () => {
  for (const level of [-1.1, -0.4, 0.05]) {
    for (const pair of shorePoints(level, 36).split(" ")) {
      const [x, z] = pair.split(",").map(Number);
      assert.ok(Math.abs(seabed(x, z) - level) < 0.12, `outline at ${x}, ${z} is near ${level}`);
    }
  }
  for (const place of PLACES) {
    const view = place.zone === "inside" ? COTTAGE_VIEW : ISLAND_VIEW;
    const { left, top } = mapFraction(view, place.x, place.z);
    assert.ok(left > 0 && left < 1 && top > 0 && top < 1, place.id);
  }
});

test("a save survives a round trip, drops unknown or damaged data and never throws", () => {
  const saved = recordDiscovery(recordDiscovery(DEFAULT_SAVE, "laptop").save, "bookshelf").save;
  assert.deepEqual(parseSave(serializeSave(saved)).discovered, ["bookshelf", "laptop"]);
  assert.equal(recordDiscovery(saved, "laptop").isNew, false);
  assert.deepEqual(parseSave("not json"), DEFAULT_SAVE);
  assert.deepEqual(parseSave(null), DEFAULT_SAVE);
  const messy = parseSave(JSON.stringify({ discovered: ["laptop", "secret-door", 4], constellations: ["ai", "nope"], hintSeen: "yes", settings: { quality: "ultra", motion: "calm" } }));
  assert.deepEqual(messy.discovered, ["laptop"]);
  assert.deepEqual(messy.constellations, ["ai"]);
  assert.deepEqual(recordConstellation(recordConstellation(DEFAULT_SAVE, "systems"), "research").constellations, ["research", "systems"]);
  assert.equal(recordConstellation(DEFAULT_SAVE, "not-a-group"), DEFAULT_SAVE);
  assert.equal(messy.hintSeen, false);
  assert.equal(DEFAULT_SAVE.settingsIntroSeen, false);
  assert.equal(parseSave(JSON.stringify({ settings: {}, discovered: ["laptop"] })).settingsIntroSeen, false);
  assert.equal(parseSave(serializeSave({ ...DEFAULT_SAVE, settingsIntroSeen: true })).settingsIntroSeen, true);
  assert.equal(parseSave(JSON.stringify({ version: 1, settingsIntroSeen: true, settings: {} })).settingsIntroSeen, false);
  assert.equal(messy.settings.quality, "balanced");
  assert.equal(messy.settings.motion, "calm");
  assert.equal(DISCOVERABLE.length, HOTSPOTS.length);
  assert.equal(parseSave(JSON.stringify({ settings: {} })).settings.timeOfDay, "day");
  assert.equal(parseSave(serializeSave({ ...saved, settings: { ...saved.settings, timeOfDay: "day" } })).settings.timeOfDay, "day");
});

test("the objective gives one clear next step", () => {
  const base = { indoors: false, nearDoor: false, doorOpen: false, discovered: [] as never[], position: { x: 0, z: 10 } };
  assert.match(objectiveFor(base), /gold path/);
  assert.match(objectiveFor({ ...base, nearDoor: true }), /Open the front door/);
  assert.match(objectiveFor({ ...base, nearDoor: true, doorOpen: true, discovered: [...DISCOVERABLE] }), /found everything/);
  assert.match(objectiveFor({ ...base, nearDoor: true, doorOpen: true }), /inside/);
  const inside = { ...base, indoors: true, position: { x: 2.3, z: -12 } };
  assert.match(objectiveFor(inside), /Try the desk laptop/);
  assert.match(objectiveFor({ ...inside, discovered: ["laptop"] }), /7 left in the cottage/);
  assert.match(objectiveFor({ ...inside, discovered: [...DISCOVERABLE] }), /found everything/);
});

test("returning visitors with a completed cottage can find and save the beach note", () => {
  const returning = parseSave(JSON.stringify({ discovered: ["bookshelf", "laptop", "workbench", "chest", "journal", "map", "telescope", "lamp"] }));
  assert.ok(isSand(BEACH_BOTTLE.x, BEACH_BOTTLE.z));
  assert.match(objectiveFor({ indoors: true, nearDoor: false, doorOpen: false, discovered: returning.discovered, position: { x: 0, z: -5 } }), /bottle on the beach/);
  const visit = recordDiscovery(returning, "bottle");
  assert.equal(visit.isNew, true);
  const restored = parseSave(serializeSave(visit.save));
  assert.match(objectiveFor({ indoors: false, nearDoor: false, doorOpen: false, discovered: restored.discovered, position: BEACH_BOTTLE }), /firepit/);
  const fire = recordDiscovery(restored, "firepit");
  assert.match(objectiveFor({ indoors: false, nearDoor: false, doorOpen: false, discovered: fire.save.discovered, position: BEACH_BOTTLE }), /stargazing rock/);
  assert.deepEqual(parseSave(serializeSave(recordDiscovery(fire.save, "pier-rock").save)).discovered, DISCOVERABLE);
  assert.equal(recordDiscovery(fire.save, "firepit").isNew, false);
  assert.equal(recordDiscovery(visit.save, "bottle").isNew, false);
});
