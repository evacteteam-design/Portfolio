import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { INK_COLOR } from "@/lib/pip/constants";
import { shared, toonMaterial } from "@/lib/pip/toon";

/** Painted details for Pip's body: cream belly, seam line and blush marks. Object space, unit sphere. */
const bodyPaint = /* glsl */ `
  float belly = smoothstep(-0.395, -0.405, p.y);
  vec3 bellyCol = mix(vec3(0.82, 0.62, 0.8), vec3(1.0, 0.94, 0.9), lit);
  col = mix(col, bellyCol, belly);
  float seam = smoothstep(0.016, 0.008, abs(p.y + 0.4));
  col = mix(col, INK, seam * 0.9);
  vec2 q = vec2(abs(p.x) - 0.74, p.y + 0.16);
  float blush = smoothstep(0.16, 0.13, length(q * vec2(1.0, 1.55))) * smoothstep(0.1, 0.35, p.z);
  col = mix(col, vec3(1.0, 0.4, 0.62), blush * 0.8);
`;

const panelPaint = /* glsl */ `
  vec2 cell = abs(fract(vec2(p.x * 6.5, p.y * 4.6)) - 0.5);
  float line = smoothstep(0.43, 0.47, max(cell.x, cell.y));
  col = mix(col, INK * 1.4, line * 0.85);
  float gloss = smoothstep(0.05, 0.0, abs(fract((p.x + p.y * 0.7) * 1.4) - 0.5) - 0.42);
  col += vec3(0.55, 0.8, 1.0) * gloss * 0.45 * lit;
`;

export function createMaterials() {
  return {
    body: toonMaterial({
      base: "#ff9ec9",
      shade: "#c96bb4",
      light: "#ffd6ea",
      rim: "#ffe9f7",
      rimAmount: 0.7,
      camFill: 0.3,
      paint: bodyPaint,
    }),
    metal: toonMaterial({ base: "#c9b4ff", shade: "#7b5fc4", light: "#f0e8ff", rim: "#ffffff", camFill: 0.25 }),
    panel: toonMaterial({
      base: "#3f8cff",
      shade: "#2a3fa8",
      light: "#8fd3ff",
      rim: "#bfe8ff",
      camFill: 0.25,
      paint: panelPaint,
      side: THREE.DoubleSide,
    }),
    antenna: toonMaterial({ base: "#c9b4ff", shade: "#7b5fc4", light: "#f0e8ff", rim: "#ffffff", camFill: 0.3 }),
    bulb: toonMaterial({ base: "#ffb3dc", shade: "#ff7ab8", light: "#fff0f8", rim: "#ffffff", emissive: "#ff5fa8", camFill: 0.5 }),
    lightRed: toonMaterial({ base: "#ff3b4f", shade: "#ff3b4f", light: "#ffb0b8", emissive: "#ff1030" }),
    lightGreen: toonMaterial({ base: "#3bffa0", shade: "#3bffa0", light: "#c0ffe0", emissive: "#10ff80" }),
    nozzle: toonMaterial({ base: "#7b5fc4", shade: "#43307f", light: "#c9b4ff", rim: "#d9c8ff", camFill: 0.2 }),
  };
}

const eyeVertex = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
varying vec3 vObj;
void main() {
  vObj = position;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = -mv.xyz;
  gl_Position = projectionMatrix * mv;
}
`;

const eyeFragment = /* glsl */ `
uniform vec2 uLook;
uniform float uBlink;
uniform float uHappy;
uniform float uPupil;
uniform float uTime;
uniform vec3 uLid;
varying vec3 vN;
varying vec3 vV;
varying vec3 vObj;
const vec3 INK = vec3(${new THREE.Color(INK_COLOR).toArray().map((v) => v.toFixed(4)).join(",")});

