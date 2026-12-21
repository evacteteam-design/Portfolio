import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { dock, duration, rejoin, sailingFrame, seaLane } from "./voyage";
import { hull, skiff } from "./skiff";
import { crossing } from "./boarding";
import { places } from "./trails";
import { helm } from "./helm";
import { project, east, elevation,dragView } from "./view";

import { Build, type Atlas } from "./art";
import { pine } from "./pine";

test("the circuit clears the shore, visits both encounters and returns to the exact dock", () => {
  const scenes = new Set();
  for (let k = 0; k <= duration * 60; k++) {
    const { at, scene } = sailingFrame(k / 60);
    assert.ok(seaLane(at.x, at.z), String(k));
    if (scene) scenes.add(scene);
  }
  assert.deepEqual([...scenes], ["dolphins", "kraken"]);
  for (const t of [0, duration]) {
    const { x, z } = sailingFrame(t).at;
    assert.ok(Math.hypot(x - dock[0], z - dock[1]) < 1e-6);
  }
  assert.ok(rejoin([-4, 18], true).time > 52);
});
test("the helm hands off to manual steering, rejoins from open water, then docks", () => {
  const boat = new T.Group(),
    camera = new T.PerspectiveCamera();
  const events: string[] = [];
  const voyage = helm(boat, false, (m) => events.push(m));
  let t = 0;
  function next(forward = 0, right = 0) {
    const tick = voyage.tick((t += 1 / 30), 1 / 30, forward, right, camera.aspect);
    assert.ok(Number.isFinite(voyage.aim.length()));
    if (tick.aboard) assert.ok(seaLane(boat.position.x, boat.position.z));
  }
  for (let i = 0; i < 300; i++) next();
  assert.equal(voyage.mode, "walk");
  voyage.start("cruise");
  for (let i = 0; i < 213; i++) next();
  for (let i = 0; i < 28; i++) next(1, 0.3);
  assert.equal(voyage.mode, "sail");
  assert.equal(voyage.start("cruise"), true);
  for (let i = 0; i < 2000; i++) next();
  assert.deepEqual(events, ["walk", "cruise", "sail", "cruise", "walk"]);
  assert.equal(boat.position.x, dock[0]);
});
test("parallel projection keeps the traveler the same size at different depths",()=>{
 const camera=new T.OrthographicCamera(-1,1,1,-1,.01,250);
 const target=new T.Vector3(10,2,-17);
 project(camera,target,east,elevation,1.5,16);
 camera.updateMatrixWorld();
 function height(z:number){
 const feet=new T.Vector3(10,2,z);
 return feet.clone().setY(4).project(camera).y-feet.project(camera).y;
 }
 assert.ok(height(-17)>.15);
 assert.ok(Math.abs(height(-14)-height(-22))<1e-8);
 for(const touch of [false,true]){
 const [yaw,pitch]=dragView(east,elevation,18,-18,touch);
 assert.ok(yaw>east&&pitch<elevation);
 assert.ok(dragView(east,elevation,0,-1000,touch)[1]>.45);
 }
});
test("the shore pine stays planted while the crown follows its parent bones", () => {
  const b = new Build(new T.Group(), {} as Atlas);
  const tree = pine(b, 0.84, -8.46, 7.96, 0.28, true);
  const { bones } = tree.skeleton;
  const pose = (time: number) => {
    b.motion.forEach((f) => f(time));
    tree.updateMatrixWorld(true);
    return bones.map((o) => o.getWorldPosition(new T.Vector3()));
  };
  const start = pose(0),
    next = pose(1.17);
  assert.ok(start[0].equals(next[0]));
  assert.ok(start.some((p, i) => p.distanceTo(next[i]) > 0.025));
  for (const bone of bones.slice(1)) {
    const i = bones.indexOf(bone),
      j = bones.indexOf(bone.parent as T.Bone);
    assert.ok(j >= 0 && j < i);
    assert.ok(Math.abs(start[i].distanceTo(start[j]) - next[i].distanceTo(next[j])) < 1e-6);
  }
});
test("the launch has a sealed keel, sides, cockpit, bow and transom", () => {
  const boat = new T.Group(),
    ship = new Build(boat, {} as Atlas);
  hull(ship);
  ship.finish();
  const edges = new Map<string, number>();
  for (const mesh of boat.children as T.Mesh[]) {
    const p = mesh.geometry.getAttribute("position");
    for (let i = 0; i < p.count; i += 3) {
      const triangle = [0, 1, 2].map((j) =>
        new T.Vector3()
          .fromBufferAttribute(p, i + j)
          .toArray()
          .join(","),
      );
      for (let j = 0; j < 3; j++) {
        const key = [triangle[j], triangle[(j + 1) % 3]].sort().join("|");
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
    }
  }
  assert.ok(edges.size > 3000);
  for (const [edge, n] of edges) assert.equal(n, 2, edge);
});

test("boarding and landing use the same gangway with no jump in either direction", () => {
  const boat = new T.Group();
  boat.position.set(dock[0], 0.037, dock[1]);
  boat.rotation.set(0.027, 0, -0.04);
  for (const boarding of [true, false]) {
    const sample = (t: number) => crossing(boat, places.pier, t, boarding, Math.PI);
    const seated = sample(0),
      standing = sample(1);
    assert.equal(seated.sit, 1);
    assert.equal(standing.sit, 0);
    assert.ok(standing.foot.distanceTo(new T.Vector3(0, 0.54, 12.7)) < 1e-6);
    let prev = seated;
    for (let i = 1; i <= 204; i++) {
      const pose = sample(i / 204);
      assert.ok(pose.foot.distanceTo(prev.foot) < 0.08);
      assert.ok(pose.rotation.angleTo(prev.rotation) < 0.3);
      if (pose.foot.x > -2.44 && pose.foot.x < -1.2) {
        assert.ok(Math.abs(pose.foot.z - 11.49) < 0.09);
        assert.ok(Math.abs(pose.foot.y - 0.54) < 0.01);
      }
      prev = pose;
    }
  }
});
test("arrival, manual return and auto sail only release the traveler when moored", () => {
  const boat = new T.Group(),
    camera = new T.PerspectiveCamera(),
    sea = helm(boat, false, () => {});
  let t = 0;
  function tick() {
    const frame = sea.tick((t += 1 / 60), 1 / 60, 0, 0, camera.aspect);
    if (frame.aboard && frame.land > 0) {
      assert.ok(Math.hypot(boat.position.x - dock[0], boat.position.z - dock[1]) < 0.001);
      assert.ok(Math.abs(Math.sin(boat.rotation.y)) < 0.03);
    }
    return frame;
  }
  for (const trip of ["arrival", "sail", "cruise"]) {
    if (trip !== "arrival") sea.start(trip === "sail" ? "sail" : "cruise");
    if (trip === "sail") {
      for (let j = 0; j < 360; j++) tick();
      assert.equal(sea.start("return"), true);
    }
    let last = 0;
    for (let i = 0; i < 3700; i++) {
      const frame = tick();
      if (!frame.aboard) break;
      last = frame.land;
    }
    assert.equal(sea.mode, "walk");
    assert.ok(last > 0.99);
    assert.equal(sea.transition, null);
  }
});
test("the hull and rudder clear the gangway throughout cast-off and return", () => {
  const scene = new Build(new T.Group(), { sailcloth: new T.Texture() } as Atlas),
    boat = skiff(scene);
  const sea = helm(boat, false, () => {}),
    camera = new T.PerspectiveCamera();
  const points: T.Vector3[] = [];
  for (const mesh of boat.children)
    if (mesh instanceof T.Mesh && !(mesh instanceof T.InstancedMesh)) {
      const positions = mesh.geometry.getAttribute("position");
      for (let i = 0; i < positions.count; i++) {
        const p = new T.Vector3().fromBufferAttribute(positions, i);
        if (p.y < 0.81) points.push(p);
      }
    }
  assert.ok(points.length > 0);
  const v = new T.Vector3();
  sea.finish();
  sea.start("sail");
  for (let i = 0; i < 15 * 60; i++) {
    if (i === 6 * 60) sea.start("return");
    sea.tick(i / 60, 1 / 60, 0, 0, camera.aspect);
    boat.updateMatrix();
    for (const p of points) {
      v.copy(p).applyMatrix4(boat.matrix);
      if (v.y < 0.7 && v.z > 10.96 && v.z < 12.22 && v.x > -2.505)
        assert.fail(`gangway contact at ${i / 60} s, ${v.toArray()}`);
      if (v.z < 17.15 && v.x > -1.63) assert.fail(`pier contact at ${i / 60} s`);
    }
  }
  assert.equal(sea.mode, "walk");
});
test("reduced motion still hands manual control over in navigable water", () => {
  const boat = new T.Group(),
    camera = new T.PerspectiveCamera(),
    sea = helm(boat, true, () => {});
  sea.start("sail");
  sea.tick(0, 0, 0, 0, camera.aspect);
  const start = boat.position.z;
  for (let i = 1; i <= 60; i++) sea.tick(i / 60, 1 / 60, 1, 0, camera.aspect);
  assert.ok(boat.position.z > start + 3);
});
