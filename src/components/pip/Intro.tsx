"use client";

import { useEffect, useRef, useState } from "react";
import { Building2, Compass, Monitor, MousePointer2, Search } from "lucide-react";
import { TOPICS } from "@/lib/pip/knowledge";
import styles from "./pip.module.css";

const BOOT = [
  "PIP // INTERACTIVE PORTFOLIO GUIDE",
  "painting the world ............... ok",
  `raising ${TOPICS.length} topic buildings ............ ok`,
  "setting course for exploration ..... ok",
];

interface Props {
  onStart: (withMusic: boolean) => void;
  reducedMotion: boolean;
}

/** Boot-log intro with the controls legend and the two ways to begin. */
export function Intro({ onStart, reducedMotion }: Props) {
  const [typed, setTyped] = useState(reducedMotion ? BOOT.join("\n") : "");
  const [ready, setReady] = useState(reducedMotion);
  const skip = useRef(false);
  const primary = useRef<HTMLButtonElement>(null);
  const secondary = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    let cancelled = false;
    (async () => {
      let done = "";
      for (const line of BOOT) {
        for (let i = 2; i <= line.length + 2 && !skip.current; i += 2) {
          if (cancelled) return;
          setTyped(`${done}${line.slice(0, i)}█`);
          await new Promise((resolve) => setTimeout(resolve, 16));
        }
        if (skip.current) break;
        done += `${line}\n`;
        await new Promise((resolve) => setTimeout(resolve, 140));
      }
      if (cancelled) return;
      setTyped(BOOT.join("\n"));
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (ready) primary.current?.focus();
  }, [ready]);

  const finishBoot = () => {
    skip.current = true;
    setTyped(BOOT.join("\n"));
    setReady(true);
  };

  const trapTab = (event: React.KeyboardEvent) => {
    if (event.key === "Enter" && !ready) {
      finishBoot();
      return;
    }
    if (event.key !== "Tab" || !ready) return;
    event.preventDefault();
    const order = [primary.current, secondary.current];
    const index = order.indexOf(document.activeElement as HTMLButtonElement);
    order[(index + (event.shiftKey ? order.length - 1 : 1)) % order.length]?.focus();
  };

  return (
    <div className={styles.intro} role="dialog" aria-modal="true" aria-labelledby="pip-intro-title" onPointerDown={finishBoot} onKeyDown={trapTab}>
      <div className={styles.boot}>
        <pre className={styles.bootLog} aria-hidden="true">
          {typed}
        </pre>
        <div className={`${styles.bootEnd} ${ready ? styles.bootEndOn : ""}`}>
          <h1 id="pip-intro-title">
            Hi, I&apos;m <em>PIP.</em>
          </h1>
          <p>
            I&apos;m your guide to Akhil&apos;s work, experience and a few fun facts. Fly over the village, visit the labeled
            buildings, ask me a question, and look for zodiac-inspired creatures drifting in the sky.
          </p>
          <ul className={styles.legend}>
            <li>
              <MousePointer2 aria-hidden="true" />
              <span>
                <b>Steer</b>{" "}
                <span className={styles.kb}>with WASD or the arrow keys, or press and hold the sky. Hold Shift to boost.</span>
                <span className={styles.touch}>by pressing and holding the sky. Use the bolt button to boost.</span>
              </span>
            </li>
            <li>
              <Building2 aria-hidden="true" />
              <span>
                <b>Labeled buildings</b> are topics about Akhil. Click or tap a label
                <span className={styles.kb}>, or press E when you&apos;re nearby</span>.
              </span>
            </li>
            <li>
              <Compass aria-hidden="true" />
              <span>
                <b>Views</b> let you change the camera, move the Sun from night to day, and adjust the graphics.
              </span>
            </li>
            <li>
              <Search aria-hidden="true" />
              <span>
                <b>Zoom</b> <span className={styles.kb}>with the mouse wheel, the + and - keys or the buttons.</span>
                <span className={styles.touch}>by pinching, or with the buttons.</span>
              </span>
            </li>
            <li>
              <Monitor aria-hidden="true" />
              <span>
                <b>Best on desktop</b>, where you get the full view, keyboard flying and voice controls.
              </span>
            </li>
          </ul>
          <div className={styles.introRow}>
            <button ref={primary} type="button" className={styles.introPrimary} onClick={(event) => { event.stopPropagation(); onStart(true); }}>
              Start with music
            </button>
            <button ref={secondary} type="button" onClick={(event) => { event.stopPropagation(); onStart(false); }}>
              Start without music
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
