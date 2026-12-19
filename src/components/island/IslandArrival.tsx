"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Button } from "@akhil-vanga/design-system";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ArrowRight, ArrowUpRight, Sailboat, Volume2, VolumeX } from "lucide-react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getMusicState, releaseAudio, setMusic, subscribeMusic, syncAudioVisibility } from "@/lib/island/game/audio";
import { CURSOR } from "@/lib/island/assets";
import styles from "./island.module.css";

const cursorStyle: CSSProperties & Record<`--drift-${keyof typeof CURSOR}`, string> = {
  "--drift-compass": `url("${CURSOR.compass}") 3 2, default`,
  "--drift-discover": `url("${CURSOR.discover}") 3 2, pointer`,
  "--drift-eyepiece": `url("${CURSOR.eyepiece}") 16 16, grab`,
};

const ArrivalScene = dynamic(() => import("./arrival/IslandArrivalScene"), {
  ssr: false,
  loading: () => <div className={styles.sceneLoading} role="status">Preparing the island...</div>,
});
const IslandWorld = dynamic(() => import("./world/IslandWorld"), {
  ssr: false,
  loading: () => <div className={styles.sceneLoading} role="status">Preparing the playable island...</div>,
});

export function IslandArrival() {
  const reducedMotion = usePrefersReducedMotion();
  const music = useSyncExternalStore(subscribeMusic, getMusicState, () => "off");
  const [stage, setStage] = useState<"cover" | "sailing" | "docked" | "world">("cover");
  const [support, setSupport] = useState<"checking" | "yes" | "no">("checking");
  const [visible, setVisible] = useState(true);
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
      el.style.setProperty("--pan-x", (e.clientX / window.innerWidth - .5).toFixed(3));
      el.style.setProperty("--pan-y", (e.clientY / window.innerHeight - .5).toFixed(3));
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
  const begin = () => {
    startMusicOnEntry();
    setStage(reducedMotion ? "world" : "sailing");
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
    <div className={styles.root} style={cursorStyle} data-calm={reducedMotion} data-stage={stage}>
      {stage !== "cover" && stage !== "world" && support === "yes" && (
        <div className={styles.scene}>
          <ArrivalScene onDock={() => setStage("docked")} docked={stage === "docked"} reducedMotion={reducedMotion} visible={visible} />
        </div>
      )}
      {stage === "world" && support === "yes" && (
        <div className={styles.scene}>
          <IslandWorld reducedMotion={reducedMotion} visible={visible} onBack={() => {
            choseSilence.current = getMusicState() === "off";
            setStage("docked");
          }} />
        </div>
      )}
      <div ref={cover} className={`${styles.cover} ${stage !== "cover" && support === "yes" ? styles.coverHidden : ""}`} aria-hidden="true">
        <div className={styles.artwork} />
        {stage === "cover" && !reducedMotion && <div className={styles.dust}>
          {Array.from({ length: 38 }, (_, i) => <i key={i} style={{
            left: `${(i * 61.87) % 100}%`, top: `${(i * 39.83) % 100}%`,
            animationDelay: `-${(i * 1.43) % 7}s`, animationDuration: `${5 + i % 6}s`,
          }} />)}
          <span />
        </div>}
      </div>
      {stage !== "world" && <header className={styles.header}>
        <div className={styles.signature}>
          <Sailboat aria-hidden="true" /><div>Akhil Vanga<small>Product Designer</small></div>
        </div>
        <div className={styles.actions}>
          <button type="button" className={styles.music} onClick={() => void toggleMusic()} aria-label={music === "on" ? "Turn sound off" : "Turn sound on"}>
            {music === "on" ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            <span>{music === "on" ? "Sound on" : "Sound off"}</span>
          </button>
          <Link className={styles.skipPortfolio} href="/">Skip to portfolio <ArrowUpRight size={16} aria-hidden="true" /></Link>
        </div>
      </header>}

      {stage === "cover" && (
        <section className={styles.welcome} aria-labelledby="island-title">
          <h1 id="island-title" className={styles.title}>Drift
            <svg aria-hidden="true" viewBox="0 0 330 134" fill="none">
              <path d="M6 114 Q95 89 229 115 T312 112" stroke="currentColor" strokeWidth="1.25" />
              <path d="M248 42 Q261 14 291 9" stroke="currentColor" strokeDasharray="1 5" strokeLinecap="round" />
              <path d="M294 0Q295 11 306 12Q295 13 294 24Q293 13 282 12Q293 11 294 0Z" fill="currentColor"/>
              <circle cx="272" cy="17" r="2" fill="currentColor" />
              <circle cx="311" cy="101" r="2" fill="currentColor" />
            </svg>
          </h1>
          <p className={styles.tagline}>A portfolio you can walk through.</p>
          <p className={styles.intro}>Find my work in the cottage, my skills in the stars, and a note about making Drift in the bottle by the dock.</p>
          {support === "no" ? (
            <p className={styles.fallback} role="status">This browser cannot show the 3D island. Choose “Skip to portfolio” to explore my work instead.</p>
          ) : (
            <Button type="button" size="lg" className={styles.primary} onClick={begin} disabled={support === "checking"}>
              {support === "checking" ? "Preparing your visit..." : reducedMotion ? "Explore the island" : "Set sail"}
              <ArrowRight size={20} aria-hidden="true" />
            </Button>
          )}
        </section>
      )}
      {(stage === "sailing" || stage === "docked") && (
        <section className={styles.arrival} aria-labelledby="crossing-title">
          <div role="status" aria-atomic="true">
            <h2 id="crossing-title">{stage === "sailing" ? "Sailing to the island…" : "Welcome to the island."}</h2>
            {stage === "docked" && <p>Follow the path to the cottage, or find the rock at the end of the pier to sit under the stars.</p>}
          </div>
          <Button className={styles.board} type="button" size="lg" variant={stage === "sailing" ? "secondary" : "primary"} onClick={() => {
            startMusicOnEntry();
            setStage("world");
          }}>
            {stage === "sailing" ? "Skip crossing" : "Explore on foot"}<ArrowRight size={18} aria-hidden="true" />
          </Button>
        </section>
      )}
      {notice && <p className={styles.notice} role="status">{notice}</p>}
    </div>
  );
}
