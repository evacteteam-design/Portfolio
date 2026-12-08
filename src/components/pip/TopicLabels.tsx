"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { Check, Navigation2 } from "lucide-react";
import { CREATURES } from "@/lib/pip/creatures";
import { TOPICS } from "@/lib/pip/knowledge";
import { creatureFrames, labelFrames } from "@/lib/pip/labels";
import { getTopicSnapshot, session, subscribeTopics } from "@/lib/pip/topicState";
import styles from "./pip.module.css";

/** Floating building labels. Positions come from the scene each frame; the buttons are real, focusable controls. */
export function TopicLabels() {
  const topics = useSyncExternalStore(subscribeTopics, getTopicSnapshot, getTopicSnapshot);
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const markers = useRef<Record<string, HTMLSpanElement | null>>({});
  const tags = useRef<Record<string, HTMLSpanElement | null>>({});

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      for (const creature of CREATURES) {
        const tag = tags.current[creature.id];
        const info = creatureFrames[creature.id];
        if (!tag || !info) continue;
        const show = info.alpha > 0.05;
        tag.style.visibility = show ? "visible" : "hidden";
        tag.style.opacity = String(info.alpha);
        if (show) tag.style.transform = `translate(${info.x.toFixed(1)}px, ${info.y.toFixed(1)}px) translate(-50%, 0)`;
      }
      for (const topic of TOPICS) {
        const el = refs.current[topic.id];
        const info = labelFrames[topic.id];
        if (!el || !info) continue;
        const show = info.visible && info.alpha > 0.04;
        el.style.opacity = show ? String(info.alpha) : "0";
        el.style.visibility = show ? "visible" : "hidden";
        if (show) el.style.transform = `translate(${info.x.toFixed(1)}px, ${info.y.toFixed(1)}px) translate(-50%, -100%) scale(${info.scale.toFixed(3)})`;
        el.style.zIndex = String(1000 - Math.round(info.dist));
        const marker = markers.current[topic.id];
        if (marker) {
          const showMarker = !topic.parent && info.offscreen;
          marker.style.visibility = showMarker ? "visible" : "hidden";
          if (showMarker) marker.style.transform = `translate(${info.edgeX.toFixed(1)}px, ${info.edgeY.toFixed(1)}px) translate(-50%, -50%) rotate(${(info.edgeAngle + Math.PI / 2).toFixed(3)}rad)`;
        }
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <>
      <div className={styles.labels}>
        {CREATURES.map((creature) => (
          <span
            key={`creature-${creature.id}`}
            ref={(el) => {
              tags.current[creature.id] = el;
            }}
            className={styles.creatureTag}
            aria-hidden="true"
          >
            {creature.name}
          </span>
        ))}
        {TOPICS.filter((topic) => !topic.parent).map((topic) => (
          <span
            key={`marker-${topic.id}`}
            ref={(el) => {
              markers.current[topic.id] = el;
            }}
            className={styles.marker}
            style={{ ["--hue" as string]: topic.hue }}
            aria-hidden="true"
          >
            <Navigation2 />
          </span>
        ))}
        {TOPICS.map((topic) => {
          const seen = topics.seen.has(topic.id);
          const near = topics.near === topic.id;
          return (
            <button
              key={topic.id}
              ref={(el) => {
                refs.current[topic.id] = el;
              }}
              type="button"
              className={`${styles.label} ${topic.parent ? "" : styles.labelHub} ${seen ? styles.labelSeen : ""} ${near ? styles.labelNear : ""}`}
              style={{ ["--hue" as string]: topic.hue }}
              aria-label={`${topic.label}. Ask Pip about this topic.`}
              onClick={() => session.onAsk?.(topic.id)}
            >
              <span className={styles.labelTitle}>
                {seen && <Check aria-hidden="true" />}
                {topic.label}
              </span>
              <span className={styles.labelTag}>{topic.tagline}</span>
            </button>
          );
        })}
      </div>
      {/* The 3D scene is a picture, so this is the keyboard and screen-reader route to every topic. */}
      <nav className={styles.sr} aria-label="Topics about Akhil">
        <b>Topics</b>
        {TOPICS.map((topic) => (
          <button key={topic.id} type="button" onClick={() => session.onAsk?.(topic.id)}>
            {topic.label}
          </button>
        ))}
      </nav>
    </>
  );
}
