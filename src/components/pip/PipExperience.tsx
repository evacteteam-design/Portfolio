"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Maximize2, Minus, Plus, Zap } from "lucide-react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { resumeIfWanted, setMusic } from "@/lib/pip/audio";
import { FLIGHT } from "@/lib/pip/constants";
import { TOPIC_BY_ID, TOPICS } from "@/lib/pip/knowledge";
import { initialQuality, lowerQuality } from "@/lib/pip/quality";
import { flight, getZoom, input, setZoom, subscribeZoom } from "@/lib/pip/state";
import { getTopicSnapshot, loadSeen, session, subscribeTopics } from "@/lib/pip/topicState";
import { getView, loadView, setView, subscribeView } from "@/lib/pip/view";
import { Caption } from "./Caption";
import { Hud } from "./Hud";
import { Intro } from "./Intro";
import { PipChat } from "./PipChat";
import styles from "./pip.module.css";
import { TopicLabels } from "./TopicLabels";
import { useFlightInput } from "./useFlightInput";
import { ShowUiButton, ViewControls } from "./ViewControls";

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

function savedVoicePreference() {
  try {
    return localStorage.getItem("pip-voice") !== "off";
  } catch {
    return true;
  }
}

export function PipExperience() {
  const stage = useRef<HTMLDivElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const zoom = useSyncExternalStore(subscribeZoom, getZoom, () => 1);
  const view = useSyncExternalStore(subscribeView, getView, getView);
  const topics = useSyncExternalStore(subscribeTopics, getTopicSnapshot, getTopicSnapshot);
  const [support, setSupport] = useState<"checking" | "ok" | "none">("checking");
  const [sceneKey, setSceneKey] = useState(0);
  const [started, setStarted] = useState(false);
  const [voiceStart, setVoiceStart] = useState(true);
  const [chatOpen, setChatOpen] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    // Capability detection and saved settings can only be read in the browser.
    loadView(initialQuality());
    loadSeen();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupport(hasWebGL2() ? "ok" : "none");
    return () => {
      session.started = false;
    };
  }, []);

  useEffect(() => {
    session.onMeet = (name) => setNotice(`You met ${name}!`);
    session.onDiscover = (id) => {
      const topic = TOPIC_BY_ID[id];
      if (topic && getTopicSnapshot().count >= getTopicSnapshot().total) setNotice("All topics discovered. Thanks for exploring!");
    };
    return () => {
      session.onMeet = null;
      session.onDiscover = null;
    };
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4200);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    const onVisible = () => {
      if (!document.hidden) resumeIfWanted();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

  const toggleUi = useCallback(() => setView({ hideUi: !getView().hideUi }), []);
  const interact = useCallback(() => {
    const id = getTopicSnapshot().near;
    if (id) session.onAsk?.(id);
  }, []);
  useFlightInput(stage, { enabled: support === "ok" && started, onToggleUi: toggleUi, onInteract: interact });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && getView().hideUi) setView({ hideUi: false });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const onContextLost = useCallback(() => setSceneKey((key) => key + 1), []);
  const onDowngrade = useCallback(() => {
    const next = lowerQuality(getView().quality);
    if (next === getView().quality) return;
    setView({ quality: next });
    setNotice(`Graphics lowered to ${next} for smoother flying. You can change this in View.`);
  }, []);

  const begin = useCallback((withMusic: boolean) => {
    session.started = true;
    flight.greet = 2.4;
    flight.bounce = 0.5;
    setVoiceStart(withMusic ? savedVoicePreference() : false);
    setStarted(true);
    setHintVisible(true);
    window.setTimeout(() => setHintVisible(false), 9500);
    if (withMusic) setMusic(true).catch(() => setNotice("Unable to start music. Please try again."));
  }, []);

  if (support === "none") return <WebGLFallback />;

  const nearTopic = topics.near ? TOPIC_BY_ID[topics.near] : null;
  // The chat dock covers the right side on wide screens, so the camera shifts Pip into the free area.
  const rightInset = started && chatOpen && typeof window !== "undefined" && window.innerWidth > 700 ? 436 : 0;

  return (
    <div className={styles.root}>
      <div
        ref={stage}
        className={styles.stage}
        role="img"
        aria-label="A hand-drawn 3D world: Pip, a small pink space probe with a big glass eye, flies low over a painted planet with islands, trees and labeled buildings. Use the chat to ask Pip about Akhil."
      >
        {support === "ok" ? (
          <PipScene key={sceneKey} quality={view.quality} reducedMotion={reducedMotion} rightInset={rightInset} onContextLost={onContextLost} onDowngrade={onDowngrade} />
        ) : (
          <LoadingScreen />
        )}
      </div>

      {started && !view.hideUi && (
        <>
          <TopicLabels />
          <Caption />
          <ViewControls view={view} onError={setNotice} />
          <Hud />
          <div className={styles.zoom} role="group" aria-label="Zoom controls">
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

          <button
            type="button"
            className={`${styles.near} ${nearTopic ? styles.nearOn : ""}`}
            tabIndex={nearTopic ? 0 : -1}
            aria-hidden={!nearTopic}
            onClick={interact}
          >
            {nearTopic ? `Ask about ${nearTopic.label}` : ""}
          </button>

          <p className={`${styles.hint} ${hintVisible ? styles.hintOn : ""}`} aria-hidden={!hintVisible}>
            <span className={styles.kb}>Fly with WASD or hold the sky. Hold Shift to boost. Scroll to zoom. E asks about a nearby building. H hides the UI.</span>
            <span className={styles.touch}>Hold to fly. Pinch to zoom. Tap a label to explore.</span>
          </p>
        </>
      )}

      {started && view.hideUi && <ShowUiButton />}
      {started && <PipChat visible={!view.hideUi} initialVoice={voiceStart} onOpenChange={setChatOpen} />}
      {!started && support === "ok" && <Intro onStart={begin} reducedMotion={reducedMotion} />}

      <div className={styles.notice} role="status" aria-live="polite">
        {notice}
      </div>
    </div>
  );
}

function WebGLFallback() {
  // Without WebGL 2 the world can't render, but Pip's answers don't need it, so chat and topics still work.
  useEffect(() => {
    session.started = true;
    return () => {
      session.started = false;
    };
  }, []);
  return (
    <div className={`${styles.root} ${styles.fallback}`}>
      <div className={styles.fallbackCard}>
        <h1>Meet Pip</h1>
        <p>
          The 3D world needs WebGL 2, which this browser or device doesn&apos;t provide. You can still chat with Pip, or pick a
          topic below. For the full experience, try an up-to-date Chrome, Edge, Safari or Firefox.
        </p>
        <ul className={styles.fallbackTopics} aria-label="Topics about Akhil">
          {TOPICS.map((topic) => (
            <li key={topic.id}>
              <button type="button" onClick={() => session.onAsk?.(topic.id)}>
                {topic.label}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <PipChat visible initialVoice={false} />
    </div>
  );
}
