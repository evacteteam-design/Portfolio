import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as T from "three";

export type XYZ = [number, number, number];
const rods = new Map<number, T.BufferGeometry>();
const cube = new T.BoxGeometry();
const pebble = new T.SphereGeometry(1, 7, 5);
const soft = new RoundedBoxGeometry(1, 1, 1, 1, 0.17);
const organic = new T.SphereGeometry(1, 10, 7);
const pos = organic.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i),
    y = pos.getY(i),
    z = pos.getZ(i);
  const r = 1 + 0.045 * Math.sin(5 * x + y) * Math.sin(5 * z - 2 * y) + 0.027 * Math.cos(8 * y + x + 2 * z);
  pos.setXYZ(i, x * r, y * r, z * r);
}
const sphere = new T.SphereGeometry(1, 12, 8);
const up = new T.Vector3(0, 1, 0);
const white = new T.Color();
const v = new T.Vector3(),
  normal = new T.Vector3(),
  matrix = new T.Matrix4(),
  nm = new T.Matrix3();
const q = new T.Quaternion(),
  origin = new T.Vector3(),
  scale = new T.Vector3();
const rotation = new T.Euler();
export { randomSequence } from "@/lib/island/world/random";
// Batch sculpted parts into a shared indexed buffer. One draw per material per chunk,
// regardless of how many shingles, petals, rails and ropes it contains.
export class Clay {
  positions: number[] = [];
  colors: number[] = [];
  normals: number[] = [];
  indices: number[] = [];
  pivot = new T.Matrix4();

  at(x: number, y: number, z: number, angle: number, build: () => void) {
    const prior = this.pivot;
    this.pivot = prior.clone().multiply(new T.Matrix4().makeRotationY(angle).setPosition(x, y, z));
    build();
    this.pivot = prior;
  }
  shape(
    g: T.BufferGeometry,
    colour: string,
    centre: XYZ,
    size: XYZ = [1, 1, 1],
    angles: XYZ = [0, 0, 0],
    orient?: T.Quaternion,
  ) {
    const n = this.positions.length / 3;
    const p = g.attributes.position,
      normals = g.attributes.normal,
      idx = g.index;
    matrix
      .compose(origin.fromArray(centre), orient ?? q.setFromEuler(rotation.set(...angles)), scale.fromArray(size))
      .premultiply(this.pivot);
    nm.getNormalMatrix(matrix);
    const c = white.set(colour);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(matrix);
      normal.fromBufferAttribute(normals, i).applyNormalMatrix(nm);
      this.positions.push(v.x, v.y, v.z);
      this.normals.push(normal.x, normal.y, normal.z);
      const tone = 0.92 + 0.08 * normal.y;
      this.colors.push(c.r * tone, c.g * tone, c.b * tone);
    }
    for (let i = 0; i < (idx?.count ?? p.count); i++) this.indices.push(n + (idx ? idx.getX(i) : i));
  }
  oval(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    pitch = 0,
    yaw = 0,
    roll = 0,
  ) {
    this.shape(organic, color, [x, y, z], [w, h, d], [pitch, yaw, roll]);
  }
  soft(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    pitch = 0,
    yaw = 0,
    roll = 0,
  ) {
    this.shape(soft, color, [x, y, z], [w, h, d], [pitch, yaw, roll]);
  }
  box(
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    pitch = 0,
    yaw = 0,
    roll = 0,
  ) {
    this.shape(cube, color, [x, y, z], [w, h, d], [pitch, yaw, roll]);
  }
  rock(color: string, x: number, y: number, z: number, w: number, h: number, d: number, yaw = 0) {
    this.shape(pebble, color, [x, y, z], [w, h, d], [0.1, yaw, -0.11]);
  }
  bead(color: string, x: number, y: number, z: number, r: number, h = r, d = r) {
    this.shape(sphere, color, [x, y, z], [r, h, d]);
  }
  drum(color: string, x: number, y: number, z: number, r1: number, r2: number, h: number, sides = 16) {
    this.shape(new T.CylinderGeometry(r1, r2, h, sides), color, [x, y, z]);
  }
  ring(color: string, x: number, y: number, z: number, r: number, wire: number, pitch = 0, yaw = 0, segments = 32) {
    this.shape(new T.TorusGeometry(r, wire, 6, segments), color, [x, y, z], [1, 1, 1], [pitch, yaw, 0]);
  }
  line(color: string, r: number, a: XYZ, b: XYZ, sides = 6) {
    const d = v.fromArray(b).sub(origin.fromArray(a));
    const length = d.length();
    const m: XYZ = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5];
    if (!rods.has(sides)) rods.set(sides, new T.CylinderGeometry(1, 1, 1, sides, 1, true));
    this.shape(rods.get(sides)!, color, m, [r, length, r], [0, 0, 0], q.setFromUnitVectors(up, d.normalize()));
  }
  sheet(color: string, a: XYZ, b: XYZ, c: XYZ, d: XYZ) {
    const i = this.positions.length / 3;
    const tone = white.set(color);
    const face = normal
      .fromArray(b)
      .sub(origin.fromArray(a))
      .cross(v.fromArray(c).sub(origin))
      .normalize()
      .transformDirection(this.pivot);
    for (const pt of [a, b, c, d]) {
      v.fromArray(pt).applyMatrix4(this.pivot);
      this.positions.push(v.x, v.y, v.z);
      this.normals.push(face.x, face.y, face.z);
      this.colors.push(tone.r, tone.g, tone.b);
    }
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  geometry() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(this.colors, 3));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    return geo;
  }
}

// Soft clay. The fine speckle is sampled in model space so it travels with the puppet.
export function clayStock(wind = false) {
  const breeze = { value: 0 };
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.87, side: T.DoubleSide });
  material.customProgramCacheKey = () => (wind ? "clay-leaves" : "clay");
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = breeze;
    shader.vertexShader =
      "uniform float uWind; varying vec3 clayPos;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
     #include <begin_vertex>
     clayPos=position;
     ${
       wind
         ? `
     float gust=sin(uWind*1.45+position.x*.6+position.z*.48)+.34*sin(uWind*2.4+position.z);
     transformed.x+=gust*.079;
     transformed.y+=.036*cos(position.x+uWind*1.6+position.z);
     `
         : ""
     }
   `,
      );
    shader.fragmentShader =
      "varying vec3 clayPos;\n" +
      shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
     vec3 fleck=fract(floor(clayPos*74.)*.1031);
     fleck+=dot(fleck,fleck.yzx+33.33);
     float grain=fract((fleck.x+fleck.y)*fleck.z);
     outgoingLight*=.946+.108*grain+.019*sin(33.*clayPos.y+sin(22.*clayPos.x)+cos(11.*clayPos.z));
     ${
       wind
         ? `float r=length(vViewPosition.xy);
     if (length(vViewPosition)<3.25 || (length(vViewPosition)<7.4 && r<1.22)) discard;`
         : ""
     }
     #include <opaque_fragment>
   `,
      );
  };
  return { material, breeze };
}
export const honey = "#ffb439",
  cream = "#fff1c9",
  cedar = "#994729",
  ink = "#412529",
  teal = "#008c89",
  coral = "#f04f2e";
