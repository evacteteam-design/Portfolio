"use client";

import { useEffect, useRef, type RefObject } from "react";
import { hotspotsFor, type HotspotId } from "@/lib/island/house/house-layout";
import { CHART } from "@/lib/island/world/channels";
import { PIP_PERCH } from "@/lib/island/world/island-layout";
import { COTTAGE_VIEW, ISLAND_VIEW, mapModeFor } from "@/lib/island/game/world-places";
import { SeaChart, CottageBackdrop, IslandBackdrop, PLAYER_ARROW, viewBox } from "./MapGraphics";
import styles from "./world-hud.module.css";

/** Where the traveller is and which way the camera faces. Written every frame by the 3D scene. */
export interface PlayerView { x: number; z: number; yaw: number }

/**
 * A small always-visible map. It shows the whole island outdoors and zooms to the floor plan inside the
 * cottage. The arrow is moved straight on the SVG each frame, so nothing re-renders while you walk.
 */
export function Minimap({ offshore, player, indoors, discovered, onOpen }: {
  offshore: boolean;
  player: RefObject<PlayerView>;
  indoors: boolean;
  discovered: readonly HotspotId[];
  onOpen: () => void;
}) {
  const arrow = useRef<SVGGElement>(null);
  const mode = mapModeFor(indoors);
  const size = offshore ? 12 : mode === "cottage" ? 1.15 : 2.6;
  const view = offshore ? CHART : mode === "cottage" ? COTTAGE_VIEW : ISLAND_VIEW;

  useEffect(() => {
    let frame = 0;
    let last = "";
    const tick = () => {
      const current = player.current;
      if (arrow.current && current) {
        const x = Math.min(Math.max(current.x, view.minX), view.maxX);
        const z = Math.min(Math.max(current.z, view.minZ), view.maxZ);
        const transform = `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${(current.yaw * 180 / Math.PI).toFixed(1)}) scale(${size})`;
        if (transform !== last) arrow.current.setAttribute("transform", transform);
        last = transform;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [player, size, view]);

  return <button type="button" className={styles.minimap} data-interior={indoors} onClick={onOpen}
    aria-label={`Open the map. You are ${offshore ? "exploring the coast" : indoors ? "inside the cottage" : "outside on the island"}.`}>
    <svg viewBox={viewBox(view)} className={styles.minimapSvg} aria-hidden="true">
      {offshore ? <SeaChart small/> : indoors ? <CottageBackdrop translucent /> : <IslandBackdrop translucent />}
      {!offshore && hotspotsFor(indoors).map((hotspot) => {
          const found = discovered.includes(hotspot.id);
          return <circle key={hotspot.id} cx={hotspot.position[0]} cy={hotspot.position[2]} r={indoors ? 0.6 : 1.4}
            className={found ? styles.pinFound : styles.pinNew} />;
        })}
      {!offshore && !indoors && <circle cx={PIP_PERCH.x} cy={PIP_PERCH.z} r={1.1} className={styles.pinPip} />}
      <g ref={arrow}><path d={PLAYER_ARROW} className={styles.playerArrow} /></g>
    </svg>
  </button>;
}
