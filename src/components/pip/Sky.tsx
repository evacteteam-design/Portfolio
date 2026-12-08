"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { flight } from "@/lib/pip/state";
import { shared, toonMaterial } from "@/lib/pip/toon";
import { getView } from "@/lib/pip/view";

const skyUniforms = {
  uUp: { value: new THREE.Vector3(0, 1, 0) },
};

const sunTangentRef = new THREE.Vector3(0.35, 0.15, 1).normalize();
const tmpTangent = new THREE.Vector3();
const tmpTarget = new THREE.Vector3();
const MOON_DIR = new THREE.Vector3(-0.55, 0.5, -0.67).normalize();

/** Turns the Sun slider into a sun direction over Pip's local horizon, and the night factor. */
export function SunController() {
  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05);
    const sun = getView().sun;
    const elevation = -0.9 + 2.3 * Math.pow(sun, 0.8);
    tmpTangent.copy(sunTangentRef).addScaledVector(flight.up, -sunTangentRef.dot(flight.up));
    if (tmpTangent.lengthSq() < 1e-4) tmpTangent.set(1, 0, 0).addScaledVector(flight.up, -flight.up.x);
    tmpTangent.normalize();
    tmpTarget.copy(flight.up).multiplyScalar(Math.sin(elevation)).addScaledVector(tmpTangent, Math.cos(elevation));
    shared.uSunDir.value.lerp(tmpTarget, 1 - Math.exp(-dt * 2.2)).normalize();
    skyUniforms.uUp.value.lerp(flight.up, 1 - Math.exp(-dt * 3)).normalize();
    const localSun = shared.uSunDir.value.dot(flight.up);
    const targetNight = 1 - THREE.MathUtils.smoothstep(localSun, -0.14, 0.22);
    shared.uNight.value += (targetNight - shared.uNight.value) * (1 - Math.exp(-dt * 4));
  }, -3);
  return null;
}

const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const skyFragment = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uUp;
uniform float uNight;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float v = dot(d, uUp);
  // Painterly gradient: the vertical blend is partly snapped into soft bands.
  float banded = mix(v, floor(v * 7.0 + 0.5) / 7.0, 0.6);
  float day = 1.0 - uNight;
  vec3 nightTop = vec3(0.02, 0.03, 0.16);
  vec3 nightMid = vec3(0.12, 0.06, 0.38);
  vec3 nightLow = vec3(0.4, 0.15, 0.55);
  vec3 dayTop = vec3(0.24, 0.46, 0.88);
  vec3 dayMid = vec3(0.56, 0.72, 0.98);
  vec3 dayLow = vec3(1.0, 0.76, 0.84);
  vec3 top = mix(nightTop, dayTop, day);
  vec3 mid = mix(nightMid, dayMid, day);
  vec3 low = mix(nightLow, dayLow, day);
  vec3 col = mix(low, mid, smoothstep(-0.25, 0.25, banded));
  col = mix(col, top, smoothstep(0.15, 0.85, banded));
  float s = max(dot(d, normalize(uSunDir)), 0.0);
  float sunHalo = step(0.93, s) * 0.12 + step(0.985, s) * 0.18 + pow(s, 6.0) * 0.28;
  col += vec3(1.0, 0.66, 0.44) * sunHalo;
  col = mix(col, vec3(1.0, 0.97, 0.86), step(0.9988, s));
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

