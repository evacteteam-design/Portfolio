"use client";

import styles from "./world-hud.module.css";

export interface ControlRow { keys: string[]; action: string }

export const KEYBOARD_CONTROLS: ControlRow[] = [
  { keys: ["W", "A", "S", "D"], action: "Walk (arrow keys work too)" },
  { keys: ["Shift"], action: "Hold to run" },
  { keys: ["Mouse"], action: "Look around (click the scene first)" },
  { keys: ["Scroll"], action: "Zoom in and out" },
  { keys: ["E"], action: "Use what is glowing" },
  { keys: ["E", "Esc"], action: "Stand up when stargazing on the pier" },
  { keys: ["M"], action: "Open the map" },
  { keys: ["Esc"], action: "Let go of the mouse, then open settings" },
];

export const TOUCH_CONTROLS: ControlRow[] = [
  { keys: ["Left pad"], action: "Walk" },
  { keys: ["Drag"], action: "Look around" },
  { keys: ["Pinch"], action: "Zoom in and out" },
  { keys: ["Tap the button"], action: "Use what is glowing" },
  { keys: ["Stand up"], action: "Leave stargazing and return to the pier" },
  { keys: ["Map"], action: "Fast travel and checklist" },
];

export function ControlsList({ touch }: { touch: boolean }) {
  return <dl className={`${styles.controls}${touch ? ` ${styles.controlsTouch}` : ""}`}>
    {(touch ? TOUCH_CONTROLS : KEYBOARD_CONTROLS).map((row) => <div key={row.action}>
      <dt>{row.keys.map((key) => <kbd key={key}>{key}</kbd>)}</dt>
      <dd>{row.action}</dd>
    </div>)}
  </dl>;
}
