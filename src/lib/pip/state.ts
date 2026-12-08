import { Vector3 } from "three";
import { FLIGHT, ORBIT_RADIUS } from "./constants";

/**
 * Mutable per-frame state shared between the flight controller, Pip and the effects.
 * It lives outside React so the render loop never triggers re-renders.
 */
export interface FlightState {
  pos: Vector3;
  up: Vector3;
  fwd: Vector3;
  vel: Vector3;
  accel: Vector3;
  speed: number;
  boost: number;
  turn: number;
  thrust: number;
  reducedMotion: boolean;
  // 0..1 while Pip is speaking; drives the mouth and the little nods.
  talk: number;
  // Time-limited reactions: seconds remaining.
  greet: number;
  bounce: number;
  lookTarget: Vector3 | null;
}

export const flight: FlightState = {
  pos: new Vector3(0, ORBIT_RADIUS, 0),
  up: new Vector3(0, 1, 0),
  fwd: new Vector3(0, 0, -1),
  vel: new Vector3(),
  accel: new Vector3(),
  speed: 0,
  boost: 0,
  turn: 0,
  thrust: 0,
  reducedMotion: false,
  talk: 0,
  greet: 0,
  bounce: 0,
  lookTarget: null,
};

export type CameraPreset = "follow" | "hero" | "overEarth" | "nightSide" | "side" | "top";

export interface InputState {
  keys: Set<string>;
  pointerDown: boolean;
  pointerX: number;
  pointerY: number;
  boostHeld: boolean;
  zoom: number;
  camera: CameraPreset;
}

export const input: InputState = {
  keys: new Set(),
  pointerDown: false,
  pointerX: 0,
  pointerY: 0,
  boostHeld: false,
  zoom: 1,
  camera: "follow",
};

const zoomListeners = new Set<() => void>();

export function setZoom(value: number) {
  input.zoom = Math.min(FLIGHT.zoomMax, Math.max(FLIGHT.zoomMin, value));
  zoomListeners.forEach((listener) => listener());
}

export function subscribeZoom(listener: () => void) {
  zoomListeners.add(listener);
  return () => {
    zoomListeners.delete(listener);
  };
}

export function getZoom() {
  return input.zoom;
}
