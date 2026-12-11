"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Button } from "@akhil-vanga/design-system";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { ArrowRight, Footprints, Sailboat, Volume2, VolumeX } from "lucide-react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { getMusicState, setMusic, subscribeMusic } from "@/lib/island/game/audio";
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
  const sailingRemaining = useRef(12000);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSupport(canvas.getContext("webgl2") ? "yes" : "no");
    } catch {
      setSupport("no");
    }
    const visibility = () => setVisible(!document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      void setMusic(false);
    };
  }, []);

  useEffect(() => {
    if (stage !== "sailing" || !visible) return;
    const started = performance.now();
    const timer = window.setTimeout(() => setStage("docked"), sailingRemaining.current);
    return () => {
      window.clearTimeout(timer);
      sailingRemaining.current = Math.max(0, sailingRemaining.current - (performance.now() - started));
    };
  }, [stage, visible]);

  const startMusicOnEntry = () => {
    if (getMusicState() === "on") return;
    void setMusic(true)
      .then(() => setNotice(""))
      .catch(() => setNotice("Music could not start. You can try again from Island settings."));
  };
  const begin = () => {
    sailingRemaining.current = 12000;
    startMusicOnEntry();
    setStage(reducedMotion ? "world" : "sailing");
  };
  const toggleMusic = async () => {
    try {
      await setMusic(music !== "on");
      setNotice("");
    } catch {
      setNotice("Music could not start. Please try again.");
    }
  };

  return (
    <div className={styles.root} style={cursorStyle}>
      {stage !== "cover" && stage !== "world" && support === "yes" && (
        <div className={styles.scene}>
          <ArrivalScene docked={stage === "docked"} reducedMotion={reducedMotion} visible={visible} />
        </div>
      )}
      {stage === "world" && support === "yes" && (
        <div className={styles.scene}>
          <IslandWorld reducedMotion={reducedMotion} visible={visible} onBack={() => setStage("docked")} />
        </div>
      )}
      <div className={`${styles.cover} ${stage !== "cover" && support === "yes" ? styles.coverHidden : ""}`} aria-hidden="true" />
      {stage !== "world" && <header className={styles.header}>
        <div className={styles.actions}>
          <button type="button" className={styles.music} onClick={() => void toggleMusic()} aria-label={music === "on" ? "Turn music off" : "Turn music on"}>
            {music === "on" ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
            <span>{music === "on" ? "Music on" : "Music off"}</span>
          </button>
          <Link className={styles.skipPortfolio} href="/">Skip to portfolio</Link>
        </div>
      </header>}

      {stage === "cover" && (
        <section className={styles.welcome} aria-labelledby="island-title">
          <h1 id="island-title" className="portfolio-hero-title portfolio-hero-accent mb-6 sm:mb-10">Drift</h1>
          <p className="text-[length:var(--type-size-22)] sm:text-[length:var(--type-size-28)] md:text-[length:var(--type-size-32)] font-semibold leading-tight tracking-tight">A portfolio you can walk through.</p>
          <p className={styles.intro}>I’m Akhil. Pick a book in my cottage to see what I build at work. For what I build after hours, look for a bottle beside the dock.</p>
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
            <span className={styles.crossingLabel}>{stage === "sailing"
              ? <><Sailboat aria-hidden="true" />The crossing</>
              : <><Footprints aria-hidden="true" />At the dock</>}</span>
            <h2 id="crossing-title">{stage === "sailing" ? "Next stop: the cottage." : "Follow the stepping stones."}</h2>
            {stage === "docked" && <p>Follow the path to the cottage, or find the rock at the end of the pier to sit under the stars.</p>}
          </div>
          <Button type="button" size="lg" variant={stage === "sailing" ? "secondary" : "primary"} onClick={() => {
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
