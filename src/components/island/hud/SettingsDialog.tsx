"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, Gamepad2, Sailboat, SlidersHorizontal, Volume2, VolumeX } from "lucide-react";
import { Button, Tabs } from "@akhil-vanga/design-system";
import type { MusicState } from "@/lib/island/game/audio";
import { DISCOVERABLE, type WorldSettings } from "@/lib/island/game/world-save";
import { ControlsList } from "./Controls";
import { Dialog } from "./Dialog";
import arrival from "../island.module.css";
import styles from "./world-hud.module.css";

function Choice<T extends string>({ legend, name, value, options, onChange }: {
  legend: string;
  name: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return <fieldset className={styles.setting}>
    <legend>{legend}</legend>
    <div className={styles.segmented}>
      {options.map((option) => <label key={option.value}>
        <input type="radio" name={name} value={option.value} checked={value === option.value} onChange={() => onChange(option.value)} />
        <span>{option.label}</span>
      </label>)}
    </div>
  </fieldset>;
}

function Row({ title, help, children }: { title: string; help?: string; children: ReactNode }) {
  return <div className={styles.settingRow}>
    <div><strong>{title}</strong>{help && <p>{help}</p>}</div>
    {children}
  </div>;
}

export function SettingsDialog({ settings, onChange, music, onToggleMusic, discoveredCount, onReset, onBackToDock, touch, onClose }: {
  settings: WorldSettings;
  onChange: (patch: Partial<WorldSettings>) => void;
  music: MusicState;
  onToggleMusic: () => void;
  discoveredCount: number;
  onReset: () => void;
  onBackToDock: () => void;
  touch: boolean;
  onClose: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const musicOn = music === "on";
  const settingsNote = <p className={styles.settingsNote}>Reopen settings anytime from the game menu.</p>;
  const preferences = <>
    <p className={styles.settingsInstruction}>Adjust how Drift looks, sounds, and feels.</p>
    <div className={styles.settingsLayout}>
    <section className={styles.settingGroup} aria-labelledby="settings-comfort">
      <h3 id="settings-comfort" className={styles.settingHeading}><SlidersHorizontal aria-hidden="true" />Sound &amp; display</h3>
      <Row title="Music and effects">
        <button type="button" role="switch" aria-label="Music and effects" aria-checked={musicOn} className={styles.switch} onClick={onToggleMusic}>
          {musicOn ? <Volume2 aria-hidden="true" /> : <VolumeX aria-hidden="true" />}
          <span>{musicOn ? "On" : "Off"}</span>
        </button>
      </Row>
      <Choice legend="Picture quality" name="quality" value={settings.quality}
        options={[{ value: "light", label: "Light" }, { value: "balanced", label: "Balanced" }, { value: "crisp", label: "Crisp" }]}
        onChange={(quality) => onChange({ quality })} />
      <Choice legend="Motion" name="motion" value={settings.motion}
        options={[{ value: "system", label: "Follow device" }, { value: "calm", label: "Calm" }, { value: "full", label: "Full" }]}
        onChange={(motion) => onChange({ motion })} />
      <Choice legend="Camera turn speed" name="look" value={settings.look}
        options={[{ value: "gentle", label: "Gentle" }, { value: "normal", label: "Normal" }, { value: "quick", label: "Quick" }]}
        onChange={(look) => onChange({ look })} />
    </section>

    <div className={styles.settingsSide}>
    <section className={styles.settingGroup} aria-labelledby="settings-progress">
      <h3 id="settings-progress" className={styles.settingHeading}><Bookmark aria-hidden="true" />Your discoveries</h3>
      <progress className={styles.discoveryBar} aria-label="Island discoveries" value={discoveredCount} max={DISCOVERABLE.length} />
      <Row title={`${discoveredCount} of ${DISCOVERABLE.length} discovered`} help="Saved on this device only.">
        {confirming
          ? <span className={styles.confirm}>
            <Button type="button" variant="danger" onClick={() => { onReset(); setConfirming(false); }}>Yes, start over</Button>
            <Button type="button" variant="secondary" onClick={() => setConfirming(false)}>Keep it</Button>
          </span>
          : <Button type="button" variant="secondary" onClick={() => setConfirming(true)} disabled={discoveredCount === 0}>Reset progress</Button>}
      </Row>
    </section>

      <Button type="button" variant="secondary" onClick={onBackToDock}><Sailboat aria-hidden="true" size={16} />Back to the Drift title screen</Button>
    </div>
    </div>
    {settingsNote}
  </>;
  const controls = <>
    <p className={styles.settingsInstruction}>Auto ride follows the dotted route around the island. Steer at any time to take over.</p>
    <section className={styles.settingGroup} aria-labelledby="settings-inputs">
      <h3 id="settings-inputs" className={styles.settingHeading}><Gamepad2 aria-hidden="true" />{touch ? "Touch controls" : "Keyboard & mouse"}</h3>
      <ControlsList touch={touch} />
    </section>
    {settingsNote}
  </>;
  return <Dialog title="Island settings" titleId="world-settings-title" onClose={onClose}
    className={styles.settingsDialog} width="min(820px, 100%)" maxHeight="92dvh"
    footerAction={<Link href="/" className={arrival.portfolioExit}><ArrowLeft aria-hidden="true" />Return to portfolio</Link>}>
    <Tabs label="Island settings sections" tabs={[
      { label: "Controls", content: controls },
      { label: "Preferences", content: preferences },
    ]} />
  </Dialog>;
}
