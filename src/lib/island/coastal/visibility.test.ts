import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { Build, type Atlas } from "./art";
import { cottage } from "./cottage";
import { cutaway,project,east,elevation } from "./view";
import { places, floorAt,terraceHeight, type Point } from "./trails";

test("the whole roof and near walls disappear inside and return on exit",()=>{
const root=new T.Group(), camera=new T.OrthographicCamera();
root.position.y=terraceHeight;
const model = new Build(root, new Proxy({} as Atlas, { get: () => new T.Texture() }));
cottage(model);
model.finish();
const show=cutaway(root,[]);
function look([x,z]:Point,yaw=east){
 const feet=new T.Vector3(x,floorAt(x,z),z);
 project(camera,feet,yaw,elevation,1.6,15);
 show(camera,feet,true);
 return ["front","rear","east","west","roof"].filter(name=>!root.getObjectByName(name)!.visible);
}
assert.deepEqual(look([10.7,-10]),[]);
assert.deepEqual(look([10.7,-18]),["front","west","roof"]);
assert.deepEqual(look([10.7,-18],east+Math.PI),["rear","east","roof"]);
for(const stop of [places.desk,places.scope,places.books,places.cottage]){
const removed=look(stop);
for(const face of ["front","west","roof"])assert.ok(removed.includes(face),face);
}
assert.deepEqual(look([10.7,-10]),[]);
});
