export interface LabelFrame {
  x: number;
  y: number;
  alpha: number;
  scale: number;
  /** Straight-line distance from the camera in world units. */
  dist: number;
  /** True when the anchor is in front of the camera and above the planet's horizon. */
  visible: boolean;
  /** Where an edge-of-screen marker should sit, and the direction it points, for anchors that aren't on screen. */
  edgeX: number;
  edgeY: number;
  edgeAngle: number;
  offscreen: boolean;
}

/** Screen-space positions of every topic label, written by the scene each frame and read by the DOM labels. */
export const labelFrames: Record<string, LabelFrame> = {};

/** Pip's position on screen in CSS pixels, so captions can follow it. */
export const pipScreen = { x: 0, y: 0 };

export interface CreatureFrame {
  x: number;
  y: number;
  alpha: number;
}

/** Screen-space name-tag positions for the constellation creatures. */
export const creatureFrames: Record<string, CreatureFrame> = {};
