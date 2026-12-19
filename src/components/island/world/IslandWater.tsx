"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { MOORED_BOAT, SEABED_LEVEL, WATER_LEVEL, islandHeight } from "@/lib/island/world/island-layout";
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

    vec3 shallow = vec3(0.21, 0.86, 0.66);
    vec3 mid = vec3(0.012, 0.48, 0.61);
    vec3 deep = vec3(0.008, 0.15, 0.43);
    vec3 color = mix(shallow, mid, smoothstep(0.0, 0.5, k));
    color = mix(color, deep, smoothstep(0.42, 1.0, k));

    vec2 w = vXZ * 0.33;
    float t = time;
    float n0 = fbm(w + vec2(t * 0.05, t * 0.03));
    float nx = fbm(w + vec2(0.06, 0.0) + vec2(t * 0.05, t * 0.03)) - n0;
    float nz = fbm(w + vec2(0.0, 0.06) + vec2(t * 0.05, t * 0.03)) - n0;
    vec3 N = normalize(vec3(-nx * 9.0, 1.0, -nz * 9.0));
    vec3 V = normalize(cameraPosition - vWorld);
    vec3 L = normalize(vec3(-.79, 1., .56));
    float fres = pow(1.0 - max(dot(N, V), 0.0), 3.0);
    color = mix(color, vec3(0.70, 0.86, 0.98), fres * 0.6);

    float lightWeb = caustics(vXZ * 0.32 + vec2(t * 0.05, 0.0), t) * 0.7 + caustics(vXZ * 0.6 - vec2(0.0, t * 0.08), t * 1.3) * 0.4;
    color += lightWeb * (1.0 - k) * vec3(0.6, 0.9, 0.82) * 0.5;

    float spec = pow(max(dot(N, normalize(L + V)), 0.0), 260.0) * 1.7;
    float glint = pow(vn(vXZ * 3.6 + vec2(t * 0.6, t * 0.4)), 14.0) * 1.3;
    float range = distance(cameraPosition.xz, vXZ);
    float fine = 1. - smoothstep(14., 65., range);
    color += (spec + glint) * vec3(1.0, 0.98, 0.9) * fine;
    // Integrate distant ripples into the horizon instead of sparkling at subpixel scale.
    color = mix(mix(deep, vec3(.18,.55,.78), pow(1.-V.y, 3.)), color, .19 + .81 * fine);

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
    vec2 toMoon = normalize(vec2(.155,1.));
    vec2 sight = -V.xz / max(.001,length(V.xz));
    float lane = exp(-abs(dot(sight,vec2(toMoon.y,-toMoon.x)) + slope.x*.36 + nx*.36) * 21.) * max(0.,dot(sight,toMoon));
    float ribbons = vn(vXZ * vec2(.85,3.8) + vec2(.11,.51)*t + slope * 1.3);
    float glitter = smoothstep(.55,.91,ribbons + nz*.7);
    vec3 moonWater = mix(vec3(.012,.20,.21), vec3(.003,.022,.081), k)
      + moonFacing * vec3(.025,.044,.105) + (lane * (.14 + glitter * 1.5)) * vec3(.42,.79,1.)
      + (1. - k) * lightWeb * vec3(.01,.15,.15) + glitter * fine * vec3(.007,.027,.041);
    // Break broad swells into smaller cross-waves and pick up the violet sky.
    vec2 waveUV = vXZ * vec2(2.1, 5.6) + 1.7 * vec2(nz, nx);
    float ripple = vn(waveUV + vec2(-.48,.73) * t + n0 * 3.);
    float facets = (ripple - .5) * fine * smoothstep(.02,.25,depth);
    moonWater *= vec3(.61,.59,.82) * (1. + .65 * facets + .38 * (n0 - .5));
    moonWater += vec3(.15,.076,.14) * pow(moonFacing, 1.6) * (.2 + .8 * ribbons);
    moonWater += .42 * vec3(.15,.43,.55) * smoothstep(.74,.99,ripple * .55 + ribbons * .6) * fine;
    moonWater += foam * vec3(.085,.52,.53) * (.35 + .65 * ribbons + .46 * ripple);
    moonWater += vec3(.002,.072,.12) * exp(-depth * 4.);
    // Distorted warm streaks below the two end lanterns, masked by viewing direction.
    vec2 lantern = vec2(abs(vXZ.x)-1.28 + slope.x * .7 + nx * .85, vXZ.y - 29.2);
    float streak = exp(-abs(lantern.x)*2.8 - abs(lantern.y)*.5);
    moonWater += streak * (.12 + 2.1 * glitter) * vec3(.98,.42,.09);
    color = mix(color, moonWater, night);
    float haze = smoothstep(80.0, 165.0, distance(cameraPosition.xz, vXZ));
    color = mix(color, mix(vec3(0.54, 0.78, 0.88), vec3(.079,.092,.209), night), haze);
    alpha = mix(alpha, 1.0, max(haze, night * .72 * smoothstep(.16,.89,depth)));
    gl_FragColor = vec4(color, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** Only shade the small patch below the boat. The hull rotates independently
 * of the wake, which follows the actual path of travel along the z axis. */
export function BoatWake({ vessel, elapsed, reducedMotion }: {
  vessel?: RefObject<THREE.Group | null>;
  elapsed?: RefObject<number>;
  reducedMotion: boolean;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  const uniforms = useMemo(() => ({ angle: { value: MOORED_BOAT.yaw - Math.PI / 2 }, speed: { value: 0 }, t: { value: 0 } }), []);
  useFrame((_, dt) => {
    if (!mesh.current) return;
    if (!reducedMotion) uniforms.t.value += Math.min(.05, dt);
    if (!vessel?.current || !elapsed) return;
    const { position, rotation } = vessel.current;
    mesh.current.position.set(position.x, WATER_LEVEL + .008, position.z + 1.75);
    uniforms.angle.value = rotation.y;
    uniforms.speed.value = reducedMotion ? 0 : Math.max(0, 1 - elapsed.current / 12);
  });
  return <mesh ref={mesh} position={[MOORED_BOAT.x, WATER_LEVEL + .008, MOORED_BOAT.z + 1.75]} rotation-x={-Math.PI / 2} renderOrder={3}>
    <planeGeometry args={[7, 9]} />
    <shaderMaterial transparent depthWrite={false} uniforms={uniforms}
      vertexShader={`
        varying vec2 p;
        void main() {
          p = vec2(position.x, 1.75 - position.y);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
        }`}
      fragmentShader={`
        uniform float t, angle, speed;
        varying vec2 p;
        void main() {
          float c = cos(angle), s = sin(angle);
          vec2 hull = mat2(c,s,-s,c) * p;
          float r = length(hull * vec2(1.23,.68));
          float contact = .8 * exp(-r * r * .91);
          float phase = .65 * sin(5. * p.x - 3. * t) + .5 * cos(6. * p.y - t);
          float ripple = sin(r * 28. + phase - t * 3.) * .5 + .5;
          float ring = exp(-abs(r - 1.04) * 4.3) * (.08 + .38 * ripple * ripple);
          float edge = abs(p.x - .1067 * p.y) - .68 - p.y * .29;
          float wake = exp(-abs(edge + phase * .055) * 7.) * smoothstep(-1.2,.4,p.y)
            * (1. - smoothstep(.2,5.6,p.y)) * speed;
          float foam = ring + wake * (.58 + phase * .31);
          gl_FragColor = vec4(mix(vec3(.016,.052,.117),vec3(.62,.96,1.),smoothstep(0.,.42,foam)), max(contact,foam));
        }`} />
  </mesh>;
}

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
