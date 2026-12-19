import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector3 } from "three";
import { nextPierSkyEvent, shootingStar } from "./night";

test("the pier cycles through every event without a duplicate", () => {
  const events = Array.from({ length: 8 }, (_, i) => nextPierSkyEvent(i));
  for (const event of events) {
    assert.ok(event.duration >= 5 && event.pause > 0);
    assert.ok(Math.abs(event.offset) <= .09);
  }
  const names = events.map(event => event.kind);
  assert.deepEqual(new Set(names.slice(0,4)), new Set(["aurora","shower","comet","satellite"]));
  assert.deepEqual(names.slice(4), names.slice(0,4));
});

test("meteor starts and ends invisibly and stays on the sky dome", () => {
  const head = new Vector3(), tail = new Vector3();
  const sample = (time: number) => shootingStar(time,0,.4,head,tail);
  assert.equal(sample(0),0);
  assert.equal(sample(.55),1);
  for (const point of [head,tail]) assert.ok(Math.abs(point.length() - 1) < 1e-6);
  assert.ok(head.y < tail.y);
  assert.equal(sample(1.15),0);
});
