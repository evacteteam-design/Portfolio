"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { QUALITY_DPR, type Quality } from "@/lib/island/game/world-save";

const pixels = { light: 1_250_000, balanced: 2_400_000, crisp: 4_000_000 };

/** Keep text and overlays native. Only the 3D buffer adapts to sustained frame pressure. */
export function RenderBudget({ quality }: { quality: Quality }) {
  const { width, height } = useThree(s => s.size);
  const setDpr = useThree(s => s.setDpr);
  const max = Math.min(QUALITY_DPR[quality][1], window.devicePixelRatio || 1,
    Math.sqrt(pixels[quality] / Math.max(1, width * height)));
  const sample = useRef({ seconds: 0, frames: 0, fast: 0, slow: 0 });
  useEffect(() => {
    setDpr(max);
    sample.current = { seconds: 0, frames: 0, fast: 0, slow: 0 };
  }, [max, setDpr]);
  useFrame(({ viewport, gl }, dt) => {
    if (dt > .25 || document.hidden || quality === "crisp") return;
    const s = sample.current;
    s.frames++;
    s.seconds += dt;
    if (s.seconds < 1.5) return;
    const fps = s.frames / s.seconds;
    if (process.env.NODE_ENV === "development" && window.location.search.includes("driftStats")) {
      const { calls, triangles } = gl.info.render;
      console.debug(`Drift ${Math.round(fps)} fps · ${viewport.dpr.toFixed(2)} DPR · ${calls} draws · ${triangles} triangles`);
    }
    s.slow = fps < 38 ? s.slow + 1 : 0;
    s.fast = fps > 56 ? s.fast + 1 : 0;
    if (s.slow >= 2 || s.fast >= 5) {
      const next = s.slow ? Math.max(max * .7, viewport.dpr * .85) : Math.min(max, viewport.dpr + .1);
      if (Math.abs(next - viewport.dpr) > .01) setDpr(next);
      s.fast = s.slow = 0;
    }
    s.seconds = s.frames = 0;
  });
  return null;
}
