import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Build, type Atlas } from "./art";
import { interpret } from "./assistant";
import { landmarks } from "./landmarks";
import { cottage } from "./cottage";
import { grove } from "./grove";
import { distance, places, route, walkStep, walkable, type Point, type Place } from "./trails";
import { glideAxis } from "../game/movement";

const scene = new Build(new T.Group(), new Proxy({} as Atlas, { get: () => new T.Texture() }));
landmarks(scene);
const home = new Build(new T.Group(), scene.maps);
cottage(home);
scene.blocks.push(...home.blocks);
grove(scene);
test("the on-device cottage assistant distinguishes opposites and declines ambiguous requests", () => {
  for (const [phrase, intent] of Object.entries({
    "take me to the garden":"garden",
    sunset: "sunset",
    "turn the lights on": "light",
    "turn the lights off": "dark",
    "design desk":"desk",
    "reading corner":"books",
    "go home":"cottage",
    "switch off the music": "mute",
    "take me to the telescope": "scope",
  }))
    assert.equal(interpret(phrase), intent, phrase);
  assert.equal(interpret("desk or garden"), null);
  assert.equal(interpret("don't go to the theater"), null);
  assert.equal(interpret("buy me a houseboat"), null);
});
test("the marked stops are on clear ground and furniture blocks walking", () => {
  for (const [name, point] of Object.entries(places))
    assert.ok(walkable(...point, scene.blocks), name);
  for (const point of [
    [15.74,-17.4],
    [6.329,-16.71],
    [7.47,-21.71],
  ] as Point[])
    assert.equal(walkable(...point, scene.blocks), false);
});
function travel(from: Place, to: Place, dt: number) {
  let p: Point = places[from],
    vx = 0,
    vz = 0;
  const path = route(p, to, scene.blocks);
  if (!path.length) return false;
  let stuck = 0;
  for (let i = 0; i < 60 / dt; i++) {
    if (path.length === 1 && distance(p, places[to]) < 0.22) return true;
    while (path.length > 1 && distance(p, path[0]) < 0.32) path.shift();
    const q = path[0],
      last = places[to],
      d = distance(p, q);
    const scale = (path.length > 3 ? 3.15 : Math.min(3.15, 1.6 * distance(p, last) + 0.44)) / Math.max(0.01, d);
    const horizontal = glideAxis(vx, (q[0] - p[0]) * scale, dt, 13);
    const vertical = glideAxis(vz, (q[1] - p[1]) * scale, dt, 13);
    vx = horizontal.velocity;
    vz = vertical.velocity;
    const start = p;
    function step(dx: number, dz: number) {
      const next = walkStep(p, dx,dz,scene.blocks);
      if (!next) return false;
      p=next;
      return true;
    }
    if (!step(horizontal.distance, vertical.distance)) {
      if (!step(horizontal.distance, 0)) vx = 0;
      if (!step(0, vertical.distance)) vz = 0;
    }
    stuck = distance(p, start) < dt * 0.18 ? stuck + dt : 0;
    if (stuck > 0.62) return p.map((x) => Number(x.toFixed(1)));
  }
  return p;
}
test("each guided walk can finish from each other stop, including the cottage threshold", () => {
  const errors = [];
  for (const start of Object.keys(places) as Place[])
    for (const end of Object.keys(places) as Place[]) {
      if (start === end) continue;
      for (const fps of [20, 30, 60]) {
        const result = travel(start, end, 1 / fps);
        if (result !== true) errors.push([start, end, fps, result]);
      }
    }
  assert.equal(errors.length, 0, JSON.stringify(errors));
});
