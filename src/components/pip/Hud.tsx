"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { EARTH_RADIUS } from "@/lib/pip/constants";
import { getWorld, angleBetween } from "@/lib/pip/world";
import { flight } from "@/lib/pip/state";
import { getTopicSnapshot, subscribeTopics } from "@/lib/pip/topicState";
import { TOPIC_BY_ID } from "@/lib/pip/knowledge";
import * as THREE from "three";
import styles from "./pip.module.css";

const RANGE = 120;
const LEFT = new THREE.Vector3();
const TO = new THREE.Vector3();

/** Compass radar plus speed and topic counter, bottom-left. */
export function Hud() {
  const topics = useSyncExternalStore(subscribeTopics, getTopicSnapshot, getTopicSnapshot);
  const canvas = useRef<HTMLCanvasElement>(null);
  const speed = useRef<HTMLElement>(null);
  const seenRef = useRef(topics.seen);

  useEffect(() => {
    seenRef.current = topics.seen;
  }, [topics.seen]);

  useEffect(() => {
    const el = canvas.current;
    const context = el?.getContext("2d");
    if (!el || !context) return;
    const world = getWorld();
    let frame = 0;
    let statTimer = 0;
    let size = 0;
    const resize = () => {
      const css = el.clientWidth || 136;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      size = css;
      el.width = css * dpr;
      el.height = css * dpr;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);

    const draw = (now: number) => {
      const c = size / 2;
      const rad = c - 4;
      context.clearRect(0, 0, size, size);
      context.fillStyle = "rgba(7,14,36,.82)";
      context.beginPath();
      context.arc(c, c, rad + 2, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = "rgba(130,185,255,.28)";
      context.lineWidth = 1;
      for (const k of [0.33, 0.66, 1]) {
        context.beginPath();
        context.arc(c, c, rad * k, 0, Math.PI * 2);
        context.stroke();
      }
      context.beginPath();
      context.moveTo(c, c - rad);
      context.lineTo(c, c + rad);
      context.moveTo(c - rad, c);
      context.lineTo(c + rad, c);
      context.stroke();
      LEFT.crossVectors(flight.up, flight.fwd).normalize();
      for (const placement of world.placements) {
        const ground = angleBetween(placement.dir, flight.up) * EARTH_RADIUS;
        TO.copy(placement.dir).addScaledVector(flight.up, -placement.dir.dot(flight.up));
        if (TO.lengthSq() < 1e-8) TO.copy(flight.fwd);
        TO.normalize();
        const bearing = Math.atan2(TO.dot(LEFT), TO.dot(flight.fwd));
        const r = rad * Math.min(1, ground / RANGE);
        const x = c - Math.sin(bearing) * r;
        const y = c - Math.cos(bearing) * r;
        const topic = TOPIC_BY_ID[placement.topic.id];
        const seen = seenRef.current.has(placement.topic.id);
        const far = ground > RANGE;
        context.globalAlpha = far ? 0.55 : 1;
        context.fillStyle = `hsl(${topic.hue} 90% 70%)`;
        context.strokeStyle = "#fff";
        context.lineWidth = placement.isHub ? 1.6 : 1.1;
        const dot = placement.isHub ? 4.2 : 2.8;
        context.beginPath();
        context.arc(x, y, dot + (!seen && Math.sin(now / 300) > 0.6 ? 0.8 : 0), 0, Math.PI * 2);
        if (seen) context.fill();
        context.stroke();
      }
      context.globalAlpha = 1;
      context.fillStyle = "#ff9fc9";
      context.strokeStyle = "#fff";
      context.lineWidth = 1.4;
      context.beginPath();
      context.moveTo(c, c - 6);
      context.lineTo(c + 4.5, c + 5);
      context.lineTo(c - 4.5, c + 5);
      context.closePath();
      context.fill();
      context.stroke();
      if (now - statTimer > 250 && speed.current) {
        statTimer = now;
        speed.current.textContent = `${Math.round(flight.speed)} u/s`;
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  return (
    <div className={styles.hud} role="group" aria-label="Flight telemetry">
      <canvas ref={canvas} className={styles.radar} aria-hidden="true" />
      <dl className={styles.stats}>
        <div>
          <dt>Speed</dt>
          <dd>
            <b ref={speed}>0 u/s</b>
          </dd>
        </div>
        <div>
          <dt>Topics</dt>
          <dd>
            <b>
              {topics.count}/{topics.total}
            </b>
          </dd>
        </div>
        <div>
          <dt>Creatures</dt>
          <dd>
            <b>
              {topics.metCount}/{topics.creatureTotal}
            </b>
          </dd>
        </div>
      </dl>
    </div>
  );
}
