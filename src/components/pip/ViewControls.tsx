"use client";

import { useState } from "react";
import { Eye, EyeOff, Moon, SlidersHorizontal, Sun, Volume2, VolumeX, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { getMusicState, setMusic, subscribeMusic } from "@/lib/pip/audio";
import { QUALITY_LEVELS, type Quality } from "@/lib/pip/quality";
import type { CameraPreset } from "@/lib/pip/state";
import { setView, type ViewSettings } from "@/lib/pip/view";
import styles from "./pip.module.css";

const PRESETS: { id: CameraPreset; label: string }[] = [
  { id: "follow", label: "Follow" },
  { id: "hero", label: "Hero" },
  { id: "overEarth", label: "Over Earth" },
  { id: "nightSide", label: "Night side" },
];

const QUALITY_LABEL: Record<Quality, string> = { low: "Low", medium: "Medium", high: "High" };

export function MusicButton({ onError }: { onError: (message: string) => void }) {
  const music = useSyncExternalStore(subscribeMusic, getMusicState, () => "off" as const);
  const playing = music === "on";
  return (
    <button
      type="button"
      className={styles.musicBtn}
      aria-pressed={playing}
      onClick={() => {
        setMusic(music !== "on").catch(() => onError("Unable to start music. Please try again."));
      }}
    >
      {playing ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
      Music: {playing ? "On" : music === "resume" ? "Resume" : "Off"}
    </button>
  );
}

export function ViewControls({ view, onError }: { view: ViewSettings; onError: (message: string) => void }) {
  const [open, setOpen] = useState(false);

  const choosePreset = (camera: CameraPreset) => {
    // The night-side view is only interesting in the dark, so it brings the Sun down with it.
    setView(camera === "nightSide" ? { camera, sun: 0 } : { camera });
  };

  return (
    <div className={styles.view}>
      <button
        type="button"
        className={styles.viewToggle}
        aria-expanded={open}
        aria-controls="pip-view-panel"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? <X aria-hidden="true" /> : <SlidersHorizontal aria-hidden="true" />}
        <span>View</span>
      </button>
      <MusicButton onError={onError} />
      {open && (
        <div id="pip-view-panel" className={styles.viewPanel} role="group" aria-label="View settings">
          <fieldset>
            <legend>Camera</legend>
            <div className={styles.segmented}>
              {PRESETS.map((preset) => (
                <button key={preset.id} type="button" aria-pressed={view.camera === preset.id} onClick={() => choosePreset(preset.id)}>
                  {preset.label}
                </button>
              ))}
            </div>
          </fieldset>
          <label className={styles.sunRow}>
            <span className={styles.rowLabel}>Sun</span>
            <Moon aria-hidden="true" />
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={view.sun}
              aria-label="Sun, from night to day"
              aria-valuetext={view.sun < 0.25 ? "Night" : view.sun < 0.5 ? "Sunset" : "Day"}
              onChange={(event) => setView({ sun: Number(event.target.value) })}
            />
            <Sun aria-hidden="true" />
          </label>
          <fieldset>
            <legend>Quality</legend>
            <div className={styles.segmented}>
              {QUALITY_LEVELS.map((level) => (
                <button key={level} type="button" aria-pressed={view.quality === level} onClick={() => setView({ quality: level })}>
                  {QUALITY_LABEL[level]}
                </button>
              ))}
            </div>
          </fieldset>
          <button type="button" className={styles.hideUi} onClick={() => setView({ hideUi: true })}>
            <EyeOff aria-hidden="true" />
            Hide UI <kbd>H</kbd>
          </button>
        </div>
      )}
    </div>
  );
}

export function ShowUiButton() {
  return (
    <button type="button" className={styles.showUi} aria-label="Show UI" onClick={() => setView({ hideUi: false })}>
      <Eye aria-hidden="true" />
      <span>Show UI</span>
    </button>
  );
}
