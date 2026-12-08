import * as THREE from "three";
import { INK_COLOR } from "./constants";

/** Uniforms every toon material shares, so the Sun slider and resize update everything at once. */
export const shared = {
  uSunDir: { value: new THREE.Vector3(0.62, 0.42, 0.66).normalize() },
  uTime: { value: 0 },
  // 0 in daylight, 1 at night: windows and lamps glow, stars and city lights fade in.
  uNight: { value: 0 },
  // 2 / viewport size in CSS pixels: converts an outline width in pixels to clip space.
  uInvRes: { value: new THREE.Vector2(2 / 1280, 2 / 720) },
};

const toonVertex = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
varying vec3 vObj;
varying vec3 vTint;
varying float vEmit;
#ifdef USE_WINDOWS
attribute float aEmit;
#endif
void main() {
  vec4 p4 = vec4(position, 1.0);
  vec3 nrm = normal;
  #ifdef USE_INSTANCING
    p4 = instanceMatrix * p4;
    nrm = mat3(instanceMatrix) * nrm;
  #endif
  vObj = position;
  vec4 mv = modelViewMatrix * p4;
  vN = normalize(normalMatrix * nrm);
  vV = -mv.xyz;
  vTint = vec3(1.0);
  #ifdef USE_COLOR
    vTint = color;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vTint *= instanceColor;
  #endif
  vEmit = 0.0;
  #ifdef USE_WINDOWS
    vEmit = aEmit;
  #endif
  gl_Position = projectionMatrix * mv;
}
`;

function toonFragment(paint: string) {
  return /* glsl */ `
uniform vec3 uBase;
uniform vec3 uShade;
uniform vec3 uLight;
uniform vec3 uRim;
uniform float uRimAmt;
uniform float uCamFill;
uniform vec3 uEmit;
uniform vec3 uSunDir;
uniform float uTime;
uniform float uNight;
varying vec3 vN;
varying vec3 vV;
varying vec3 vObj;
varying vec3 vTint;
varying float vEmit;
const vec3 INK = vec3(${new THREE.Color(INK_COLOR).toArray().map((v) => v.toFixed(4)).join(",")});
${paint ? `void paint(inout vec3 col, vec3 p, vec3 n, float lit) {\n${paint}\n}` : ""}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(vV);
  vec3 L = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
  float d = mix(dot(n, L), dot(n, normalize(vec3(-0.35, 0.65, 0.65))), uCamFill);
  float lit = smoothstep(-0.06, 0.05, d);
  float hi = smoothstep(0.55, 0.6, d);
  vec3 base = uBase * vTint;
  vec3 col = mix(uShade * vTint, base, lit);
  col = mix(col, uLight * vTint, hi * 0.9);
  ${paint ? "paint(col, vObj, n, lit);" : ""}
  float rim = pow(1.0 - max(dot(n, v), 0.0), 2.6);
  col += uRim * smoothstep(0.5, 0.58, rim) * uRimAmt * (0.4 + 0.6 * lit);
  col += uEmit;
  if (vEmit > 0.5) {
    vec3 glass = mix(vec3(0.22, 0.3, 0.55), vec3(0.72, 0.88, 1.0), lit);
    col = mix(glass, vec3(1.0, 0.78, 0.4) * 1.9, uNight);
  }
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
}

export interface ToonOptions {
  base: string;
  shade?: string;
  light?: string;
  rim?: string;
  rimAmount?: number;
  camFill?: number;
  emissive?: string;
  /** GLSL body of `paint(inout vec3 col, vec3 p, vec3 n, float lit)` for decals in object space. */
  paint?: string;
  side?: THREE.Side;
  /** Multiply by a per-vertex `color` attribute (used by merged buildings and trees). */
  vertexColors?: boolean;
  /** Vertices with `aEmit = 1` render as windows: pale glass by day, warm light at night. */
  windows?: boolean;
}

export function toonMaterial(options: ToonOptions) {
  const base = new THREE.Color(options.base);
  const shade = options.shade
    ? new THREE.Color(options.shade)
    : base.clone().multiplyScalar(0.6).lerp(new THREE.Color("#3a2a86"), 0.28);
  const light = options.light ? new THREE.Color(options.light) : base.clone().lerp(new THREE.Color("#ffffff"), 0.42);
  return new THREE.ShaderMaterial({
    vertexShader: toonVertex,
    fragmentShader: toonFragment(options.paint ?? ""),
    side: options.side ?? THREE.FrontSide,
    vertexColors: options.vertexColors ?? false,
    defines: options.windows ? { USE_WINDOWS: "" } : {},
    uniforms: {
      uBase: { value: base },
      uShade: { value: shade },
      uLight: { value: light },
      uRim: { value: new THREE.Color(options.rim ?? "#9fd8ff") },
      uRimAmt: { value: options.rimAmount ?? 0.55 },
      uCamFill: { value: options.camFill ?? 0 },
      uEmit: { value: new THREE.Color(options.emissive ?? "#000000") },
      uSunDir: shared.uSunDir,
      uTime: shared.uTime,
      uNight: shared.uNight,
    },
  });
}

const outlineVertex = /* glsl */ `
uniform float uPx;
uniform vec2 uInvRes;
void main() {
  vec4 p4 = vec4(position, 1.0);
  vec3 nrm = normal;
  #ifdef USE_INSTANCING
    p4 = instanceMatrix * p4;
    nrm = mat3(instanceMatrix) * nrm;
  #endif
  vec4 mv = modelViewMatrix * p4;
  vec3 n = normalize(normalMatrix * nrm);
  vec4 clip = projectionMatrix * mv;
  vec2 dir = (projectionMatrix * vec4(n, 0.0)).xy;
  float l = length(dir);
  dir = l > 1e-4 ? dir / l : vec2(0.0);
  clip.xy += dir * uInvRes * uPx * clip.w;
  gl_Position = clip;
}
`;

const outlineFragment = /* glsl */ `
uniform vec3 uColor;
void main() {
  gl_FragColor = vec4(uColor, 1.0);
  #include <colorspace_fragment>
}
`;

const outlineCache = new Map<string, THREE.ShaderMaterial>();

/** Inverted-hull ink outline with a constant on-screen width. */
export function outlineMaterial(px = 2.6, color = INK_COLOR) {
  const key = `${px}|${color}`;
  let material = outlineCache.get(key);
  if (!material) {
    material = new THREE.ShaderMaterial({
      vertexShader: outlineVertex,
      fragmentShader: outlineFragment,
      side: THREE.BackSide,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uPx: { value: px },
        uInvRes: shared.uInvRes,
      },
    });
    outlineCache.set(key, material);
  }
  return material;
}
