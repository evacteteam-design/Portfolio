import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { randomSequence } from "../world/random";
import { barrier, type Obstacle } from "./trails";

const textures=["marine","oak","plaster","sailcloth","work","invoice"] as const;
type Name = (typeof textures)[number];
export type Atlas = Record<Name, T.Texture>;
export type V = [number, number, number];
export const tau = Math.PI * 2;
export const v = (p: V) => new T.Vector3(...p);
export async function loadAtlas(urls: Record<Name, string>) {
  const loader = new T.TextureLoader();
  const result = {} as Atlas;
  await Promise.all(
    textures.map(async (name) => {
      const t = await loader.loadAsync(urls[name]);
      t.wrapS = t.wrapT = T.MirroredRepeatWrapping;
      t.anisotropy = 4;
      t.colorSpace = T.SRGBColorSpace;
      result[name] = t;
    }),
  );

  return result;
}
// Batch fixed scenery once per surface. Independent moving parts keep their own transforms.
export class Build {
  private parts = new Map<string, T.BufferGeometry[]>();
  private sections = new Map<string, T.Group>();
  private sectionName = "";
  // Keep the trim, glass and fixtures on each wall in the same visibility group.
  section(name: string, build: () => void) {
    const previous = this.sectionName;
    this.sectionName = name;
    try {
      build();
    } finally {
      this.sectionName = previous;
    }
  }
  get mount(): T.Object3D {
    if (!this.sectionName) return this.root;
    let group = this.sections.get(this.sectionName);
    if (!group) {
      group = new T.Group();
      group.name = this.sectionName;
      group.userData.bounds = [];
      this.sections.set(this.sectionName, group);
      this.root.add(group);
    }
    return group;
  }
  readonly random = randomSequence(81642);
  readonly blocks: Obstacle[] = [];
  readonly motion: ((time: number) => void)[] = [];
  constructor(
    readonly root: T.Object3D,
    readonly maps: Atlas,
  ) {}
  block(...args: Parameters<typeof barrier>) {
    this.blocks.push(barrier(...args));
  }
  put(
    g: T.BufferGeometry,
    p: V,
    color: string,
    map?: keyof Atlas,
    repeat: [number, number] = [1, 1],
    rotation: V = [0, 0, 0],
  ) {
    g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rotation, "YXZ")));
    g.translate(...p);
    const uv = g.getAttribute("uv"),
      c = new T.Color(color);
    const colors = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * repeat[0], uv.getY(i) * repeat[1]);
      c.toArray(colors, i * 3);
    }
    g.setAttribute("color", new T.BufferAttribute(colors, 3));
    const k = (map ?? "plain") + "/" + this.sectionName;
    if (this.sectionName) {
      g.computeBoundingBox();
      this.mount.userData.bounds.push(g.boundingBox);
    }
    if (!this.parts.has(k)) this.parts.set(k, []);
    this.parts.get(k)!.push(g.index ? g.toNonIndexed() : g);
  }
  box(p: V, size: V, c: string, map?: keyof Atlas, rot?: V, repeat?: [number, number]) {
    this.put(
      new T.BoxGeometry(...size),
      p,
      c,
      map,
      repeat ?? [Math.max(size[0], size[2]) / 3, Math.max(0.18, size[1] / 2.2)],
      rot,
    );
  }
  rod(a: V, b: V, r: number, c: string, end = r, map?: keyof Atlas, n = 10) {
    const d = v(b).sub(v(a)),
      l = d.length();
    const g = new T.CylinderGeometry(end, r, l, n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()));
    this.put(g, v(a).lerp(v(b), 0.5).toArray(), c, map, [Math.max(0.35, (tau * r) / 3), l / 2.6]);
  }
  rope(points: V[], r = 0.014, c = "#e3c5a1", map?: keyof Atlas) {
    this.put(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v)), Math.max(10, points.length * 3), r, 5, false),
      [0, 0, 0],
      c,
      map,
      [2, 0.1],
    );
  }
  ball(p: V, scale: V, c: string, map?: keyof Atlas) {
    this.put(new T.SphereGeometry(1, 12, 8).scale(...scale), p, c, map);
  }
  finish() {
    const materials = new Map<string, T.MeshStandardMaterial>();
    for (const [batch, list] of this.parts) {
      const [key, section] = batch.split("/");
      const geo = mergeGeometries(list);
      const map = this.maps[key as Name] ?? null;
      const mesh = new T.Mesh(
        geo,
        materials.get(key) ??
          new T.MeshStandardMaterial({
            map,
            vertexColors: true,
            roughness: .91,
            side: T.DoubleSide,
          }),
      );
      mesh.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
        vec3 lit=outgoingLight;
        vec3 paint=diffuseColor.rgb;
        float energy=dot(lit,vec3(.32,.58,.1))/max(.014,dot(paint,vec3(.32,.58,.1)));
        vec3 cel=mix(vec3(.41,.48,.66),vec3(.81,.85,.91),smoothstep(.47,.53,energy));
        cel=mix(cel,vec3(1.49,1.27,.99),smoothstep(.88,.94,energy));
        outgoingLight=mix(lit,cel*paint,.58);
        #include <opaque_fragment>`,
        );
      };
      mesh.castShadow = mesh.receiveShadow = true;
      materials.set(key, mesh.material);
      (this.sections.get(section) ?? this.root).add(mesh);
      for (const g of list) g.dispose();
    }
    this.parts.clear();
  }
}
