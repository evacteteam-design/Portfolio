"use client";

import styles from "./world-hud.module.css";

export interface ControlRow { keys: string[]; action: string }

export const KEYBOARD_CONTROLS: ControlRow[] = [
  { keys: ["W", "A", "S", "D"], action: "Walk (arrow keys work too)" },
  { keys: ["Shift"], action: "Hold to run" },
  { keys: ["Drag"], action: "Look around with the mouse" },
  { keys: ["Scroll"], action: "Zoom in and out" },
  { keys: ["E"], action: "Use what is glowing" },
  { keys: ["E", "Esc"], action: "Stand up when stargazing on the pier" },
  { keys: ["M"], action: "Open the map" },
  { keys: ["Esc"], action: "Open settings" },
];

export const TOUCH_CONTROLS: ControlRow[] = [
  { keys: ["Left pad"], action: "Push gently to walk or all the way to run" },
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
