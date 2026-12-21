"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Button } from "@akhil-vanga/design-system";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, ArrowUpRight, Route, Volume2, VolumeX } from "lucide-react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  getMusicState,
  releaseAudio,
  setMusic,
  subscribeMusic,
  syncAudioVisibility,
} from "@/lib/island/game/audio";
import { ARRIVAL_ART } from "@/lib/island/assets";
import styles from "./island.module.css";

const IslandWorld = dynamic(() => import("./world/IslandWorld"), {
  ssr: false,
  loading: () => null,
});

export function IslandArrival() {
  const reducedMotion = usePrefersReducedMotion();
  const music = useSyncExternalStore(subscribeMusic, getMusicState, () => "off");
  const [stage, setStage] = useState<"cover" | "sail" | "tour" | "walk">("cover");
  const [support, setSupport] = useState<"checking" | "yes" | "no">("checking");
  const [visible, setVisible] = useState(true);
  const [entered, setEntered] = useState(false);
  const [notice, setNotice] = useState("");
  const cover = useRef<HTMLDivElement>(null);
  const choseSilence = useRef(false);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSupport(canvas.getContext("webgl2") ? "yes" : "no");
    } catch {
      setSupport("no");
    }
    const visibility = () => {
      setVisible(!document.hidden);
      syncAudioVisibility();
    };
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      releaseAudio();
    };
  }, []);

  useEffect(() => {
    const el = cover.current;
    if (stage !== "cover" || !el || reducedMotion || !visible) return;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      el.style.setProperty("--pan-x", (e.clientX / window.innerWidth - 0.5).toFixed(3));
      el.style.setProperty("--pan-y", (e.clientY / window.innerHeight - 0.5).toFixed(3));
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => window.removeEventListener("pointermove", move);
  }, [stage, visible, reducedMotion]);

  const startMusicOnEntry = () => {
    if (choseSilence.current || getMusicState() === "on") return;
    void setMusic(true)
      .then(() => setNotice(""))
      .catch(() => setNotice("Music could not start. You can try again from Island settings."));
  };
  const begin = (mode: "sail" | "tour" | "walk") => {
    startMusicOnEntry();
    setEntered(false);
    setStage(mode);
  };
  const toggleMusic = async () => {
    try {
      choseSilence.current = music === "on";
      await setMusic(!choseSilence.current);
      setNotice("");
    } catch {
      setNotice("Music could not start. Please try again.");
    }
  };

  return (
    <div className={styles.root} data-calm={reducedMotion} data-stage={stage}>
      {stage !== "cover" && support === "yes" && (
        <div className={styles.scene}>
          <IslandWorld
            onEntered={setEntered}
            entry={stage}
            reducedMotion={reducedMotion}
            visible={visible}
            onBack={() => {
              choseSilence.current = getMusicState() === "off";
              setStage("cover");
            }}
          />
        </div>
      )}
      <div
        ref={cover}
        className={`${styles.cover} ${stage !== "cover" && entered ? styles.coverHidden : ""}`}
        aria-hidden="true"
      >
        <div className={styles.artwork} style={{ backgroundImage: `url("${ARRIVAL_ART.haven}")` }} />
        {stage === "cover" && !reducedMotion && (
          <div className={styles.dust}>
            {Array.from({ length: 38 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: `${(i * 61.87) % 100}%`,
                  top: `${(i * 39.83) % 100}%`,
                  animationDelay: `-${(i * 1.43) % 7}s`,
                  animationDuration: `${5 + (i % 6)}s`,
                }}
              />
            ))}
            <span />
          </div>
        )}
      </div>
      {stage !== "cover" && !entered && (
        <div className={styles.sceneLoading} role="status">
          <span>Preparing the island…</span>
        </div>
      )}
      {stage === "cover" && (
        <header className={styles.header}>
          <Link href="/" className={styles.signature}>
            Akhil Vanga
          </Link>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.music}
              onClick={() => void toggleMusic()}
              aria-label={music === "on" ? "Turn sound off" : "Turn sound on"}
            >
              {music === "on" ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
              <span>{music === "on" ? "Sound on" : "Sound off"}</span>
            </button>
            <Link className={styles.skipPortfolio} href="/">
              Portfolio <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </header>
      )}

      {stage === "cover" && (
        <section className={styles.welcome} aria-labelledby="island-title">
          <h1 id="island-title" className={styles.title}>
            Drift
          </h1>
          <p className={styles.tagline}>Welcome to my island.</p>
          <p className={styles.intro}>
            Find my work in the library, explore my skills through the telescope, or sail out to meet the dolphins.
          </p>
          {support === "no" ? (
            <p className={styles.fallback} role="status">
              This browser cannot show the 3D island. Choose “Portfolio” to explore my work instead.
            </p>
          ) : (
            <>
              <div className={styles.start}>
                <Button type="button" size="lg" onClick={() => begin("walk")} disabled={support === "checking"}>
                  Explore the island <ArrowRight size={19} aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="lg"
                  variant="secondary"
                  onClick={() => begin("tour")}
                  disabled={support === "checking"}
                >
                  <Route size={18} aria-hidden="true" /> Auto ride
                </Button>
              </div>
              <button className={styles.shortcut} disabled={support === "checking"} onClick={() => begin("sail")}>
                Set sail on your own
              </button>
            </>
          )}
        </section>
      )}
      {notice && (
        <p className={styles.notice} role="status">
          {notice}
        </p>
      )}
    </div>
  );
}
