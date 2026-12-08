"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { EARTH_RADIUS, ORBIT_RADIUS } from "@/lib/pip/constants";
import { flight } from "@/lib/pip/state";
import { particles } from "@/lib/pip/particles";
import { shared, toonMaterial } from "@/lib/pip/toon";

const skyVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const skyFragment = /* glsl */ `
uniform vec3 uSunDir;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float h = d.y * 0.5 + 0.5;
  vec3 deep = vec3(0.025, 0.05, 0.22);
  vec3 purple = vec3(0.22, 0.1, 0.5);
  vec3 pink = vec3(0.85, 0.3, 0.62);
  vec3 col = mix(deep, purple, smoothstep(0.2, 0.75, h));
  float sun = max(dot(d, normalize(uSunDir)), 0.0);
  col = mix(col, pink, smoothstep(0.35, 0.95, pow(sun, 3.0)) * 0.7);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

const starVertex = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uScale;
varying float vTw;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vTw = 0.55 + 0.45 * sin(uTime * (1.2 + aPhase) + aPhase * 40.0);
  gl_PointSize = aSize * (0.75 + 0.5 * vTw) * uScale;
  gl_Position = projectionMatrix * mv;
}
`;

const starFragment = /* glsl */ `
varying float vTw;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float star = pow(abs(p.x), 0.5) + pow(abs(p.y), 0.5);
  float a = max(step(star, 1.0 * vTw + 0.2), step(length(p), 0.14));
  if (a < 0.5) discard;
  gl_FragColor = vec4(vec3(1.0, 0.96, 0.9) * (0.9 + vTw * 0.9), 1.0);
  #include <colorspace_fragment>
}
`;

function Sky() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        uniforms: { uSunDir: shared.uSunDir },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );
  return (
    <mesh material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[900, 32, 20]} />
    </mesh>
  );
}

function Stars({ count }: { count: number }) {
  const { geometry, material } = useMemo(() => {
    // Seeded so the sky is identical on every render and every visit.
    let seed = 1234567;
    const random = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const z = random() * 2 - 1;
      const angle = random() * Math.PI * 2;
      const ring = Math.sqrt(1 - z * z);
      positions.set([Math.cos(angle) * ring * 700, z * 700, Math.sin(angle) * ring * 700], i * 3);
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
      uniforms: { uTime: shared.uTime, uScale: { value: 900 } },
      depthWrite: false,
    });
    return { geometry, material };
  }, [count]);
  useFrame(({ size }) => {
    material.uniforms.uScale.value = size.height;
  });
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={-9} />;
}

/** Placeholder planet until the painted Earth lands in stage 2. */
function Planet() {
  const material = useMemo(
    () =>
      toonMaterial({
        base: "#3a8fe0",
        shade: "#2a3a9a",
        light: "#8fd3ff",
        rim: "#7fe0ff",
        rimAmount: 0.9,
        paint: /* glsl */ `
          float land = step(0.15, sin(p.x * 7.0) * sin(p.y * 6.0 + 1.0) * sin(p.z * 8.0 + 2.0));
          vec3 landCol = mix(vec3(0.3, 0.2, 0.5), vec3(0.45, 0.8, 0.45), lit);
          col = mix(col, landCol, land);
        `,
      }),
    [],
  );
  return (
    <mesh material={material}>
      <sphereGeometry args={[EARTH_RADIUS, 96, 64]} />
    </mesh>
  );
}

/** Test beacons so Pip's gaze and sparkles can be checked before real topic stars arrive. */
function DemoBeacons() {
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  const placements = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const base = new THREE.Vector3(0, 1, 0);
    const offsets: [number, number][] = [[0.0, -0.26], [0.22, -0.4], [-0.2, -0.55]];
    for (const [x, z] of offsets) {
      out.push(base.clone().add(new THREE.Vector3(x, 0, z)).normalize().multiplyScalar(ORBIT_RADIUS + 1.5));
    }
    return out;
  }, []);
  const material = useMemo(
    () => toonMaterial({ base: "#bfe6ff", shade: "#6fb0ff", light: "#ffffff", emissive: "#5fb8ff", rim: "#ffffff" }),
    [],
  );
  const spark = useMemo(() => new THREE.Color("#bfe6ff"), []);
  useFrame(({ clock }) => {
    let nearest: THREE.Vector3 | null = null;
    let best = 38;
    placements.forEach((p, i) => {
      const mesh = refs.current[i];
      if (mesh) mesh.position.copy(p).addScaledVector(p.clone().normalize(), Math.sin(clock.elapsedTime * 2 + i) * 0.35);
      const d = p.distanceTo(flight.pos);
      if (d < best) {
        best = d;
        nearest = p;
      }
      if (d < 6 && Math.random() < 0.05) particles.burst(p, 6, 4, spark);
    });
    flight.lookTarget = nearest;
  });
  return (
    <>
      {placements.map((p, i) => (
        <mesh key={i} ref={(m) => { refs.current[i] = m; }} material={material} position={p}>
          <sphereGeometry args={[0.9, 24, 18]} />
        </mesh>
      ))}
    </>
  );
}

export function Backdrop({ starCount }: { starCount: number }) {
  return (
    <>
      <Sky />
      <Stars count={starCount} />
      <Planet />
      <DemoBeacons />
    </>
  );
}