void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(vV);
  vec2 p = vObj.xy;

  // Sclera: warm white with a lavender shade band.
  vec3 col = vec3(1.0, 0.975, 1.0);
  float shade = smoothstep(0.1, 0.16, dot(p, normalize(vec2(0.55, -0.85))) + 0.12);
  col = mix(col, vec3(0.84, 0.82, 0.97), shade);

    // Iris: three tone bands, darker on top and lighter underneath like painted anime eyes.
  vec2 ip = p - uLook * 0.3;
  float r = length(ip * vec2(1.0, 0.92));
  float irisR = 0.68;
  if (r < irisR) {
    float g = ip.y / irisR;
    vec3 iris = vec3(0.10, 0.12, 0.46);
    iris = mix(iris, vec3(0.2, 0.42, 0.98), smoothstep(0.28, 0.22, g));
    iris = mix(iris, vec3(0.3, 0.88, 1.1), smoothstep(-0.18, -0.24, g) * smoothstep(0.5, 0.42, length(ip - vec2(0.0, -0.3))));
    iris = mix(iris, vec3(0.05, 0.03, 0.2), smoothstep(irisR - 0.08, irisR - 0.05, r));
    float pupil = smoothstep(0.3 * uPupil + 0.012, 0.3 * uPupil, length(ip * vec2(1.0, 0.92)));
    iris = mix(iris, vec3(0.04, 0.02, 0.14), pupil);
    col = iris;
  }

  // Glass highlights stay fixed on the lens while the iris moves underneath.
  float h1 = smoothstep(0.015, 0.0, length((p - vec2(-0.3, 0.34)) * vec2(1.0, 1.35)) - 0.16);
  float h2 = smoothstep(0.015, 0.0, length(p - vec2(0.3, -0.3)) - 0.065);
  col = mix(col, vec3(1.0), max(h1, h2));
  // Tiny sparkle that twinkles.
  vec2 sp = abs(p - vec2(0.42, 0.3));
  float tw = 0.7 + 0.3 * sin(uTime * 3.0);
  float spark = step(pow(sp.x, 0.5) + pow(sp.y, 0.5), 0.2 * tw);
  col = mix(col, vec3(1.0), spark);

  // Eyelids: blink closes top and bottom; the happy squint pushes the lower lid up in an arch.
  float yTop = mix(1.15, -0.02, uBlink);
  float yBot = mix(-1.15, 0.02, uBlink) + uHappy * (1.0 + 0.85 * (1.0 - p.x * p.x));
  float inside = step(p.y, yTop) * step(yBot, p.y);
  float edge = min(abs(p.y - yTop), abs(p.y - yBot));
  float lid = 1.0 - inside;
  float lashTop = smoothstep(0.055, 0.03, abs(p.y - yTop)) * step(yBot, yTop) * step(0.001, uBlink + 0.0);
  float lashBot = smoothstep(0.065, 0.035, abs(p.y - yBot)) * step(yBot, yTop);
  vec3 lidCol = uLid;
  col = mix(col, lidCol, lid);
  float lashMask = max(lashTop, lashBot * step(0.01, uHappy + uBlink));
  col = mix(col, INK, clamp(lashMask, 0.0, 1.0));

  // Glass rim: softly darkens the edge of the lens and adds a cool fresnel.
  float rimDark = smoothstep(0.7, 0.98, length(p));
  col = mix(col, vec3(0.34, 0.26, 0.62), rimDark * 0.55);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  col += vec3(0.5, 0.85, 1.0) * smoothstep(0.4, 0.5, fres) * 0.35;

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export function createEyeMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: eyeVertex,
    fragmentShader: eyeFragment,
    uniforms: {
      uLook: { value: new THREE.Vector2() },
      uBlink: { value: 0 },
      uHappy: { value: 0 },
      uPupil: { value: 1 },
      uTime: shared.uTime,
      uLid: { value: new THREE.Color("#ff9ec9") },
    },
  });
}

const mouthFragment = /* glsl */ `
uniform float uOpen;
varying vec2 vUv;
const vec3 INK = vec3(${new THREE.Color(INK_COLOR).toArray().map((v) => v.toFixed(4)).join(",")});
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float arc = -0.3 + 0.75 * p.x * p.x;
  float inX = smoothstep(1.0, 0.9, abs(p.x));
  float line = smoothstep(0.2, 0.12, abs(p.y - arc)) * inX;
  float depth = uOpen * 0.95 * (1.0 - p.x * p.x);
  float mouth = step(arc - depth, p.y) * step(p.y, arc + 0.04) * inX * step(0.02, uOpen);
  float tongue = mouth * smoothstep(arc - depth * 0.45, arc - depth * 0.6, p.y);
  vec3 col = mix(INK, vec3(1.0, 0.45, 0.65), tongue);
  float a = max(line * (1.0 - smoothstep(0.0, 0.25, uOpen)), mouth);
  if (a < 0.05) discard;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

export function createMouthMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: mouthFragment,
    uniforms: { uOpen: { value: 0 } },
    transparent: true,
    depthWrite: false,
  });
}

const flameVertex = /* glsl */ `
varying float vY;
varying vec3 vObj;
void main() {
  vY = -position.y;
  vObj = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const flameFragment = /* glsl */ `
uniform float uTime;
uniform float uPower;
varying float vY;
varying vec3 vObj;
void main() {
  float flick = 0.5 + 0.5 * sin(uTime * 40.0 + vObj.x * 20.0 + vObj.z * 20.0);
  float t = clamp(vY + flick * 0.06 * vY, 0.0, 1.0);
  vec3 col = vec3(1.0, 0.95, 0.75);
  col = mix(col, vec3(1.0, 0.55, 0.75), step(0.32, t));
  col = mix(col, vec3(0.75, 0.45, 1.0), step(0.66, t));
  gl_FragColor = vec4(col * (1.05 + uPower * 0.25), 1.0);
  #include <colorspace_fragment>
}
`;

export function createFlameMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: flameVertex,
    fragmentShader: flameFragment,
    uniforms: { uTime: shared.uTime, uPower: { value: 0 } },
    side: THREE.DoubleSide,
    transparent: false,
  });
}

