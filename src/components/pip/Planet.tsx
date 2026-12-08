"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { EARTH_RADIUS } from "@/lib/pip/constants";
import { createPlanetTexture } from "@/lib/pip/planetTexture";
import { shared } from "@/lib/pip/toon";
import { getWorld } from "@/lib/pip/world";

const noiseGlsl = /* glsl */ `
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
  for (int i = 0; i < 3; i++) {
    s += a * vnoise(p);
    p = p * 2.03 + 7.1;
    a *= 0.5;
  }
  return s / 0.875;
}
`;

const planetVertex = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const planetFragment = /* glsl */ `
uniform sampler2D uField;
uniform vec3 uSunDir;
uniform float uTime;
uniform float uNight;
varying vec3 vDir;
${noiseGlsl}
void main() {
  vec3 dir = normalize(vDir);
  vec2 uv = vec2(atan(dir.z, dir.x) / 6.2831853 + 0.5, asin(clamp(dir.y, -1.0, 1.0)) / 3.14159265 + 0.5);
  vec3 tex = texture2D(uField, uv).rgb;
  float detail = fbm3(dir * 70.0);
  float h = tex.r + (detail - 0.5) * 0.05;
  float w = fwidth(h) * 1.3 + 0.0015;
  float land = smoothstep(0.5 - w, 0.5 + w, h);

  vec3 L = normalize(uSunDir);
  float ndl = dot(dir, L);
  float lit = smoothstep(-0.05, 0.07, ndl);
  vec3 viewDir = normalize(cameraPosition - vDir);

  // Painted ocean in three depth bands with wavy stroke marks and foam along the coast.
  float depth = smoothstep(0.0, 0.5, h);
  vec3 water = vec3(0.07, 0.16, 0.52);
  water = mix(water, vec3(0.13, 0.4, 0.84), step(0.2, depth));
  water = mix(water, vec3(0.28, 0.76, 0.93), step(0.64, depth));
  float stroke = smoothstep(0.9, 0.93, sin(fbm3(dir * 42.0) * 16.0 + uTime * 0.5));
  water = mix(water, water + vec3(0.14, 0.16, 0.16), stroke * 0.35);
  float glint = smoothstep(0.55, 0.6, pow(max(dot(reflect(-L, dir), viewDir), 0.0), 40.0) + (vnoise(dir * 160.0 + uTime * 0.2) - 0.5) * 0.35);
  water = mix(water * vec3(0.32, 0.3, 0.7), water, lit) + vec3(1.0, 0.96, 0.85) * glint * lit * 0.55;
  float foamBand = step(0.452, h) * (1.0 - land);
  float foam = foamBand * step(0.3, 0.5 + 0.5 * sin(h * 330.0 - uTime * 1.4 + detail * 12.0));
  water = mix(water, vec3(0.95, 0.98, 1.0) * mix(0.62, 1.0, lit), foam);

  // Painted land: sandy beach, three greens and a pale stone plaza under the buildings.
  float paintNoise = tex.b;
  vec3 grass = vec3(0.36, 0.69, 0.31);
  grass = mix(grass, vec3(0.62, 0.85, 0.37), step(0.58, paintNoise));
  grass = mix(grass, vec3(0.23, 0.55, 0.37), step(0.68, fbm3(dir * 28.0 + 4.0)));
  vec3 sand = vec3(0.97, 0.87, 0.6);
  vec3 ground = mix(grass, sand, step(h, 0.548 + (paintNoise - 0.5) * 0.02));
  ground = mix(ground, vec3(0.94, 0.88, 0.76), smoothstep(0.55, 0.62, tex.g) * 0.9);
  ground = mix(ground * vec3(0.34, 0.32, 0.62), ground, lit);
  ground += vec3(1.0, 0.6, 0.26) * tex.g * (1.0 - lit) * uNight * 0.4;

  vec3 col = mix(water, ground, land);
  float coast = smoothstep(w * 2.4, w * 0.6, abs(h - 0.5));
  col = mix(col, vec3(0.08, 0.2, 0.4), coast * 0.55);

  // Warm sunrise and sunset band along the terminator.
  float term = smoothstep(-0.14, 0.0, ndl) * (1.0 - smoothstep(0.0, 0.16, ndl));
  col += vec3(1.0, 0.42, 0.55) * term * 0.3;

  // City lights: little warm dots glowing on the night side around the village.
  vec2 cell = fract(uv * vec2(760.0, 380.0)) - 0.5;
  float seed = hash31(vec3(floor(uv * vec2(760.0, 380.0)), 3.0));
  float dots = step(0.55, seed) * smoothstep(0.24, 0.12, length(cell)) * smoothstep(0.2, 0.6, tex.g);
  col += vec3(1.0, 0.72, 0.34) * dots * land * (1.0 - lit) * 1.8 * uNight;

  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`;

const atmosphereVertex = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  vWorld = position;
  vNormal = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const atmosphereFragment = /* glsl */ `
uniform vec3 uSunDir;
varying vec3 vWorld;
varying vec3 vNormal;
void main() {
  // Glow peaks where the line of sight skims the planet's limb and fades toward the outer edge of the shell.
  vec3 ray = normalize(vWorld - cameraPosition);
  float miss = length(cross(ray, cameraPosition));
  float glow = smoothstep(${(EARTH_RADIUS + 10).toFixed(1)}, ${(EARTH_RADIUS - 1).toFixed(1)}, miss);
  float ndl = dot(normalize(vNormal), normalize(uSunDir));
  float lit = smoothstep(-0.35, 0.3, ndl);
  vec3 col = mix(vec3(0.3, 0.55, 1.0), vec3(1.0, 0.52, 0.8), smoothstep(0.3, -0.05, ndl) * 0.8);
  float a = pow(glow, 2.2) * (0.15 + 0.85 * lit) * 0.5;
  gl_FragColor = vec4(col * a * 1.5, a);
  #include <colorspace_fragment>
}
`;

interface Props {
  textureSize: [number, number];
}

export function Planet({ textureSize }: Props) {
  const [width, height] = textureSize;
  const texture = useMemo(() => createPlanetTexture(getWorld(), width, height), [width, height]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: planetVertex,
        fragmentShader: planetFragment,
        uniforms: { uField: { value: texture }, uSunDir: shared.uSunDir, uTime: shared.uTime, uNight: shared.uNight },
      }),
    [texture],
  );
  const atmosphere = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: atmosphereVertex,
        fragmentShader: atmosphereFragment,
        uniforms: { uSunDir: shared.uSunDir },
        transparent: true,
        depthWrite: false,
        side: THREE.BackSide,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  useEffect(
    () => () => {
      texture.dispose();
      material.dispose();
    },
    [texture, material],
  );
  useEffect(() => () => atmosphere.dispose(), [atmosphere]);

  return (
    <>
      <mesh material={material}>
        <sphereGeometry args={[EARTH_RADIUS, 256, 160]} />
      </mesh>
      <mesh material={atmosphere} renderOrder={2}>
        <sphereGeometry args={[EARTH_RADIUS + 10, 96, 64]} />
      </mesh>
    </>
  );
}
