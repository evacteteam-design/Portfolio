"use client";

import { useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import { QUALITY, type Quality } from "@/lib/pip/quality";
import { particles } from "@/lib/pip/particles";
import { flight, input } from "@/lib/pip/state";
import { Backdrop } from "./Backdrop";
import { FlightController } from "./FlightController";
import { Pip } from "./Pip";

function Particles({ budget }: { budget: number }) {
  useEffect(() => {
    particles.setBudget(budget);
  }, [budget]);
  useFrame(({ size, camera }, dt) => {
    particles.update(Math.min(dt, 0.05), size.height, (camera as THREE.PerspectiveCamera).fov);
  });
  return <primitive object={particles.points} />;
}

interface Props {
  quality: Quality;
  reducedMotion: boolean;
  rightInset?: number;
  onContextLost?: () => void;
}

export default function PipScene({ quality, reducedMotion, rightInset = 0, onContextLost }: Props) {
  const settings = QUALITY[quality];
  useEffect(() => {
    flight.reducedMotion = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as { __pip?: unknown }).__pip = { flight, input };
  }, []);

  return (
    <Canvas
      flat
      dpr={settings.dpr}
      camera={{ fov: 50, near: 0.1, far: 2200, position: [0, 112, 12] }}
      gl={{ antialias: false, alpha: false, stencil: false, powerPreference: "high-performance" }}
      onCreated={({ gl }) => {
        gl.setClearColor("#050a24");
        gl.domElement.addEventListener("webglcontextlost", (event) => {
          event.preventDefault();
          onContextLost?.();
        });
      }}
    >
      <FlightController rightInset={rightInset} />
      <Backdrop starCount={settings.stars} />
      <Pip />
      <Particles budget={settings.particles} />
      <EffectComposer multisampling={settings.multisampling} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={settings.bloom} luminanceThreshold={0.85} luminanceSmoothing={0.25} radius={0.7} />
      </EffectComposer>
    </Canvas>
  );
}