const nebulaFragment = /* glsl */ `
uniform vec3 uUp;
uniform float uNight;
uniform float uTime;
uniform float uSeed;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uScale;
varying vec3 vDir;
float hash31(vec3 p) {
  p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float vnoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash31(i), hash31(i + vec3(1, 0, 0)), f.x), mix(hash31(i + vec3(0, 1, 0)), hash31(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash31(i + vec3(0, 0, 1)), hash31(i + vec3(1, 0, 1)), f.x), mix(hash31(i + vec3(0, 1, 1)), hash31(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float fbm3(vec3 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + 7.1;
    a *= 0.5;
  }
  return s / 0.9375;
}
void main() {
  vec3 d = normalize(vDir);
  float n = fbm3(d * uScale + uSeed + vec3(uTime * 0.004, 0.0, 0.0));
  // Cel-shaded cloud bands with an inner, brighter band.
  float outer = smoothstep(0.5, 0.52, n);
  float inner = smoothstep(0.62, 0.64, n);
  float horizonMask = smoothstep(-0.2, 0.2, dot(d, uUp));
  vec3 col = mix(uColorA, uColorB, inner);
  float a = outer * (0.32 + 0.22 * inner) * horizonMask * (0.12 + 0.88 * uNight);
  if (a < 0.01) discard;
  gl_FragColor = vec4(col, a);
  #include <colorspace_fragment>
}
`;

const starVertex = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uScale;
uniform float uNight;
uniform vec3 uUp;
varying float vTw;
varying float vKeep;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vTw = 0.55 + 0.45 * sin(uTime * (1.2 + aPhase) + aPhase * 40.0);
  float height = dot(normalize(position), uUp);
  vKeep = step(aPhase, 0.12 + uNight * 0.88) * smoothstep(-0.12, 0.05, height);
  gl_PointSize = aSize * (0.75 + 0.5 * vTw) * uScale;
  gl_Position = projectionMatrix * mv;
}
`;

const starFragment = /* glsl */ `
varying float vTw;
varying float vKeep;
void main() {
  if (vKeep < 0.5) discard;
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float star = pow(abs(p.x), 0.5) + pow(abs(p.y), 0.5);
  float a = max(step(star, 1.0 * vTw + 0.2), step(length(p), 0.14));
  if (a < 0.5) discard;
  gl_FragColor = vec4(vec3(1.0, 0.96, 0.9) * (0.9 + vTw * 0.9), 1.0);
  #include <colorspace_fragment>
}
`;

const glowFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uCore;
varying vec2 vUv;
void main() {
  float r = length(vUv * 2.0 - 1.0);
  float halo = smoothstep(1.0, 0.0, r);
  float a = pow(halo, 2.4) * 0.65 + step(r, uCore) * 0.9;
  gl_FragColor = vec4(uColor * a, a);
  #include <colorspace_fragment>
}
`;

const NEBULAE = [
  { radius: 520, parallax: 1.0, seed: 3.1, scale: 1.9, a: "#ff7ac0", b: "#ffd0ec", order: -8 },
  { radius: 680, parallax: 0.55, seed: 17.4, scale: 2.4, a: "#6a4cff", b: "#b9a2ff", order: -9 },
  { radius: 860, parallax: 0.22, seed: 41.7, scale: 3.0, a: "#2ab7e8", b: "#9cf0ff", order: -10 },
] as const;

function Billboard({ color, size, core, direction, distance }: { color: string; size: number; core: number; direction: THREE.Vector3 | "sun"; distance: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: glowFragment,
        uniforms: { uColor: { value: new THREE.Color(color) }, uCore: { value: core } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [color, core],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ camera }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const dir = direction === "sun" ? shared.uSunDir.value : direction;
    mesh.position.copy(camera.position).addScaledVector(dir, distance);
    mesh.quaternion.copy(camera.quaternion);
  });
  return (
    <mesh ref={ref} material={material} renderOrder={-7} frustumCulled={false}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
}