export function createGeometries() {
  const body = new THREE.SphereGeometry(1, 56, 40);
  const eye = new THREE.SphereGeometry(1, 48, 36);
  const socket = new THREE.TorusGeometry(1, 0.1, 14, 56);
  const arm = new THREE.CylinderGeometry(0.065, 0.065, 0.42, 12);
  arm.rotateZ(Math.PI / 2);
  arm.translate(0.21, 0, 0);
  const nozzle = new THREE.CylinderGeometry(0.17, 0.12, 0.24, 18);
  const lamp = new THREE.SphereGeometry(1, 16, 12);

  const shape = new THREE.Shape();
  const w = 0.86;
  const h = 0.52;
  const r = 0.13;
  shape.moveTo(r, -h / 2);
  shape.lineTo(w - r, -h / 2);
  shape.quadraticCurveTo(w, -h / 2, w, -h / 2 + r);
  shape.lineTo(w, h / 2 - r);
  shape.quadraticCurveTo(w, h / 2, w - r, h / 2);
  shape.lineTo(r, h / 2);
  shape.quadraticCurveTo(0, h / 2, 0, h / 2 - r);
  shape.lineTo(0, -h / 2 + r);
  shape.quadraticCurveTo(0, -h / 2, r, -h / 2);
  let panel: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    bevelSegments: 3,
    curveSegments: 8,
  });
  panel.translate(0, 0, -0.03);
  panel.deleteAttribute("uv");
  panel.deleteAttribute("normal");
  panel = mergeVertices(panel);
  panel.computeVertexNormals();

  const flame = new THREE.ConeGeometry(0.19, 1, 16, 1, true);
  flame.rotateX(Math.PI);
  flame.translate(0, -0.5, 0);

  const mouth = new THREE.PlaneGeometry(0.34, 0.2);

  return { body, eye, socket, arm, nozzle, lamp, panel, flame, mouth };
}

/** A tapered tube whose centerline is rewritten every frame, used for the bendy antenna. */
export class BendyTube {
  readonly geometry: THREE.BufferGeometry;
  private readonly rings: number;
  private readonly sides: number;
  private readonly positions: Float32Array;
  private readonly normals: Float32Array;
  private readonly radius: (t: number) => number;

  constructor(rings: number, sides: number, radius: (t: number) => number) {
    this.rings = rings;
    this.sides = sides;
    this.radius = radius;
    this.positions = new Float32Array(rings * sides * 3);
    this.normals = new Float32Array(rings * sides * 3);
    const indices: number[] = [];
    for (let i = 0; i < rings - 1; i++) {
      for (let j = 0; j < sides; j++) {
        const a = i * sides + j;
        const b = i * sides + ((j + 1) % sides);
        const c = (i + 1) * sides + j;
        const d = (i + 1) * sides + ((j + 1) % sides);
        indices.push(a, b, c, b, d, c);
      }
    }
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setAttribute("normal", new THREE.BufferAttribute(this.normals, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setIndex(indices);
  }

  update(points: THREE.Vector3[]) {
    const tangent = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const binormal = new THREE.Vector3();
    const reference = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < this.rings; i++) {
      const prev = points[Math.max(0, i - 1)];
      const next = points[Math.min(this.rings - 1, i + 1)];
      tangent.subVectors(next, prev).normalize();
      normal.crossVectors(tangent, reference).normalize();
      binormal.crossVectors(tangent, normal).normalize();
      const radius = this.radius(i / (this.rings - 1));
      for (let j = 0; j < this.sides; j++) {
        const angle = (j / this.sides) * Math.PI * 2;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const nx = normal.x * cos + binormal.x * sin;
        const ny = normal.y * cos + binormal.y * sin;
        const nz = normal.z * cos + binormal.z * sin;
        const k = (i * this.sides + j) * 3;
        this.positions[k] = points[i].x + nx * radius;
        this.positions[k + 1] = points[i].y + ny * radius;
        this.positions[k + 2] = points[i].z + nz * radius;
        this.normals[k] = nx;
        this.normals[k + 1] = ny;
        this.normals[k + 2] = nz;
      }
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
  }
}
