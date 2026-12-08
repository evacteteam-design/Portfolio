"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { chime } from "@/lib/pip/audio";
import { getCaptionText, isCaptionActive, isCaptionTalking, subscribeCaption, tickCaption } from "@/lib/pip/caption";
import { TOPIC_BY_ID } from "@/lib/pip/knowledge";
import { pipScreen } from "@/lib/pip/labels";
import { flight } from "@/lib/pip/state";
import { highlight, session } from "@/lib/pip/topicState";
import styles from "./pip.module.css";

/** The words Pip is saying, floating above it. Also drives Pip's talk animation and the building route. */
export function Caption() {
  const text = useSyncExternalStore(subscribeCaption, getCaptionText, () => "");
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let frame = 0;
    const light = (id: string) => {
      const topic = TOPIC_BY_ID[id];
      if (!topic) return;
      highlight(id);
      if (session.started && !session.route.includes(id)) session.route.push(id);
      chime(520 + topic.hue, 0.05);
    };
    const tick = (now: number) => {
      tickCaption(now, light);
      const active = isCaptionActive();
      flight.talk += ((active && isCaptionTalking() ? 1 : 0) - flight.talk) * 0.18;
      if (flight.talk < 0.01) flight.talk = 0;
      const node = el.current;
      if (node) {
        const width = node.offsetWidth || 300;
        const height = node.offsetHeight || 60;
        const x = Math.max(width / 2 + 12, Math.min(window.innerWidth - width / 2 - 12, pipScreen.x)) - width / 2;
        const y = Math.max(76, pipScreen.y - 120 - height);
        node.style.transform = `translate(${x}px, ${y}px)`;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <div ref={el} className={`${styles.caption} ${text ? styles.captionOn : ""}`} aria-hidden="true">
      {text}
    </div>
  );
}
