"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { deckHeight, DECK_SEATING, islandHeight } from "@/lib/island/world/island-layout";
import { night } from "@/lib/island/world/night";

const lamps = [[-1.7, 1], [1.85, 5.6], [-1.9, 10.5], [1.6, 15.2], [-1.28, 20.9], [1.28, 20.9], [-1.28, 29.2], [1.28, 29.2]]
  .map(([x, z]) => ({ x, y: z > 20 ? deckHeight(z) + .45 : islandHeight(x, z), z }));

function combine(parts: THREE.BufferGeometry[]) {
  const merged = mergeGeometries(parts);
  parts.forEach(part => part.dispose());
  if (!merged) throw new Error("Could not assemble the lanterns.");
  return merged;
}

function buildLights() {
  const frames: THREE.BufferGeometry[] = [], panes: THREE.BufferGeometry[] = [];
  // Each point is a world-space light sprite. One draw for glows, pollen and rising sparks.
  const positions: number[] = [], types: number[] = [];
  function point(x: number, y: number, z: number, type: number) {
    positions.push(x, y, z);
    types.push(type);
  }
  for (const { x, y, z } of lamps) {
    frames.push(new THREE.CylinderGeometry(.165,.195,.075,8).translate(x,y+.04,z),
      new THREE.CylinderGeometry(.05,.22,.135,8).translate(x,y+.46,z),
      new THREE.TorusGeometry(.071,.015,5,12).translate(x,y+.57,z));
    for (const dx of [-.09,.09]) for (const dz of [-.09,.09]) {
      frames.push(new THREE.BoxGeometry(.026,.35,.026).translate(x+dx,y+.23,z+dz));
    }
    panes.push(new THREE.CylinderGeometry(.122,.112,.32,8).translate(x,y+.23,z));
    point(x,y+.26,z,0);
  }
  for (let i = 0; i < 132; i++) {
    const x = Math.sin(71.54 * i) * (2.1 + i % 14), z = (i * 13.67) % 21 - 1;
    point(x, .52 + (i * .647) % 1.4, z, 1);
  }
  const { x, z } = DECK_SEATING.pit;
  for (let i = 0; i < 22; i++) point(x + .22 * Math.sin(i * 7), .72, z + .2 * Math.cos(i * 3), 2);
  point(x,.83,z,3);
  const motes = new THREE.BufferGeometry();
  motes.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  motes.setAttribute("kind", new THREE.Float32BufferAttribute(types, 1));
  return { frames: combine(frames), panes: combine(panes), motes };
}

const vertex = /* glsl */ `
  uniform float t, dusk, fire, height;
  attribute float kind;
  varying vec3 tint;
  varying float alpha;
  void main() {
    vec3 p = position;
    float seed = float(gl_VertexID) * 43.12;
    float size = 2.45;
    tint = vec3(1.,.52,.12);
    alpha = dusk;
    if (kind == 1.) {
      p.x += .36 * cos(seed + t * .55);
      p.y += .25 * sin(seed * 3.4 + t * .88);
      p.z += .45 * sin(seed * 7.7 + t * .38);
      size = .29;
      alpha = (.45 + .55 * sin(seed + t * 1.8)) * (.18 + dusk * .82);
      tint = mix(vec3(1.,.85,.32),vec3(.37,1.,.88),step(.72,fract(seed)));
    } else if (kind == 2.) {
      float rise = fract(seed + t * .48);
      p.y += rise * 1.55;
      p.x += rise * (.24 + .3 * sin(seed + rise * 6.));
      size = .13;
      alpha = fire * (1. - rise);
    } else if(kind == 3.) {
      alpha = fire * .83;
    }
    vec4 eye = modelViewMatrix * vec4(p, 1.);
    if(kind == 0.) eye.z += .15;
    gl_Position = projectionMatrix * eye;
    gl_PointSize = clamp(height * size / max(1.,-eye.z), 2., 240.);
    alpha *= smoothstep(.5,2.,-eye.z);
  }
`;
const fragment = /* glsl */ `
  varying vec3 tint;
  varying float alpha;
  void main(){
    vec2 p = gl_PointCoord * 2. - 1.;
    float r = dot(p,p);
    float glow = 1.15 * exp(-58. * r) + .34 * exp(-6. * r);
    gl_FragColor = vec4(tint, max(0.,alpha) * glow);
  }
`;

export function IslandLights({ reducedMotion, fireLit }: { reducedMotion: boolean; fireLit: boolean }) {
  const lights = useMemo(() => buildLights(), []);
  const panes = useRef<THREE.MeshStandardMaterial>(null);
  const sprites = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(() => ({ t:{value:0}, dusk:{value:0}, fire:{value:0}, height:{value:0} }), []);
  useEffect(() => () => Object.values(lights).forEach(g => g.dispose()), [lights]);
  useFrame(({ gl }, dt) => {
    if (!panes.current || !sprites.current) return;
    const u = sprites.current.uniforms;
    u.height.value = gl.domElement.height;
    if (!reducedMotion) u.t.value += Math.min(dt,.05);
    u.dusk.value = night.value;
    u.fire.value = Number(fireLit);
    panes.current.emissiveIntensity = night.value * 2.8;
  });
  return <>
    <mesh geometry={lights.frames}><meshStandardMaterial color="#654631" roughness={.48} /></mesh>
    <mesh geometry={lights.panes}><meshStandardMaterial ref={panes} color="#fff3cc" emissive="#ffc264" /></mesh>
    <points geometry={lights.motes} renderOrder={4}>
      <shaderMaterial ref={sprites} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}
        depthWrite={false} blending={THREE.AdditiveBlending} transparent />
    </points>
  </>;
}

// Shared centres keep the pools of light aligned with the lanterns without eight point lights.
export const pathLamps = lamps.filter(lamp => lamp.z < 20);
