"use client";

import { useMemo, useRef, type RefObject } from "react";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera, Quaternion, Vector3 } from "three";
import { playCue } from "@/lib/island/game/audio";
import { advanceScope, axis, captureApproach, glassRadius, lens, type ScopePhase, type ScopeTimeline } from "@/lib/island/skills/eyepiece";

export type ScopeShot = {
  phase: ScopePhase;
  timeline: RefObject<ScopeTimeline>;
  finish: (phase: "sky" | "cottage") => void;
};

const orientation = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), axis);
const vertex = `
  varying vec2 disc;
  varying vec3 eye;
  void main() {
    disc = position.xy / ${glassRadius};
    eye = normalize(cameraPosition - modelMatrix[3].xyz) * mat3(modelMatrix);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }
`;
const fragment = `
  varying vec2 disc;
  varying vec3 eye;
  void main() {
    float r = length(disc);
    vec2 p = disc + eye.xy * .42;
    float rim = smoothstep(.53,.99,r);
    float shine = exp(-14.*abs(length(p+vec2(.45,-.60))-.56));
    vec3 c = mix(vec3(.006,.014,.041), vec3(.023,.18,.25), rim);
    c += vec3(.18,.27,.43) * shine * max(0.,disc.y-.28);
    c += vec3(.035,.025,.095) * exp(-4.*length(p-vec2(.2,-.4)));
    c += vec3(.19,.56,.65) * exp(-abs(r-.92)*112.);
    c += vec3(.35,.24,.11) * exp(-abs(r-.985)*190.);
    gl_FragColor = vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/** The world render loop owns both the camera position and the emerging sky. */
export function Eyepiece({ shot }: { shot: ScopeShot }) {
  const path = useRef<ReturnType<typeof captureApproach> | null>(null);
  const rings = useMemo(() => [
    { r: .092, thickness: .006, z: -.042 },
    { r: .089, thickness: .003, z: -.014 },
    { r: .084, thickness: .005, z: 0 },
    { r: .0685, thickness: .002, z: .001 },
  ], []);
  useFrame(({ camera, size }, dt) => {
    if (!(camera instanceof PerspectiveCamera) || !size.width || !size.height) return;
    const { phase, timeline, finish } = shot;
    if (phase === "cottage") { path.current = null; return; }
    if (phase === "sky") return;
    path.current ??= captureApproach(camera);
    const frame = timeline.current;
    const entering = phase === "entering";
    const previous = frame.progress;
    frame.progress = advanceScope(previous, entering, dt, frame.ready);
    if (previous < .44 && frame.progress >= .44) playCue("scopeIn");
    if (previous > .78 && frame.progress <= .78) playCue("scopeOut");
    frame.diameter = path.current(frame.progress, size.width, size.height);
    if (frame.progress === 1 && entering) finish("sky");
    if (frame.progress === 0 && !entering) {
      path.current = null;
      finish("cottage");
    }
  });

  return <group position={lens} quaternion={orientation}>
    <mesh position-z={-.036} rotation-x={Math.PI / 2}>
      <cylinderGeometry args={[.089,.096,.07,64]} />
      <meshStandardMaterial color="#1a2533" roughness={.38} metalness={.45} />
    </mesh>
    {rings.map(({r, thickness, z}) => <mesh key={r} position-z={z}>
      <torusGeometry args={[r,thickness,10,80]} />
      <meshStandardMaterial color="#efb965" emissive="#834519" emissiveIntensity={.42} roughness={.31} metalness={.48} />
    </mesh>)}
    <mesh>
      <circleGeometry args={[glassRadius,80]} />
      <shaderMaterial vertexShader={vertex} fragmentShader={fragment} />
    </mesh>
  </group>;
}