function Moon() {
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      toonMaterial({
        base: "#f7efe0",
        shade: "#8c7fc4",
        light: "#ffffff",
        rim: "#ffe9f7",
        rimAmount: 0.5,
        camFill: 0.15,
        paint: /* glsl */ `
          vec3 q = p * 5.0;
          float crater = smoothstep(0.34, 0.3, length(fract(q.xy + vec2(0.31, 0.12)) - 0.5)) * step(0.0, p.z);
          crater += smoothstep(0.2, 0.17, length(fract(q.yz * 1.7 + 0.4) - 0.5)) * step(0.0, p.x);
          col = mix(col, col * vec3(0.78, 0.74, 0.95), clamp(crater, 0.0, 1.0) * 0.8);
        `,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ camera }) => {
    const mesh = ref.current;
    if (!mesh) return;
    mesh.position.copy(camera.position).multiplyScalar(0.03).addScaledVector(MOON_DIR, 1250);
    mesh.lookAt(camera.position);
  });
  return (
    <mesh ref={ref} material={material} renderOrder={-6} frustumCulled={false}>
      <sphereGeometry args={[78, 48, 32]} />
    </mesh>
  );
}

export function Sky({ starCount }: { starCount: number }) {
  const dome = useRef<THREE.Mesh>(null);
  const stars = useRef<THREE.Points>(null);
  const layers = useRef<(THREE.Mesh | null)[]>([]);

  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: { uSunDir: shared.uSunDir, uUp: skyUniforms.uUp, uNight: shared.uNight },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );
  const nebulaMaterials = useMemo(
    () =>
      NEBULAE.map(
        (layer) =>
          new THREE.ShaderMaterial({
            vertexShader: skyVertex,
            fragmentShader: nebulaFragment,
            uniforms: {
              uUp: skyUniforms.uUp,
              uNight: shared.uNight,
              uTime: shared.uTime,
              uSeed: { value: layer.seed },
              uScale: { value: layer.scale },
              uColorA: { value: new THREE.Color(layer.a) },
              uColorB: { value: new THREE.Color(layer.b) },
            },
            side: THREE.BackSide,
            transparent: true,
            depthWrite: false,
          }),
      ),
    [],
  );
  const { starGeometry, starMaterial } = useMemo(() => {
    let seed = 1234567;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const positions = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    const phases = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      const z = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const ring = Math.sqrt(1 - z * z);
      positions.set([Math.cos(angle) * ring * 1100, z * 1100, Math.sin(angle) * ring * 1100], i * 3);
      sizes[i] = 0.004 + Math.pow(random(), 4) * 0.014;
      phases[i] = random();
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));
    const material = new THREE.ShaderMaterial({
      vertexShader: starVertex,
      fragmentShader: starFragment,
      uniforms: { uTime: shared.uTime, uScale: { value: 900 }, uNight: shared.uNight, uUp: skyUniforms.uUp },
      depthWrite: false,
    });
    return { starGeometry: geometry, starMaterial: material };
  }, [starCount]);

  useEffect(
    () => () => {
      skyMaterial.dispose();
      nebulaMaterials.forEach((material) => material.dispose());
      starGeometry.dispose();
      starMaterial.dispose();
    },
    [skyMaterial, nebulaMaterials, starGeometry, starMaterial],
  );

  useFrame(({ camera, size }) => {
    dome.current?.position.copy(camera.position);
    stars.current?.position.copy(camera.position);
    starMaterial.uniforms.uScale.value = size.height;
    NEBULAE.forEach((layer, i) => {
      layers.current[i]?.position.copy(camera.position).multiplyScalar(1 - layer.parallax);
    });
  });

  return (
    <>
      <mesh ref={dome} material={skyMaterial} renderOrder={-12} frustumCulled={false}>
        <sphereGeometry args={[1500, 32, 20]} />
      </mesh>
      {NEBULAE.map((layer, i) => (
        <mesh key={layer.seed} ref={(m) => { layers.current[i] = m; }} material={nebulaMaterials[i]} renderOrder={layer.order} frustumCulled={false}>
          <sphereGeometry args={[layer.radius, 48, 32]} />
        </mesh>
      ))}
      <points ref={stars} geometry={starGeometry} material={starMaterial} frustumCulled={false} renderOrder={-11} />
      <Billboard color="#ffb878" size={520} core={0.07} direction="sun" distance={1300} />
      <Billboard color="#c9d4ff" size={460} core={0} direction={MOON_DIR} distance={1240} />
      <Moon />
    </>
  );
}
