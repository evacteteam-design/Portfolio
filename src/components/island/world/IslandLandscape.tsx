"use client";

import * as THREE from "three";
import type { PierFrame } from "@/lib/island/world/pier-shot";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { SKY_PANORAMA } from "@/lib/island/assets";
import { FlagstonePath } from "./FlagstonePath";
import { nextPierSkyEvent, night, shootingStar } from "@/lib/island/world/night";
import { IslandLights } from "./IslandLights";
import { IslandGround } from "./IslandGround";
import { Meadow } from "./Meadow";
import { IslandWater } from "./IslandWater";

// Day sky fades to a deep starry night as the shared night level rises.
const SKY_FRAGMENT = /* glsl */ `
  uniform float uNight, uTime, uMeteor, uPaint;
  uniform sampler2D uHorizon;
  uniform vec3 uHead, uTail;
  uniform float uGaze, uAurora, uSatellite, uComet, uShower;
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
    float pin = exp(-d*d / (r*r*.11));
    float scintillation = .85 + .15 * sin(uTime * (.8 + jitter.x) + 145. * jitter.y);
    return present * scintillation * (.08 + 1.4 * jitter.z * jitter.z) * (pin + .026 * exp(-d*d / (r*r * 1.35)));
  }
  float meteor(vec3 dir) {
    vec3 trail = uTail - uHead, fromHead = dir - uHead;
    float along = clamp(dot(fromHead, trail) / max(dot(trail, trail), .000001), 0., 1.);
    float d = length(fromHead - trail * along);
    return (exp(-d * 680.) + .20 * exp(-d * 180.)) * (1. - along) * uMeteor;
  }
  vec3 pierEvents(vec3 dir) {
    vec2 delta = dir.xy - uPass.xy;
    vec3 light = vec3(0.);
    if (uComet > .001) {
      // Separate curved gold dust and a thin, straighter blue ion tail.
      float x = clamp(-delta.x,0.,.34);
      float d = length(delta);
      float falloff = exp(-x*12. - max(0.,delta.x)*410.);
      float dust = exp(-abs(delta.y - x*(.35 + x*.5)) / (.002 + x*.12));
      float ion = exp(-abs(delta.y - x*.28) / (.0015 + x*.032));
      light += uComet * (vec3(.46,.81,1.) * (2.1*exp(-d*360.) + .23*exp(-d*71.))
        + falloff * (dust * vec3(.86,.55,.27) + ion * vec3(.36,.72,1.)));
    }
    if (uShower > 0.) {
      for (int i=0; i<8; i++) {
        float seed = float(i);
        float age = (uShower - seed * .11) * 4.6;
        if(age < 0. || age > 1.) continue;
        vec2 start = vec2(-.22 + .15 * sin(4.3 * seed), .39 + .09 * cos(2.6 * seed));
        vec2 slope = vec2(.47, -.18 + .09 * sin(seed*.8));
        vec2 q = dir.xy - start - age * slope;
        float along = clamp(-dot(q,slope)/dot(slope,slope),0.,.42);
        float d = length(q + slope * along);
        light += vec3(1.,.82,.61) * sin(age * 3.14159) * exp(-along * 8.)
          * (exp(-d*630.) + .14*exp(-d*116.));
      }
    }
    return light;
  }
  void main() {
    vec3 dir = normalize(v);
    float h = dir.y;
    vec3 day = mix(vec3(.31,.68,.88), vec3(.036,.24,.72), smoothstep(0., .31, h));
    vec3 dusk = mix(vec3(.065,.095,.225), vec3(.002,.006,.037), smoothstep(0., .49, h));
    dusk += vec3(.044,.008,.018) * exp(-abs(h - .045) * 14.);
    vec3 c = mix(day, dusk, uNight);
    float above = smoothstep(.0, .12, h);
    // Soft layered cumulus, lit warm on top and shaded blue-grey underneath.
    vec2 uv = dir.xz / max(.05, h + .35) + vec2(.009, .003) * uTime;
    float cloud = smoothstep(.50, .70, fbm(vec3(uv * 1.3, 1.7)));
    float lit = fbm(vec3(uv * 1.3 + vec2(.12, .2), 1.7));
    vec3 cloudColour = mix(vec3(.78,.85,.95), vec3(1., .98, .94), smoothstep(.3, .75, lit));
    cloudColour = mix(cloudColour, vec3(.078,.061,.143), uNight);
    c = mix(c, cloudColour, cloud * above * mix(.95, .25, uNight));
    if (uNight > .001) {
      // Mirror at the sides. Fade to procedural stars at the poles.
      float azimuth = asin(clamp(dir.x / max(.001,length(dir.xz)),-1.,1.)) * .31831 + .5 + .003 * sin(uTime * .037);
      vec3 art = texture2D(uHorizon, vec2(azimuth, max(0., h + .038) * 1.37)).rgb;
      c = mix(c, art, uPaint * uNight * (1. - smoothstep(.45,.73,h)));
    }
    if (uNight > .001 && above > 0.) {
      float dust = fbm(dir * 7. + vec3(2., 4., 1.));
      // A tilted, marbled belt of stardust runs across the pier sky.
      float lane = dot(dir, normalize(vec3(.5,.86,-.28))) + .14 * (dust - .5);
      float band = exp(-8. * abs(lane));
      float veil = pow(max(0., dust * 1.6 - .31), 2.) * band;
      c += uNight * above * veil * .32 * mix(vec3(.048,.16,.27), vec3(.25,.07,.19), smoothstep(-.17,.16,lane));
      vec3 moon = normalize(vec3(.155,.242,1.));
      float d = length(dir - moon);
      float crescent = (1. - smoothstep(.035,.0365,d)) * smoothstep(.031,.033,length(dir - moon - vec3(-.013,.012,0.)));
      c += uNight * (vec3(1.,.86,.54) * crescent * 2. + vec3(.19,.26,.39)
           * (.5 * exp(-d*10.) + .45 * exp(-d*36.)));
      float twinkle = .88 + .12 * sin(uTime * 1.5 + 46. * dust);
      vec3 starlight = stars(dir, 69., .20) * vec3(1.,.86,.68)
        + stars(dir, 151., .21) * vec3(.72,.86,1.) * .84
        + stars(dir, 246., .19) * vec3(.82,.86,1.) * (.36 + .64 * band);
      c += uNight * above * (1. - .76 * cloud) * .67 * (twinkle * starlight
        + band * dust * vec3(.03,.042,.097) + meteor(dir) * vec3(1.7,1.58,1.38));
      if (uGaze > 0.) {
        float ribbon = .30 + .065 * sin(dir.x * 6. + uTime * .13) + .028 * sin(dir.x * 15. - uTime * .18);
        float curtain = exp(-12. * abs(h - ribbon)) * smoothstep(ribbon - .04, ribbon + .015, h);
        float folds = .32 + .68 * n3(vec3(dir.x * 38., dir.y * 1.8, uTime * .10));
        float satellite = (exp(-length(dir - uPass) * 630.) + .065 * exp(-length(dir - uPass) * 110.)) * uSatellite;
        c += uGaze * pierEvents(dir);
        c += uGaze * above * (starlight * .32 + dust * band * vec3(.018,.045,.071)
          + (.20 + .8 * uAurora) * curtain * folds * mix(vec3(.09,.57,.39), vec3(.27,.17,.48), smoothstep(ribbon, ribbon + .14, h))
          + satellite * vec3(1.4,1.5,1.8));
      }
    }
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function IslandLandscape({ reducedMotion, pier, fireLit = true }: { reducedMotion: boolean; pier?: RefObject<PierFrame>; fireLit?: boolean }) {
  const dome = useRef<THREE.Mesh>(null);
  const material = useRef<THREE.ShaderMaterial>(null);
  const skyUniforms = useMemo(() => ({
    uHorizon: { value: null }, uPaint: { value: 0 },
    uNight: night, uTime: { value: 0 }, uMeteor: { value: 0 },
    uHead: { value: new THREE.Vector3() }, uTail: { value: new THREE.Vector3() },
    uComet: { value: 0 }, uShower: { value: 0 },
    uGaze: { value: 0 }, uAurora: { value: 0 }, uSatellite: { value: 0 }, uPass: { value: new THREE.Vector3() },
  }), []);
  const panorama = useRef<THREE.Texture | null>(null);
  useEffect(() => {
    let active = true;
    const texture = new THREE.TextureLoader().load(SKY_PANORAMA, () => {
      if (active) panorama.current = texture;
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.MirroredRepeatWrapping;
    return () => { active = false; panorama.current = null; texture.dispose(); };
  }, []);
  const forward = useMemo(() => new THREE.Vector3(), []);
  const streak = useRef({ age: -2, index: 0, bearing: 0, elevation: .35 });
  const event = useRef<ReturnType<typeof nextPierSkyEvent> | null>(null);
  const eventTime = useRef(-2);
  const sequence = useRef(0);
  const watching = useRef(false);
  useFrame(({ camera }, delta) => {
    dome.current?.position.copy(camera.position);
    // R3F copies uniform wrappers when mounting the material. Update the live GPU inputs.
    const uniforms = material.current?.uniforms;
    if (!uniforms) return;
    uniforms.uHorizon.value = panorama.current;
    uniforms.uPaint.value = panorama.current ? 1 : 0;
    uniforms.uNight.value = night.value;
    const sky = pier?.current.sky ?? 0;
    const stargazing = sky > 0;
    uniforms.uGaze.value = sky;
    uniforms.uSatellite.value = uniforms.uAurora.value = 0;
    uniforms.uShower.value = uniforms.uComet.value = 0;
    if (watching.current !== stargazing) {
      watching.current = stargazing;
      streak.current.age = -2;
      event.current = null;
      eventTime.current = -2;
    }
    uniforms.uTime.value = reducedMotion ? 0 : uniforms.uTime.value + Math.min(delta, .05);
    if (reducedMotion || night.value < .05) {
      if (reducedMotion && stargazing) uniforms.uAurora.value = .38;
      uniforms.uMeteor.value = 0;
      streak.current.age = -2;
      return;
    }
    const dt = Math.min(delta, .05), pass = streak.current;
    if (stargazing) {
      eventTime.current += dt;
      if (eventTime.current >= 0) {
        if (!event.current) event.current = nextPierSkyEvent(sequence.current++);
        const skyEvent = event.current;
        const progress = eventTime.current / skyEvent.duration;
        if (progress >= 1) { eventTime.current = -skyEvent.pause; event.current = null; }
        else {
          const brightness = Math.sin(progress * Math.PI) ** 2;
          if (skyEvent.kind === "aurora") uniforms.uAurora.value = brightness;
          else if (skyEvent.kind === "shower") uniforms.uShower.value = progress;
          else if (skyEvent.kind === "comet") {
            uniforms.uComet.value = Math.sin(progress * Math.PI);
            uniforms.uPass.value.setFromSphericalCoords(1, Math.PI / 2 - (.38 - .145 * progress),
              skyEvent.offset + (progress - .5) * .56);
          } else {
            uniforms.uSatellite.value = brightness;
            uniforms.uPass.value.setFromSphericalCoords(1, Math.PI / 2 - (.25 + .09 * progress),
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
    uniforms.uMeteor.value = shootingStar(pass.age, pass.bearing, pass.elevation, uniforms.uHead.value, uniforms.uTail.value);
    if (pass.age >= 1.15) { pass.index++; pass.age = stargazing ? -2.5 - Math.random() * 4 : -7 - (pass.index * 3 % 5); }
  });
  return <>
    <mesh ref={dome} renderOrder={1}>
      <sphereGeometry args={[170, 32, 16]} />
      <shaderMaterial ref={material} side={THREE.BackSide} depthWrite={false} fog={false}
        vertexShader={"varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}"}
        uniforms={skyUniforms} fragmentShader={SKY_FRAGMENT}
      />
    </mesh>
    <IslandGround />
    <IslandLights reducedMotion={reducedMotion} fireLit={fireLit} />
    <FlagstonePath />
    <Meadow reducedMotion={reducedMotion} />
    <IslandWater reducedMotion={reducedMotion} />
  </>;
}
