"use client";

import { Map, Moon, Settings, Sun } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ReactNode, type RefObject } from "react";
import type { HotspotId } from "@/lib/island/house/house-layout";
import { DISCOVERABLE } from "@/lib/island/game/world-save";
import { Minimap, type PlayerView } from "./Minimap";
import styles from "./world-hud.module.css";

export const HUD_MESSAGE_MS = 5000;

function TimedHint({ children, className, suppressed }: { children: ReactNode; className: string; suppressed: boolean }) {
  const [expired, setExpired] = useState(false);
  useEffect(() => {
    if (suppressed) return;
    const timer = window.setTimeout(() => setExpired(true), HUD_MESSAGE_MS);
    return () => window.clearTimeout(timer);
  }, [suppressed]);
  return expired || suppressed ? null : <p className={className}>{children}</p>;
}

/**
 * Everything drawn over the 3D world, kept to the minimum: a transparent minimap, one small progress
 * button, settings, the next step, camera guidance and discovery feedback.
 */
export function WorldHud({ player, indoors, discovered, objective, toast, showHint, touch, looking, dragLook, assetStatus, onOpenMap, onOpenSettings, nightOn, onToggleNight }: {
  player: RefObject<PlayerView>;
  indoors: boolean;
  discovered: readonly HotspotId[];
  objective: string | null;
  toast: string;
  assetStatus: ReactNode;
  showHint: boolean;
  touch: boolean;
  /** The mouse is captured and turning the camera. */
  looking: boolean;
  dragLook: boolean;
  onOpenMap: () => void;
  onOpenSettings: () => void;
  nightOn: boolean;
  onToggleNight: () => void;
}) {
  const total = DISCOVERABLE.length;
  return <div className={styles.gameHud}>
    <div className={styles.navigation}>
      <div className={styles.toolbar} role="toolbar" aria-label="Game menu">
        <Link href="/" className={styles.chip} aria-label="Skip to portfolio">Portfolio</Link>
        <button type="button" className={styles.chip} onClick={onOpenMap}
          aria-label={`Map and checklist. ${discovered.length} of ${total} things discovered.`}>
          <Map aria-hidden="true" />Map <span>{discovered.length}/{total}</span>
        </button>
        <button type="button" className={styles.round} aria-label="Night sky" aria-pressed={nightOn}
          title={nightOn ? "Switch to daylight" : "Switch to night"} onClick={onToggleNight}>
          {nightOn ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
        </button>
        <button type="button" className={styles.round} onClick={onOpenSettings} aria-label="Settings (Esc)" title="Settings (Esc)"><Settings aria-hidden="true" /></button>
      </div>
      <Minimap player={player} indoors={indoors} discovered={discovered} onOpen={onOpenMap} />
    </div>
    <div className={styles.messages}>
      {assetStatus}
      {!assetStatus && objective && <TimedHint key={objective} className={styles.objective} suppressed={!!toast}>{objective}</TimedHint>}
      <p className={styles.feedback} role="status">{toast}</p>
      {!assetStatus && (!touch || showHint) && <TimedHint key={touch ? "touch" : looking ? "locked" : dragLook ? "drag" : "mouse"} className={styles.tip} suppressed={!!toast}>
        {touch ? "Left pad to walk · drag the scene to look" : <>
        {looking ? <>Free look on. Press <kbd>Esc</kbd> to release the mouse.</>
          : dragLook ? "Click and drag the scene to look around." : "Left-click the scene to look around."}
        {showHint && <> Use <kbd>WASD</kbd> or arrows to walk.</>}
        </>}
      </TimedHint>}
    </div>
  </div>;
}
