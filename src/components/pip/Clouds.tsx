"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { EARTH_RADIUS } from "@/lib/pip/constants";
import { shared } from "@/lib/pip/toon";
import { getWorld, type CloudSpot } from "@/lib/pip/world";

const cloudVertex = /* glsl */ `
varying vec3 vN;
varying vec3 vWorld;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 world = m * vec4(position, 1.0);
  vWorld = world.xyz;
  vN = normalize(mat3(m) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const cloudFragment = /* glsl */ `
uniform vec3 uSunDir;
uniform float uNight;
uniform float uOpacity;
varying vec3 vN;
varying vec3 vWorld;
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(cameraPosition - vWorld);
  float d = dot(n, normalize(uSunDir));
  float lit = smoothstep(-0.1, 0.1, d);
  float hi = smoothstep(0.5, 0.56, d);
  vec3 shade = mix(vec3(0.58, 0.5, 0.86), vec3(0.2, 0.18, 0.5), uNight);
  vec3 base = mix(vec3(1.0, 0.93, 0.98), vec3(0.62, 0.58, 0.95), uNight);
  vec3 col = mix(shade, base, lit);
  col = mix(col, vec3(1.0, 1.0, 1.0), hi * 0.6 * (1.0 - uNight));
  float edge = smoothstep(0.74, 0.8, 1.0 - max(dot(n, v), 0.0));
  col = mix(col, vec3(0.42, 0.32, 0.72), edge * 0.55);
  float dist = length(cameraPosition - vWorld);
  float a = smoothstep(14.0, 46.0, dist) * uOpacity;
  if (a < 0.03) discard;
  gl_FragColor = vec4(col, a * 0.96);
  #include <colorspace_fragment>
}
`;

function puffGeometry() {
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 1.0],
    [1.0, -0.1, 0.2, 0.78],
    [-0.95, -0.12, -0.1, 0.72],
    [0.35, 0.28, -0.3, 0.7],
    [-0.3, 0.1, 0.55, 0.6],
  ];
  const parts = puffs.map(([x, y, z, r]) => {
    const g = new THREE.SphereGeometry(r, 18, 12);
    g.scale(1, 0.72, 1);
    g.translate(x, y, z);
    g.deleteAttribute("uv");
    return g.toNonIndexed();
  });
  return mergeGeometries(parts)!;
}

const AXIS = new THREE.Vector3();
const FRAME = new THREE.Matrix4();
const POSITION = new THREE.Vector3();
const QUAT = new THREE.Quaternion();
const SCALE = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);
const YAW = new THREE.Quaternion();

function fillMatrices(mesh: THREE.InstancedMesh, spots: CloudSpot[]) {
  spots.forEach((spot, i) => {
    QUAT.setFromUnitVectors(UP, spot.dir);
    YAW.setFromAxisAngle(UP, spot.yaw);
    QUAT.multiply(YAW);
    POSITION.copy(spot.dir).multiplyScalar(EARTH_RADIUS + spot.altitude);
    SCALE.set(spot.scale, spot.scale * 0.9, spot.scale * 1.15);
    FRAME.compose(POSITION, QUAT, SCALE);
    mesh.setMatrixAt(i, FRAME);
  });
  mesh.instanceMatrix.needsUpdate = true;
}

function CloudLayer({ spots, material, geometry, axis, speed }: { spots: CloudSpot[]; material: THREE.Material; geometry: THREE.BufferGeometry; axis: THREE.Vector3; speed: number }) {
  const group = useRef<THREE.Group>(null);
  const mesh = useRef<THREE.InstancedMesh>(null);
  useEffect(() => {
    if (mesh.current) fillMatrices(mesh.current, spots);
  }, [spots]);
  useFrame((_, dt) => {
    if (!group.current) return;
    group.current.rotateOnWorldAxis(AXIS.copy(axis), speed * Math.min(dt, 0.05));
  });
  return (
    <group ref={group}>
      <instancedMesh key={spots.length} ref={mesh} args={[geometry, material, spots.length]} frustumCulled={false} renderOrder={5} />
    </group>
  );
}

export function Clouds({ high, low, reducedMotion }: { high: number; low: number; reducedMotion: boolean }) {
  const world = getWorld();
  const geometry = useMemo(() => puffGeometry(), []);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: cloudVertex,
        fragmentShader: cloudFragment,
        uniforms: { uSunDir: shared.uSunDir, uNight: shared.uNight, uOpacity: { value: 1 } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  // From high above (Over Earth) the cloud layer turns see-through so the planet stays readable.
  useFrame(({ camera }) => {
    const altitude = camera.position.length() - EARTH_RADIUS;
    const target = altitude > 30 ? 0.3 : 1;
    material.uniforms.uOpacity.value += (target - material.uniforms.uOpacity.value) * 0.08;
  });
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  const highSpots = useMemo(() => world.highClouds.slice(0, high), [world, high]);
  const lowSpots = useMemo(() => world.lowClouds.slice(0, low), [world, low]);
  const speed = reducedMotion ? 0 : 1;
  return (
    <>
      <CloudLayer spots={highSpots} material={material} geometry={geometry} axis={new THREE.Vector3(0.3, 1, 0.2).normalize()} speed={0.006 * speed} />
      <CloudLayer spots={lowSpots} material={material} geometry={geometry} axis={new THREE.Vector3(-0.4, 0.8, 0.5).normalize()} speed={0.011 * speed} />
    </>
  );
}
