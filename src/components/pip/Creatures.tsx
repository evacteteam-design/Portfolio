"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { EARTH_RADIUS, INK_COLOR } from "@/lib/pip/constants";
import { CREATURES, type CreatureSpec } from "@/lib/pip/creatures";
import { creatureFrames } from "@/lib/pip/labels";
import { particles } from "@/lib/pip/particles";
import { flight } from "@/lib/pip/state";
import { meetCreature, session } from "@/lib/pip/topicState";
import { angleBetween, getWorld, mulberry32 } from "@/lib/pip/world";

const MAX_POINTS = 16;
const MAX_EDGES = 20;

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragment = /* glsl */ `
uniform vec2 uPts[${MAX_POINTS}];
uniform vec2 uEdges[${MAX_EDGES}];
uniform float uPointCount;
uniform float uEdgeCount;
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uTime;
uniform float uBlink;
uniform float uHappy;
uniform vec2 uFace;
uniform float uFaceScale;
uniform vec2 uLook;
uniform float uOpacity;
varying vec2 vUv;
const vec3 INK = vec3(${new THREE.Color(INK_COLOR).toArray().map((v) => v.toFixed(4)).join(",")});

float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-5), 0.0, 1.0);
  return length(pa - ba * h);
}

float starShape(vec2 q) {
  return step(pow(abs(q.x), 0.5) + pow(abs(q.y), 0.5), 1.0);
}

void main() {
  vec2 p = (vUv - 0.5) * 2.4;
  float d = 1e3;
  for (int i = 0; i < ${MAX_EDGES}; i++) {
    if (float(i) >= uEdgeCount) break;
    vec2 e = uEdges[i];
    d = min(d, sdSeg(p, uPts[int(e.x)], uPts[int(e.y)]));
  }
  vec3 lineCol = mix(uColA, uColB, clamp(p.y * 0.5 + 0.5, 0.0, 1.0));
  float w = 0.062;
  vec3 col = lineCol;
  float a = exp(-d * 5.5) * 0.38;
  float ink = smoothstep(w + 0.05, w + 0.035, d);
  col = mix(col, INK, ink);
  a = max(a, ink);
  float line = smoothstep(w, w - 0.014, d);
  col = mix(col, lineCol, line);
  col = mix(col, vec3(1.0), smoothstep(w * 0.42, w * 0.3, d) * 0.85);

  // Star nodes that twinkle.
  for (int i = 0; i < ${MAX_POINTS}; i++) {
    if (float(i) >= uPointCount) break;
    float tw = 0.8 + 0.25 * sin(uTime * 2.2 + float(i) * 1.9);
    float r = 0.125 * tw;
    vec2 q = (p - uPts[i]) / r;
    float back = starShape(q / 1.4);
    float front = starShape(q);
    col = mix(col, INK, back * 0.95);
    a = max(a, back);
    col = mix(col, vec3(1.0, 0.98, 0.9), front);
  }

  // Face: two big shiny eyes that follow Pip, rosy cheeks and a smile.
  float fs = uFaceScale;
  vec3 faceCol = vec3(0.0);
  float faceA = 0.0;
  for (int s = 0; s < 2; s++) {
    float sx = s == 0 ? -1.0 : 1.0;
    vec2 c = uFace + vec2(sx * 0.12 * fs, 0.0);
    float rx = 0.085 * fs;
    float ry = rx * mix(1.15, 0.12, max(uBlink, uHappy * 0.55));
    vec2 q = (p - c) / vec2(rx, max(ry, 0.004));
    float len = length(q);
    float ring = smoothstep(1.35, 1.2, len);
    float eye = smoothstep(1.0, 0.92, len);
    float pupil = smoothstep(0.62, 0.55, length((p - c - uLook * rx * 0.35) / vec2(rx, max(ry, 0.004))));
    float shine = smoothstep(0.2, 0.14, length((p - c - vec2(-0.25, 0.3) * rx) / rx));
    faceCol = mix(faceCol, INK, ring);
    faceA = max(faceA, ring);
    faceCol = mix(faceCol, vec3(1.0), eye);
    faceCol = mix(faceCol, vec3(0.1, 0.08, 0.3), pupil * eye);
    faceCol = mix(faceCol, vec3(1.0), shine * eye);
  }
  vec2 m = p - (uFace + vec2(0.0, -0.17 * fs));
  float arc = abs(length(vec2(m.x, m.y * 1.1 - 0.075 * fs)) - 0.1 * fs);
  float smile = smoothstep(0.022 * fs + 0.006, 0.014 * fs, arc) * step(m.y, -0.005 * fs);
  faceCol = mix(faceCol, INK, smile);
  faceA = max(faceA, smile);
  float cheek = smoothstep(0.05 * fs, 0.02 * fs, min(length(p - uFace - vec2(-0.21 * fs, -0.09 * fs)), length(p - uFace - vec2(0.21 * fs, -0.09 * fs))));
  faceCol = mix(faceCol, vec3(1.0, 0.45, 0.65), cheek * 0.8);
  faceA = max(faceA, cheek * 0.8);
  col = mix(col, faceCol, faceA);
  a = max(a, faceA);

  a *= uOpacity;
  if (a < 0.02) discard;
  gl_FragColor = vec4(col * (1.0 + 0.25 * (1.0 - ink)), a);
  #include <colorspace_fragment>
}
`;

