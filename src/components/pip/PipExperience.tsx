"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Maximize2, Minus, Plus, Zap } from "lucide-react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { FLIGHT } from "@/lib/pip/constants";
import { initialQuality, QUALITY_LEVELS, type Quality } from "@/lib/pip/quality";
import { flight, getZoom, input, setZoom, subscribeZoom, type CameraPreset } from "@/lib/pip/state";
import styles from "./pip.module.css";
import { useFlightInput } from "./useFlightInput";

const PipScene = dynamic(() => import("./PipScene"), {
  ssr: false,
  loading: () => <LoadingScreen />,
});

function LoadingScreen() {
  return (
    <div className={styles.loading} role="status">
      <span className={styles.loadingEye} aria-hidden="true" />
      <p>Waking Pip up…</p>
    </div>
  );
}

function hasWebGL2() {
  try {
    const canvas = document.createElement("canvas");
    return !!canvas.getContext("webgl2");
  } catch {
    return false;
  }
}

export function PipExperience() {
  const stage = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const zoom = useSyncExternalStore(subscribeZoom, getZoom, () => 1);
  const [support, setSupport] = useState<"checking" | "ok" | "none">("checking");
  const [quality, setQuality] = useState<Quality>("medium");
  const [sceneKey, setSceneKey] = useState(0);
  const [hintVisible, setHintVisible] = useState(true);

  useEffect(() => {
    // Capability detection has to run in the browser, so it can't be derived during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupport(hasWebGL2() ? "ok" : "none");
    setQuality(initialQuality());
    const timer = window.setTimeout(() => setHintVisible(false), 9500);
    return () => window.clearTimeout(timer);
  }, []);

  useFlightInput(stage, { enabled: support === "ok" });

  const onContextLost = useCallback(() => {
    setSceneKey((key) => key + 1);
  }, []);

  if (support === "none") return <WebGLFallback />;

  return (
    <div className={styles.root}>
      <div
        ref={stage}
        className={styles.stage}
        role="img"
        aria-label="A hand-drawn scene of Pip, a small pink space probe with a big glass eye, flying in low orbit above a painted Earth. Use the chat to ask Pip about Akhil."
      >
        {support === "ok" ? (
          <PipScene key={sceneKey} quality={quality} reducedMotion={reducedMotion} onContextLost={onContextLost} />
        ) : (
          <LoadingScreen />
        )}
      </div>

      <div className={styles.zoom} role="group" aria-label="Camera controls">
        <button type="button" aria-label="Zoom in" title="Zoom in (+)" disabled={zoom >= FLIGHT.zoomMax - 0.001} onClick={() => setZoom(zoom * 1.25)}>
          <Plus aria-hidden="true" />
        </button>
        <button type="button" aria-label="Zoom out" title="Zoom out (-)" disabled={zoom <= FLIGHT.zoomMin + 0.001} onClick={() => setZoom(zoom / 1.25)}>
          <Minus aria-hidden="true" />
        </button>
        <button type="button" aria-label="Reset zoom" title="Reset zoom (0)" disabled={Math.abs(zoom - 1) < 0.001} onClick={() => setZoom(1)}>
          <Maximize2 aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.boost}
          aria-label="Hold to boost"
          onPointerDown={(e) => {
            e.stopPropagation();
            input.boostHeld = true;
          }}
          onPointerUp={() => { input.boostHeld = false; }}
          onPointerCancel={() => { input.boostHeld = false; }}
          onPointerLeave={() => { input.boostHeld = false; }}
        >
          <Zap aria-hidden="true" />
        </button>
      </div>

      <p className={`${styles.hint} ${hintVisible ? styles.hintOn : ""}`} aria-hidden={!hintVisible}>
        <span className={styles.kb}>Fly with WASD or hold the sky. Hold Shift to boost. Scroll to zoom.</span>
        <span className={styles.touch}>Hold to fly. Pinch to zoom. Hold the bolt to boost.</span>
      </p>

      {process.env.NODE_ENV !== "production" && (
        <div className={styles.dev} role="group" aria-label="Stage 1 test controls">
          <b>Stage 1 test</b>
          <button type="button" onClick={() => { flight.talk = flight.talk > 0 ? 0 : 1; }}>Toggle talk</button>
          <button type="button" onClick={() => { flight.greet = 2.2; flight.bounce = 0.5; }}>Greet</button>
          <button type="button" onClick={() => { input.boostHeld = !input.boostHeld; }}>Toggle boost</button>
          <label>
            Camera
            <select defaultValue="follow" onChange={(e) => { input.camera = e.target.value as CameraPreset; }}>
              {(["follow", "hero", "side", "top"] as const).map((preset) => (
                <option key={preset} value={preset}>{preset}</option>
              ))}
            </select>
          </label>
          <label>
            Quality
            <select value={quality} onChange={(e) => setQuality(e.target.value as Quality)}>
              {QUALITY_LEVELS.map((level) => (
                <option key={level} value={level}>{level}</option>
              ))}
            </select>
          </label>
        </div>
      )}
    </div>
  );
}

function WebGLFallback() {
  return (
    <div className={`${styles.root} ${styles.fallback}`}>
      <div className={styles.fallbackCard}>
        <h1>Meet Pip</h1>
        <p>
          This 3D scene needs WebGL 2, which this browser or device doesn&apos;t provide. Try an up-to-date Chrome, Edge,
          Safari or Firefox.
        </p>
      </div>
    </div>
  );
}
