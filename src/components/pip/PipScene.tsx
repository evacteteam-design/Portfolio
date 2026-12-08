"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import * as THREE from "three";
import { QUALITY, type Quality } from "@/lib/pip/quality";
import { particles } from "@/lib/pip/particles";
import { pipScreen } from "@/lib/pip/labels";
import { flight, input } from "@/lib/pip/state";
import { FlightController } from "./FlightController";
import { Pip } from "./Pip";
import { SpeedLines } from "./SpeedLines";
import { World } from "./World";

function Particles({ budget }: { budget: number }) {
  useEffect(() => {
    particles.setBudget(budget);
  }, [budget]);
  useFrame(({ size, camera }, dt) => {
    particles.update(Math.min(dt, 0.05), size.height, (camera as THREE.PerspectiveCamera).fov);
  });
  return <primitive object={particles.points} />;
}

/** Watches frame times and asks for a lower quality tier when the scene can't hold a steady rate. */
function Governor({ enabled, onDowngrade }: { enabled: boolean; onDowngrade: () => void }) {
  const stats = useRef({ time: 0, frames: 0, slow: 0, warmup: 0 });
  useFrame((_, dt) => {
    const s = stats.current;
    if (!enabled || document.hidden) return;
    // Ignore the first seconds, where shader compilation and texture painting stall frames.
    s.warmup += dt;
    if (s.warmup < 4) return;
    s.time += dt;
    s.frames += 1;
    if (s.time >= 2) {
      const fps = s.frames / s.time;
      s.slow = fps < 40 ? s.slow + 1 : 0;
      s.time = 0;
      s.frames = 0;
      if (s.slow >= 2) {
        s.slow = 0;
        s.warmup = 2;
        onDowngrade();
      }
    }
  });
  return null;
}

interface Props {
  quality: Quality;
  reducedMotion: boolean;
  rightInset?: number;
  onContextLost?: () => void;
  onDowngrade?: () => void;
}

export default function PipScene({ quality, reducedMotion, rightInset = 0, onContextLost, onDowngrade }: Props) {
  const settings = QUALITY[quality];
  useEffect(() => {
    flight.reducedMotion = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    (window as unknown as { __pip?: unknown }).__pip = { flight, input, pipScreen };
  }, []);

  return (
    <Canvas
      flat
      dpr={settings.dpr}
      camera={{ fov: 50, near: 0.1, far: 2600 }}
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
      <World settings={settings} reducedMotion={reducedMotion} />
      <Pip />
      <SpeedLines />
      <Particles budget={settings.particles} />
      <Governor enabled={quality !== "low"} onDowngrade={() => onDowngrade?.()} />
      <EffectComposer multisampling={settings.multisampling} enableNormalPass={false}>
        <Bloom mipmapBlur intensity={settings.bloom} luminanceThreshold={0.85} luminanceSmoothing={0.25} radius={0.7} />
      </EffectComposer>
    </Canvas>
  );
}