interface Spot {
  spec: CreatureSpec;
  dir: THREE.Vector3;
  axis: THREE.Vector3;
  speed: number;
  altitude: number;
  phase: number;
}

function buildSpots(): Spot[] {
  const random = mulberry32(777);
  const start = getWorld().start.dir;
  const spots: Spot[] = [];
  for (let attempt = 0; attempt < 600 && spots.length < CREATURES.length; attempt++) {
    const z = random() * 2 - 1;
    const phi = random() * Math.PI * 2;
    const ring = Math.sqrt(1 - z * z);
    const dir = new THREE.Vector3(Math.cos(phi) * ring, z, Math.sin(phi) * ring);
    const spaced = spots.every((spot) => angleBetween(spot.dir, dir) > 0.7);
    // The first creature sits fairly near the start so a new visitor spots one quickly.
    const fromStart = angleBetween(start, dir);
    const placed = spots.length === 0 ? fromStart > 0.4 && fromStart < 0.75 : fromStart > 0.3;
    if (!spaced || !placed) continue;
    const axis = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(random() - 0.5, random() - 0.5, random() - 0.5)).normalize();
    spots.push({
      spec: CREATURES[spots.length],
      dir,
      axis,
      speed: (random() < 0.5 ? -1 : 1) * (0.004 + random() * 0.006),
      altitude: 34 + random() * 22,
      phase: random() * 10,
    });
  }
  return spots;
}

const tmp = new THREE.Vector3();
const tmpOther = new THREE.Vector3();
const tmpQuat = new THREE.Quaternion();
const tmpProject = new THREE.Vector3();
const SIZE = 17;

