"use client";

import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { FlagstonePath } from "./FlagstonePath";
import { nextPierSkyEvent, night, shootingStar, type PierSkyEvent } from "@/lib/island/world/night";
import { IslandGround } from "./IslandGround";
import { IslandWater } from "./IslandWater";

// Day sky fades to a deep starry night as the shared night level rises.
const SKY_FRAGMENT = /* glsl */ `
  uniform float uNight, uTime, uMeteor;
  uniform vec3 uHead, uTail;
  uniform float uGaze, uAurora, uSatellite;
  uniform vec3 uPass;
  varying vec3 v;
  float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
  float n3(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3. - 2. * f);
    return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y),
               mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) { float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * n3(p); p *= 2.03; a *= .5; } return s; }
  // Round, soft-edged stars: one jittered point per 3D cell, so they stay circular in every direction.
  float stars(vec3 dir, float scale, float size) {
    vec3 p = dir * scale, cell = floor(p);
    vec3 jitter = vec3(h31(cell + 1.7), h31(cell + 5.3), h31(cell + 9.1));
    float d = length(p - cell - (.2 + .6 * jitter));
    float present = step(.55, h31(cell));
    float r = size * (.5 + h31(cell + 3.3));
    return present * (1. - smoothstep(r * .15, r, d));
  }
  float meteor(vec3 dir) {
    vec3 trail = uTail - uHead, fromHead = dir - uHead;
    float along = clamp(dot(fromHead, trail) / max(dot(trail, trail), .000001), 0., 1.);
    float d = length(fromHead - trail * along);
    return (exp(-d * 680.) + .20 * exp(-d * 180.)) * (1. - along) * uMeteor;
  }
  void main() {
    vec3 dir = normalize(v);
    float h = dir.y;
    vec3 day = mix(vec3(.62,.86,.98), vec3(.22,.55,.96), smoothstep(0., .28, h));
    vec3 dusk = mix(vec3(.080,.108,.19), vec3(.009,.014,.049), smoothstep(0., .6, h));
    vec3 c = mix(day, dusk, uNight);
    float above = smoothstep(.0, .12, h);
    // Soft layered cumulus, lit warm on top and shaded blue-grey underneath.
    vec2 uv = dir.xz / max(.05, h + .35);
    float cloud = smoothstep(.46, .72, fbm(vec3(uv * 1.3, 1.7)));
    float lit = fbm(vec3(uv * 1.3 + vec2(.12, .2), 1.7));
    vec3 cloudColour = mix(vec3(.78,.85,.95), vec3(1., .98, .94), smoothstep(.3, .75, lit));
    cloudColour = mix(cloudColour, vec3(.3,.33,.55), uNight);
    c = mix(c, cloudColour, cloud * above * mix(.95, .25, uNight));
    if (uNight > .001 && above > 0.) {
      float dust = fbm(dir * 7. + vec3(2., 4., 1.));
      float band = exp(-7. * abs(dot(dir, normalize(vec3(.44,.8,.42)))));
      float twinkle = .88 + .12 * sin(uTime * 1.5 + 46. * dust);
      vec3 starlight = stars(dir, 56., .17) * vec3(1.,.86,.68)
        + stars(dir, 118., .21) * vec3(.72,.86,1.) * .84
        + stars(dir, 190., .20) * vec3(.82,.86,1.) * (.36 + .64 * band);
      c += uNight * above * (1. - .76 * cloud) * (twinkle * starlight
        + band * dust * vec3(.09,.11,.21) + meteor(dir) * vec3(1.7,1.58,1.38));
      if (uGaze > 0.) {
        float ribbon = .30 + .065 * sin(dir.x * 6. + uTime * .13) + .028 * sin(dir.x * 15. - uTime * .18);
        float curtain = exp(-12. * abs(h - ribbon)) * smoothstep(ribbon - .04, ribbon + .015, h);
        float folds = .32 + .68 * n3(vec3(dir.x * 38., dir.y * 1.8, uTime * .10));
        float satellite = exp(-length(dir - uPass) * 950.) * uSatellite;
        c += above * (starlight * .32 + dust * band * vec3(.11,.12,.19)
          + uAurora * curtain * folds * mix(vec3(.09,.57,.39), vec3(.27,.17,.48), smoothstep(ribbon, ribbon + .14, h))
          + satellite * vec3(1.4,1.5,1.8));
      }
    }
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function IslandLandscape({ reducedMotion, stargazing = false, onSkyEvent }: { reducedMotion: boolean; stargazing?: boolean; onSkyEvent?: (event: PierSkyEvent | null) => void }) {
  const dome = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const skyUniforms = useMemo(() => ({
    uNight: night, uTime: { value: 0 }, uMeteor: { value: 0 },
    uHead: { value: new THREE.Vector3() }, uTail: { value: new THREE.Vector3() },
    uGaze: { value: 0 }, uAurora: { value: 0 }, uSatellite: { value: 0 }, uPass: { value: new THREE.Vector3() },
  }), []);
  const forward = useMemo(() => new THREE.Vector3(), []);
  const streak = useRef({ age: -2, index: 0, bearing: 0, elevation: .35 });
  const event = useRef<ReturnType<typeof nextPierSkyEvent> | null>(null);
  const eventTime = useRef(-2);
  const watching = useRef(false);
  useFrame(({ camera }, delta) => {
    dome.current?.position.copy(camera.position);
    // R3F copies uniform wrappers when mounting the material. Update the live GPU inputs.
    const uniforms = material.current?.uniforms;
    if (!uniforms) return;
    uniforms.uNight.value = night.value;
    uniforms.uGaze.value = stargazing ? 1 : 0;
    uniforms.uSatellite.value = uniforms.uAurora.value = 0;
    if (watching.current !== stargazing) {
      watching.current = stargazing;
      streak.current.age = -2;
      event.current = null;
      eventTime.current = -2;
    }
    if (reducedMotion || night.value < .05) {
      if (reducedMotion && stargazing) uniforms.uAurora.value = .38;
      uniforms.uMeteor.value = uniforms.uTime.value = 0;
      streak.current.age = -2;
      return;
    }
    const dt = Math.min(delta, .05), pass = streak.current;
    uniforms.uTime.value += dt;
    if (stargazing) {
      eventTime.current += dt;
      if (eventTime.current >= 0) {
        if (!event.current) { event.current = nextPierSkyEvent(); onSkyEvent?.(event.current.kind); }
        const skyEvent = event.current;
        const progress = eventTime.current / skyEvent.duration;
        if (progress >= 1) { eventTime.current = -skyEvent.pause; event.current = null; onSkyEvent?.(null); }
        else {
          const brightness = Math.sin(progress * Math.PI) ** 2;
          if (skyEvent.kind === "aurora") uniforms.uAurora.value = brightness;
          else {
            uniforms.uSatellite.value = brightness;
            skyUniforms.uPass.value.setFromSphericalCoords(1, Math.PI / 2 - (.25 + .09 * progress),
              skyEvent.offset + (progress - .5) * .6);
          }
        }
      }
    }
    if (pass.age <= 0 && pass.age + dt > 0) {
      camera.getWorldDirection(forward);
      pass.bearing = Math.atan2(forward.x, forward.z) + (stargazing ? (Math.random() - .5) * .38 : Math.sin(pass.index * 2.4) * .17);
      pass.elevation = THREE.MathUtils.clamp(Math.asin(forward.y) + (stargazing ? .04 + Math.random() * .15 : .32), .20, 1.25);
    }
    pass.age += dt;
    uniforms.uMeteor.value = shootingStar(pass.age, pass.bearing, pass.elevation, skyUniforms.uHead.value, skyUniforms.uTail.value);
    if (pass.age >= 1.15) { pass.index++; pass.age = stargazing ? -2.5 - Math.random() * 4 : -7 - (pass.index * 3 % 5); }
  });
  return <>
    <mesh ref={dome}>
      <sphereGeometry args={[170, 32, 16]} />
      <shaderMaterial ref={material} side={THREE.BackSide} depthWrite={false} fog={false}
        vertexShader={"varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}"}
        uniforms={skyUniforms} fragmentShader={SKY_FRAGMENT}
      />
    </mesh>
    <IslandGround />
    <FlagstonePath />
    <IslandWater reducedMotion={reducedMotion} />
  </>;
}
