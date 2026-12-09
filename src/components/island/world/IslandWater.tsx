"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { SEABED_LEVEL, WATER_LEVEL, islandHeight } from "@/lib/island/world/island-layout";
import { night } from "@/lib/island/world/night";

const EXTENT = 100;
const SIZE = 256;
const MIN_HEIGHT = -1.7;
const MAX_HEIGHT = 0.7;

// Bakes the terrain height into a texture so the shader knows how deep the water is at every point.
function depthTexture() {
  const data = new Uint8Array(SIZE * SIZE);
  for (let j = 0; j < SIZE; j++) {
    for (let i = 0; i < SIZE; i++) {
      const x = (i / (SIZE - 1) - 0.5) * EXTENT;
      const z = (j / (SIZE - 1) - 0.5) * EXTENT;
      const height = Math.max(islandHeight(x, z), SEABED_LEVEL);
      data[j * SIZE + i] = Math.round(THREE.MathUtils.clamp((height - MIN_HEIGHT) / (MAX_HEIGHT - MIN_HEIGHT), 0, 1) * 255);
    }
  }
  const texture = new THREE.DataTexture(data, SIZE, SIZE, THREE.RedFormat, THREE.UnsignedByteType);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

const vertexShader = /* glsl */ `
  varying vec2 vXZ;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vXZ = world.xz;
    vWorld = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float time;
  uniform sampler2D tDepth;
  uniform float night;
  varying vec2 vXZ;
  varying vec3 vWorld;

  float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float vn(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * vn(p); p = p * 2.03 + 17.3; a *= 0.5; }
    return v;
  }
  // Layered, domain-warped ridges give the bright web of light that sunlight casts through ripples.
  float caustics(vec2 p, float t) {
    float v = 0.0;
    vec2 q = p;
    for (int i = 0; i < 3; i++) {
      q += 0.55 * vec2(sin(q.y * 1.3 + t * 0.7 + float(i)), cos(q.x * 1.1 - t * 0.6 + float(i) * 2.0));
      v += 1.0 - abs(sin(q.x * 1.7) * cos(q.y * 1.5));
    }
    return smoothstep(0.8, 1.0, v / 3.0);
  }

  void main() {
    vec2 gridUV = vXZ / ${EXTENT.toFixed(1)} + 0.5;
    vec2 sampleUV = (gridUV * ${(SIZE - 1).toFixed(1)} + 0.5) / ${SIZE.toFixed(1)};
    float terrain = texture2D(tDepth, sampleUV).r * ${(MAX_HEIGHT - MIN_HEIGHT).toFixed(2)} + ${MIN_HEIGHT.toFixed(2)};
    float depth = max(${WATER_LEVEL.toFixed(2)} - terrain, 0.0);
    float k = 1.0 - exp(-depth * 1.15);

    vec3 shallow = vec3(0.66, 0.96, 0.82);
    vec3 mid = vec3(0.14, 0.74, 0.88);
    vec3 deep = vec3(0.05, 0.32, 0.70);
    vec3 color = mix(shallow, mid, smoothstep(0.0, 0.5, k));
    color = mix(color, deep, smoothstep(0.42, 1.0, k));

    vec2 w = vXZ * 0.33;
    float t = time;
    float n0 = fbm(w + vec2(t * 0.05, t * 0.03));
    float nx = fbm(w + vec2(0.06, 0.0) + vec2(t * 0.05, t * 0.03)) - n0;
    float nz = fbm(w + vec2(0.0, 0.06) + vec2(t * 0.05, t * 0.03)) - n0;
    vec3 N = normalize(vec3(-nx * 9.0, 1.0, -nz * 9.0));
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 L = normalize(vec3(0.5, 0.8, 0.4));
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    color = mix(color, vec3(0.70, 0.86, 0.98), fres * 0.6);

    float lightWeb = caustics(vXZ * 0.32 + vec2(t * 0.05, 0.0), t) * 0.7 + caustics(vXZ * 0.6 - vec2(0.0, t * 0.08), t * 1.3) * 0.4;
    color += lightWeb * (1.0 - k) * vec3(0.6, 0.9, 0.82) * 0.5;

    float spec = pow(max(dot(N, normalize(L + V)), 0.0), 260.0) * 1.7;
    float glint = pow(vn(vXZ * 3.6 + vec2(t * 0.6, t * 0.4)), 14.0) * 1.3;
    color += (spec + glint) * vec3(1.0, 0.98, 0.9);

    // Foam follows the real shoreline: a lapping swash plus a second, fainter wave line further out.
    float swash = 0.07 + 0.06 * sin(t * 0.9 + vXZ.x * 0.2 + vXZ.y * 0.17);
    float foamNoise = 0.55 + 0.6 * vn(vXZ * 5.0 + t * 0.4);
    float foam = (1.0 - smoothstep(0.0, swash + 0.05, depth)) * foamNoise;
    float outer = 0.4 + 0.12 * sin(t * 0.9 + 1.6 + vXZ.x * 0.2 + vXZ.y * 0.17);
    foam += (1.0 - smoothstep(0.0, 0.035, abs(depth - outer))) * 0.45 * foamNoise * smoothstep(0.2, 0.5, depth);
    foam = clamp(foam, 0.0, 1.0);
    color = mix(color, vec3(0.98, 1.0, 0.98), foam * 0.85);

    float alpha = mix(0.4, 0.96, smoothstep(0.0, 1.0, k));
    alpha = max(alpha, foam * 0.9);
    alpha *= smoothstep(0.0, 0.04, depth + foam * 0.05);

    // At night, broad crossing swells reflect the sky instead of the daytime noise-grid glints.
    vec2 swell = vec2(.83, .56), drift = vec2(-.46, .89);
    vec2 slope = .10 * swell * cos(dot(vXZ, swell) * .83 + t * .46 + .55 * sin(dot(vXZ, drift) * .32))
      + .055 * drift * cos(dot(vXZ, drift) * 1.36 - t * .58);
    vec3 moonNormal = normalize(vec3(slope.x, 1., slope.y));
    float moonFacing = pow(1.0 - max(dot(moonNormal, V), 0.0), 3.0);
    float moonGlint = pow(max(dot(moonNormal, normalize(L + V)), 0.0), 64.0);
    vec3 moonWater = mix(vec3(.045,.15,.17), vec3(.012,.036,.085), k)
      + moonFacing * vec3(.055,.078,.115) + moonGlint * vec3(.11,.14,.18);
    moonWater = mix(moonWater, vec3(.28,.36,.4), foam * .46);
    color = mix(color, moonWater, night);
    float haze = smoothstep(80.0, 165.0, distance(cameraPosition.xz, vXZ));
    color = mix(color, mix(vec3(0.78, 0.92, 0.97), vec3(.065,.085,.15), night), haze);
    alpha = mix(alpha, 1.0, haze);
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function IslandWater({ reducedMotion }: { reducedMotion: boolean }) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const depth = useMemo(() => depthTexture(), []);
  const uniforms = useMemo(() => ({ time: { value: 0 }, tDepth: { value: depth }, night }), [depth]);
  useEffect(() => () => depth.dispose(), [depth]);
  useFrame((_, delta) => {
    if (!material.current) return;
    material.current.uniforms.night.value = night.value;
    if (!reducedMotion && !document.hidden) material.current.uniforms.time.value += Math.min(delta, 0.05);
  });
  return <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, WATER_LEVEL, 0]} renderOrder={2}>
    <planeGeometry args={[400, 400]} />
    <shaderMaterial key={fragmentShader} ref={material} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader}
      transparent depthWrite={false} />
  </mesh>;
}