function Creature({ spot }: { spot: Spot }) {
  const mesh = useRef<THREE.Mesh>(null);
  const dir = useMemo(() => spot.dir.clone(), [spot]);
  const state = useRef({ blink: 0, nextBlink: 2.5, blinkT: -1, sparkle: 0 });
  const pts = useMemo(() => Array.from({ length: MAX_POINTS }, (_, i) => new THREE.Vector2(...(spot.spec.points[i] ?? [0, 0]))), [spot]);
  const material = useMemo(() => {
    const edges = Array.from({ length: MAX_EDGES }, (_, i) => new THREE.Vector2(...(spot.spec.edges[i] ?? [0, 0])));
    return new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uPts: { value: pts },
        uEdges: { value: edges },
        uPointCount: { value: spot.spec.points.length },
        uEdgeCount: { value: spot.spec.edges.length },
        uColA: { value: new THREE.Color(spot.spec.colors[0]) },
        uColB: { value: new THREE.Color(spot.spec.colors[1]) },
        uTime: { value: 0 },
        uBlink: { value: 0 },
        uHappy: { value: 0 },
        uFace: { value: new THREE.Vector2(...spot.spec.face) },
        uFaceScale: { value: spot.spec.faceScale },
        uLook: { value: new THREE.Vector2() },
        uOpacity: { value: 1 },
      },
    });
  }, [spot, pts]);
  useEffect(() => () => material.dispose(), [material]);
  const sparkleColor = useMemo(() => new THREE.Color(spot.spec.colors[1]), [spot]);

  useFrame(({ camera, clock, size }, dtRaw) => {
    const m = mesh.current;
    if (!m) return;
    const dt = Math.min(dtRaw, 0.05);
    const t = clock.elapsedTime;
    const s = state.current;
    if (!flight.reducedMotion) {
      tmpQuat.setFromAxisAngle(spot.axis, spot.speed * dt);
      dir.applyQuaternion(tmpQuat);
    }
    const alt = spot.altitude + (flight.reducedMotion ? 0 : Math.sin(t * 0.6 + spot.phase) * 1.4);
    m.position.copy(dir).multiplyScalar(EARTH_RADIUS + alt);
    m.quaternion.copy(camera.quaternion);
    m.scale.setScalar(SIZE);

    const distance = m.position.distanceTo(flight.pos);
    if (process.env.NODE_ENV !== "production") {
      const debug = ((window as unknown as { __pipCreatures?: Record<string, THREE.Vector3> }).__pipCreatures ??= {});
      debug[spot.spec.id] = m.position;
    }
    const close = THREE.MathUtils.clamp(1 - (distance - 30) / 60, 0, 1);
    const u = material.uniforms;
    u.uTime.value = flight.reducedMotion ? 0 : t;
    // Idle wiggle that grows into a wave when Pip is nearby.
    const amp = flight.reducedMotion ? 0 : 0.025 + close * 0.06;
    spot.spec.points.forEach(([x, y], i) => {
      const reach = Math.min(1, Math.hypot(x, y) * 1.1);
      pts[i].set(x + Math.sin(t * 1.3 + i * 1.7 + spot.phase) * amp * reach, y + Math.cos(t * 1.1 + i * 2.3 + spot.phase) * amp * reach);
    });
    // Blink, and glance toward Pip.
    s.nextBlink -= dt;
    if (s.nextBlink <= 0 && s.blinkT < 0) s.blinkT = 0;
    if (s.blinkT >= 0) {
      s.blinkT += dt * 9;
      s.blink = Math.sin(Math.min(1, s.blinkT) * Math.PI);
      if (s.blinkT >= 1) {
        s.blinkT = -1;
        s.blink = 0;
        s.nextBlink = 2 + ((spot.phase * 7) % 3) + 1;
      }
    }
    u.uBlink.value = s.blink;
    u.uHappy.value += ((close > 0.5 ? 1 : 0) - u.uHappy.value) * Math.min(1, dt * 5);
    tmp.copy(flight.pos).applyMatrix4(camera.matrixWorldInverse);
    tmpOther.copy(m.position).applyMatrix4(camera.matrixWorldInverse);
    tmp.sub(tmpOther);
    u.uLook.value.set(THREE.MathUtils.clamp(tmp.x / 18, -1, 1), THREE.MathUtils.clamp(tmp.y / 18, -1, 1));
    const fadeIn = THREE.MathUtils.smoothstep(distance, 30, 52);
    const fadeOut = 1 - THREE.MathUtils.smoothstep(distance, 200, 270);
    u.uOpacity.value = fadeIn * fadeOut;

    if (session.started) {
      if (distance < 52 && meetCreature(spot.spec.id)) {
        particles.burst(m.position, 22, 9, sparkleColor, 1);
        session.onMeet?.(spot.spec.name);
      }
      s.sparkle -= dt;
      if (close > 0.4 && s.sparkle <= 0 && !flight.reducedMotion) {
        s.sparkle = 0.7;
        particles.burst(m.position, 3, 3, sparkleColor, 1);
      }
    }

    // Name tag position for the DOM layer.
    const frame = (creatureFrames[spot.spec.id] ??= { x: 0, y: 0, alpha: 0 });
    tmpProject.copy(m.position).addScaledVector(dir, -SIZE * 0.55).project(camera);
    const angle = angleBetween(dir, tmpOther.copy(camera.position).normalize());
    const horizon = Math.acos(EARTH_RADIUS / camera.position.length());
    const hidden = angle > horizon + Math.acos(EARTH_RADIUS / (EARTH_RADIUS + alt)) * 0.95 || tmpProject.z > 1 || tmpProject.z < -1;
    frame.x = (tmpProject.x * 0.5 + 0.5) * size.width;
    frame.y = (-tmpProject.y * 0.5 + 0.5) * size.height;
    frame.alpha = hidden ? 0 : THREE.MathUtils.clamp((close - 0.15) * 2, 0, 1);
  });

  return (
    <mesh ref={mesh} material={material} renderOrder={6} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}

/** Twelve friendly constellation characters drifting above the planet. */
export function Creatures() {
  const spots = useMemo(() => buildSpots(), []);
  return (
    <>
      {spots.map((spot) => (
        <Creature key={spot.spec.id} spot={spot} />
      ))}
    </>
  );
}
