"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { flight } from "@/lib/pip/state";

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragment = /* glsl */ `
uniform float uBoost;
uniform float uTime;
uniform float uAspect;
varying vec2 vUv;
float hash(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0) * 2.0;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float lines = 90.0;
  float idx = floor((ang + 3.14159) / 6.28318 * lines);
  float seed = hash(idx);
  float travel = fract(uTime * (1.3 + seed) + seed * 7.0);
  float inner = 0.55 + seed * 0.5;
  float streak = smoothstep(inner, inner + 0.12, r) * (1.0 - smoothstep(inner + 0.15 + travel * 0.5, inner + 0.65 + travel * 0.7, r));
  float cell = abs(fract((ang + 3.14159) / 6.28318 * lines) - 0.5);
  float thin = smoothstep(0.1 + seed * 0.08, 0.0, cell);
  float a = streak * thin * step(0.35, seed) * uBoost;
  if (a < 0.02) discard;
  gl_FragColor = vec4(mix(vec3(1.0, 0.82, 0.95), vec3(0.8, 0.9, 1.0), seed), a * 0.8);
  #include <colorspace_fragment>
}
`;

/** Ink-and-light speed lines that radiate from the screen center while boosting. */
export function SpeedLines() {
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: { uBoost: { value: 0 }, uTime: { value: 0 }, uAspect: { value: 1.6 } },
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    [],
  );
  useFrame(({ camera, size, clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const active = !flight.reducedMotion && flight.boost > 0.04;
    mesh.visible = active;
    if (!active) return;
    const perspective = camera as THREE.PerspectiveCamera;
    const distance = 0.5;
    const height = 2 * Math.tan((perspective.fov * Math.PI) / 360) * distance;
    mesh.position.copy(camera.position).addScaledVector(camera.getWorldDirection(new THREE.Vector3()), distance);
    mesh.quaternion.copy(camera.quaternion);
    const aspect = size.width / size.height;
    mesh.scale.set(height * aspect, height, 1);
    material.uniforms.uBoost.value = flight.boost;
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uAspect.value = aspect;
  });
  return (
    <mesh ref={ref} material={material} renderOrder={999} frustumCulled={false} visible={false}>
      <planeGeometry args={[1, 1]} />
    </mesh>
  );
}
