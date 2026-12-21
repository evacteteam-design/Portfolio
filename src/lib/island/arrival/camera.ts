import { clamp, ease, type Point } from "./frame";
import type { Shot } from "./journey";

export type Lens = { scale: number; x: number; y: number };
export const screen = (v: Lens, [x, y]: Point): Point => [(x - v.x) * v.scale, (y - v.y) * v.scale];
export const world = (v: Lens, [x, y]: Point): Point => [x / v.scale + v.x, y / v.scale + v.y];

// Rear glass of the brass telescope in haven.webp, in the same space as the walking paths.
const eyepiece: Point = [736, 199];
export function telescopeShot(base: Lens, width: number, height: number, progress: number) {
  const dolly = ease(0, .54, progress);
  const align = ease(.025, .46, progress);
  const [x, y] = screen(base, eyepiece);
  const center = {
    x: x + (width / 2 - x) * align,
    y: y + (height / 2 - y) * align,
  };
  const scale = base.scale * 3.6 ** dolly;
  const camera = progress <= 0 ? base : {
    scale,
    x: eyepiece[0] - center.x / scale,
    y: eyepiece[1] - center.y / scale,
  };
  const glass = 13 * scale;
  const diameter = glass + (Math.min(width, height) * 1.12 - glass) * ease(.22, .76, progress) ** 2;
  return { camera, center, diameter };
}

// Stage the player and the UI as a pair. On tall screens the illustration
// occupies the upper third, leaving the bottom clear for the decision.
export function lens(shot: Shot, w: number, h: number, t: number, calm: boolean, at: Point): Lens {
  const compact = h >= w;
  const drift = calm ? 1 : ease(0, 5, t);
  if (shot === 5 || shot === 6) {
    const explore = shot === 6;
    const wide = Math.min(w / 1475, h / 1270);
    const near = Math.max(h / 1024, w / 1770, Math.min(h / 993, w / 1240));
    const amount = explore ? (calm ? 1 : ease(0, 1.04, t)) : 0;
    const scale = explore
      ? wide + (near - wide) * amount
      : wide * (1 + (calm ? 0 : 1 - ease(0, 3.85, t)) * 0.86);
    const width = w / scale,
      height = h / scale;
    const track = (v: number, span: number, max: number) =>
      span >= max ? (max - span) / 2 : clamp(v - span / 2, -26, max - span + 26);
    const cx = 768 - width / 2,
      cy = 510 - height * (compact ? 0.43 : 0.436);
    return {
      scale,
      x: cx + (track(at[0], width, 1536) - cx) * amount,
      y: cy + (track(at[1] - 70, height, 1024) - cy) * amount,
    };
  }
  let scale = Math.max(w / 1536, h / 1024);
  let focus: Point = [768, 512],
    place: Point = [0.5, 0.5];
  if (shot === 1 || shot === 2) {
    const high = compact ? Math.max(176, h - (h <= 730 ? 380 : 458)) : h;
    const region = compact ? w : w * (h <= 525 ? 0.425 : 0.45);
    const maxScale = compact ? (high - 64) / 420 : high / 616;
    scale = Math.max(w / 1536, high / 1024, Math.min(region / (shot === 1 ? 860 : 813), maxScale));
    focus = shot === 1 ? [469, 579] : [414, 650];
    place = [
      region / (2 * w),
      compact ? (high * 0.49 + 28) / h : Math.min(0.535, 0.49 + (h / w - 0.25) * 0.2),
    ];
  } else if (shot === 3) {
    // Follow the designer’s gaze to the live example on portrait screens.
    const high = compact ? Math.max(h - 224, h * 0.55) : h;
    scale = compact
      ? Math.max(w / 1440, Math.min(w / 775, high / 916))
      : Math.max(w / 1536, Math.min(w / 1395, high / 779));
    const pan = compact ? (calm ? 1 : ease(0.34, 2.7, t)) : 0;
    focus = [compact ? 469 + 609 * pan : 768, 495];
    place = [0.5, compact ? (high * 0.51) / h : 0.443];
  }
  scale *= 1 + (shot === 3 ? 0.046 : 0.062) * drift;
  const ax = w / scale,
    ay = h / scale;
  const align = (n: number, span: number, max: number) =>
    span > max ? clamp(n, max - span, 0) : clamp(n, 0, max - span);
  return {
    scale,
    x: align(focus[0] - place[0] * ax, ax, 1536),
    // In portrait the sheet covers the bottom, so the painting can end behind it.
    y:
      compact && (shot === 1 || shot === 2)
        ? focus[1] - place[1] * ay
        : align(focus[1] - place[1] * ay, ay, 1024),
  };
}

// Keep the traveller and sign together. On wide monitors the panel reaches its
// maximum width and leaves a little more room for the illustration.
export function departureLayout(view: Lens, width: number, height: number) {
  const portrait = height >= width;
  const fraction = portrait ? 1 : height <= 525 ? 0.44 : clamp(0.466 + (width - 1240) / 4800, 0.466, 0.55);
  const region = (width * fraction) / view.scale;
  const fit = Math.min(1, region / 665, height / (465 * view.scale));
  const shift = view.x + region / 2 - 475 * fit;
  const feet = Math.min(781, view.y + height / view.scale - 24);
  return { fit, shift, feet };
}
