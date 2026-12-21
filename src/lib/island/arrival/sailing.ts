import { type SAIL_ART } from "../assets";
import { type Lens } from "./camera";
import { type Point, clamp, ease } from "./frame";
import { Voyage, rocks, lengths, mixPoint } from "./voyage";
import { ghost, oval, pod } from "./marine";
import { seaLight } from "./sets";
import type { NightLights } from "./nightLights";

type Art = Record<keyof typeof SAIL_ART | "haven", HTMLImageElement>;
type C = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const tau = 2 * PI;

// A feathered water-only margin matches the island illustration to open sea.
// Build this texture once, keeping lighthouse effects in the live scene.
function shoreline(image: HTMLImageElement) {
  const el = document.createElement("canvas");
  el.width = 1536;
  el.height = 1024;
  const c = el.getContext("2d")!;
  c.drawImage(image, 0, 0);
  c.globalCompositeOperation = "destination-in";
  for (const horizontal of [true, false]) {
    const f = c.createLinearGradient(0, 0, horizontal ? 1536 : 0, horizontal ? 0 : 1024);
    f.addColorStop(0, "#0000");
    f.addColorStop(horizontal ? 0.047 : 0.084, "#000");
    f.addColorStop(horizontal ? 0.951 : 0.874, "#000");
    f.addColorStop(1, "#0000");
    c.fillStyle = f;
    c.fillRect(0, 0, 1536, 1024);
  }
  // Blend the deep water at the corners, leaving the beach, trees and
  // pier fully opaque. A rectangle is visible against the turquoise bay.
  c.translate(768, 505);
  c.scale(1, 0.7);
  const fringe = c.createRadialGradient(0, 0, 713, 0, 0, 819);
  fringe.addColorStop(0, "#000");
  fringe.addColorStop(1, "#0000");
  c.fillStyle = fringe;
  c.fillRect(-768, -768, 1536, 1536);
  return el;
}
function pool(c: C, p: Point, w: number, color: string) {
  const g = c.createRadialGradient(...p, 0, ...p, w);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(p[0] - w, p[1] - w, 2 * w, 2 * w);
}
function around(c: C, p: Point, draw: () => void) {
  c.save();
  c.translate(...p);
  draw();
  c.restore();
}

function offshore(c: C, reef: HTMLImageElement, x: number, y: number, w: number, t: number) {
  c.save();
  c.translate(x, y);
  oval(c, 0, 0, w * 0.56, w * 0.14, "#05335085");
  for (let i = 0; i < 3; i++) {
    const r = w * (0.45 + 0.048 * i + 0.02 * sin(2 * t + i));
    c.strokeStyle = ["#f4fffe", "#94e1eabb", "#c0f8ff55"][i];
    c.lineWidth = i === 0 ? 7 : 3;
    c.beginPath();
    c.ellipse(0, 0, r, r * 0.216, 0, 0, tau);
    c.stroke();
  }
  c.drawImage(reef, -w * 0.5, -w * 0.94, w, w);
  c.restore();
}

function birds(c: C, t: number) {
  // A small flock crosses the passage on the long eastbound leg.
  for (let i = 0; i < 6; i++) {
    const x = 1460 - ((t * 102 + 83 * i) % 2560),
      y = 1410 + 154 * sin(t * 0.6) + Math.abs(i - 2) * 61;
    c.save();
    c.translate(x, y);
    oval(c, 27, 194, 27, 7, "#11395250");
    c.rotate(-0.24);
    const a = sin(5 * t + i * 0.55);
    c.fillStyle = "#fff7db";
    c.beginPath();
    c.moveTo(-29, -11 - a * 13);
    c.quadraticCurveTo(-15, -16 - a * 7, 0, -2);
    c.quadraticCurveTo(16, -16 - a * 7, 29, -11 - a * 13);
    c.quadraticCurveTo(10, -8 - a * 7, 0, 6);
    c.quadraticCurveTo(-13, -8 - a * 7, -29, -11 - a * 13);
    c.fill();
    c.restore();
  }
}
function skiff(c: C, image: HTMLImageElement, v: Voyage, t: number, facing: number, lean: number) {
  const w = 180;
  c.save();
  c.translate(v.pos[0], v.pos[1]);
  oval(c, 5, 0, 83, 16, "#002b4494");
  c.scale(facing, 1);
  c.translate(0, Math.sin(t * 2.42) * 3);
  c.rotate(0.029 * sin(t * 2.64) + lean);
  c.save();
  c.scale(1, -0.48);
  c.globalAlpha = 0.24;
  c.drawImage(image, -w * 0.5, -w * 0.897, w, w);
  c.restore();
  c.drawImage(image, -w * 0.5, -w * 0.897, w, w);
  // A pennant points into the wind even when the hull turns the other way.
  c.translate(w * 0.135, -w * 0.81);
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(-13, 1 + sin(t * 6) * 3);
  c.lineTo(-34, 4 + cos(t * 7) * 4);
  c.lineTo(-14, 10 + sin(t * 6 + 0.75) * 2);
  c.lineTo(0, 10);
  c.fillStyle = "#ea3a2f";
  c.fill();
  c.restore();
  for (let i = 0; i < 13; i++) {
    const f = (t * 1.55 + i * 0.137) % 1;
    const a = i * 1.52 + t;
    oval(c, v.pos[0] + Math.cos(a) * (74 + 17 * f), v.pos[1] + sin(a) * 12, 2 + 6 * f, 1.6, "#d6fffeae");
  }
}

export class Sailing {
  private readonly land: HTMLCanvasElement;
  private facing = -1;
  private tilt = 0;
  private track: Point;
  private wake: { p: Point; angle: number; at: number; speed: number }[] = [];
  private last = 0;
  private shot?: { view: Lens; w: number; h: number; at: number };
  private wreckAt = -Infinity;
  constructor(
    readonly trip: Voyage,
    private art: Art,
  ) {
    this.land = shoreline(art.haven);
    this.track = [...trip.pos];
    if (trip.arrival) this.facing = 1;
  }
  step(dt: number, steer: Point, quiet: boolean) {
    const v = this.trip;
    if (v.paused) return;
    v.tick(dt, steer);
    if (v.leg === "wreck") this.wreckAt = v.clock - v.age;
    const [vx, vy] = v.velocity;
    if (Math.abs(vx) > 12) this.facing = Math.sign(vx);
    const speed = v.speed;
    this.tilt += ((quiet ? 0 : clamp(vy / 1650, -0.14, 0.14)) - this.tilt) * (1 - Math.exp(-5 * dt));
    this.track = mixPoint(
      this.track,
      [v.pos[0] + vx * 0.28, v.pos[1] + vy * 0.2],
      quiet ? 1 : 1 - Math.exp(-7.5 * dt),
    );
    if (speed > 7 && v.clock - this.last > 0.032) {
      this.wake.push({ p: v.pos, angle: Math.atan2(vy, vx), at: v.clock, speed: clamp(speed / 250) });
      this.last = v.clock;
    }
    while (this.wake.length && v.clock - this.wake[0].at > 1.65) this.wake.shift();
  }
  private lens(w: number, h: number, quiet: boolean): Lens {
    const v = this.trip,
      t = v.age,
      wide = w > h;
    let scale = Math.min(w / (wide ? 1450 : 715), h / 845);
    let focus: Point = [this.track[0], this.track[1] - 64];
    // Hold a little more water ahead of the bow. Pull smoothly from the
    // moving boat to a fixed subject to protect the framing during a leap.
    const fit = (x: number, y: number) => Math.min(w / x, h / y);
    if (v.leg === "pod" || v.leg === "wreck") {
      const id = v.leg;
      const firstShot = id === "pod" && v.arrival;
      const pull = firstShot ? 1 : ease(0, 1.65, t);
      const mix = quiet ? 1 : pull * (1 - ease(lengths[id] - 1.84, lengths[id], t));
      const [x, y] = v.stops[id];
      const u = quiet ? 0.5 : ease(1.2, lengths[id] - 1, t);
      const target: Point =
        id === "pod"
          ? [x + (108 - 216 * u) * (v.arrival ? -1 : 1), y + 24]
          : [x - 49 + 72 * u, y - (v.arrival ? 10 : 54) + 68 * ease(6.2, 10.2, t)];
      focus = mixPoint(focus, target, mix);
      const scaleTo =
        id === "pod" ? fit(802, 692) * (1 + 0.11 * sin(u * PI)) : fit(944, 970) * (1 + 0.14 * sin(u * PI));
      scale += (scaleTo - scale) * mix;
    } else if (!quiet) {
      const reveal = v.leg === "launch" ? 1 - ease(0, 1.85, t) : v.leg === "dock" ? ease(0, 2.55, t) : 0;
      const opening = fit(wide ? 1180 : 651, 776);
      scale += (opening - scale) * reveal;
      focus = mixPoint(focus, [581, 772], reveal);
    }
    return { x: focus[0] - (w / scale) * 0.5, y: focus[1] - (h / scale) * 0.49, scale };
  }
  private frame(w: number, h: number, quiet: boolean) {
    const previous = this.shot;
    const view = this.lens(w, h, quiet);
    const at = this.trip.clock;
    // Ease out of a cinematic even if the player takes over halfway through.
    if (previous && previous.w === w && previous.h === h && !quiet) {
      const retain = Math.exp(-9 * (at - previous.at));
      view.x += (previous.view.x - view.x) * retain;
      view.y += (previous.view.y - view.y) * retain;
      view.scale += (previous.view.scale - view.scale) * retain;
    }
    this.shot = { view, w, h, at };
    return view;
  }
  render(
    c: C,
    width: number,
    height: number,
    ratio: number,
    quiet: boolean,
    night: NightLights | undefined,
    clock: number,
  ) {
    const v = this.trip,
      t = quiet ? 0 : v.clock,
      view = this.frame(width, height, quiet);
    const { x, y, scale } = view,
      d = ratio * scale,
      w = width / scale,
      h = height / scale;
    const visible = (px: number, py: number, r: number) =>
      px + r > x && px - r < x + w && py + r > y && py - r < y + h;
    c.setTransform(d, 0, 0, d, -x * d, -y * d);
    // Alternating tiles join even when the edge pixels differ.
    for (let j = Math.floor(y / 1024); j < (y + h) / 1024; j++)
      for (let i = Math.floor(x / 1536); i < (x + w) / 1536; i++) {
        c.save();
        c.translate((i + (i & 1)) * 1536, (j + (j & 1)) * 1024);
        c.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1);
        c.drawImage(this.art.sea, -0.75, -0.75, 1537.5, 1025.5);
        c.restore();
      }
    const stations = v.stops;
    pool(c, stations.pod, 1190, "#00e5c8a6");
    pool(c, stations.wreck, 1160, "#00112ade");
    const active = v.leg === "wreck";
    // Taking the helm releases the camera, but the ship keeps sinking.
    const elapsed = v.clock - this.wreckAt;
    const wreckTime = active ? v.age : v.destination === "wreck" ? 0 : elapsed;
    const started = Number.isFinite(wreckTime);
    const dark = started ? ease(0, 2, wreckTime) * (1 - ease(10, 12.3, wreckTime)) : 0;
    if (dark > 0) {
      c.fillStyle = "rgba(1,19,44," + dark * 0.53 + ")";
      c.fillRect(x, y, w, h);
      pool(c, stations.wreck, 625, "#007c8888");
    }
    const nearIsland = visible(768, 512, 790);
    if (nearIsland) {
      c.drawImage(this.land, 0, 0);
      if (!night) seaLight(c, t);
    }
    // Glints, underwater shoals and reflected sun.
    for (let j = Math.floor(y / 360); j <= (y + h) / 360; j++)
      for (let i = Math.floor(x / 480); i <= (x + w) / 480; i++) {
        const seed = i * 23 + j * 73;
        for (let k = 0; k < 20; k++) {
          const a = seed + k * 37;
          const px = i * 480 + 240 + 230 * sin(a * 8) + 14 * sin(a + t * 1.14),
            py = j * 360 + 180 + 176 * cos(a * 5) + 5 * sin(a - t);
          if (px > 0 && py > 0 && px < 1536 && py < 1024) continue;
          const light = (0.5 + 0.5 * sin(t * 2.2 + a * 1.28)) ** 4;
          if (light < 0.018) continue;
          c.globalAlpha = light * 0.8;
          c.fillStyle = px < -360 && k % 3 === 0 ? "#fff4af" : "#95e7ff";
          const r = 8 + 19 * light;
          c.beginPath();
          c.moveTo(px - r, py);
          c.lineTo(px, py - 2.5);
          c.lineTo(px + r, py);
          c.lineTo(px + 4, py + 2);
          c.fill();
          if (k % 7 === 0) {
            c.fillRect(px, py - 8, 1.8, 16);
          }
        }
      }
    c.globalAlpha = 1;
    const drawReefs = (foreground: boolean) => {
      for (const [px, py, r] of rocks)
        if (py > v.pos[1] === foreground && visible(px, py, r)) offshore(c, this.art.reef, px, py, r, t);
    };
    drawReefs(false);
    for (const [px, py] of [
      [-2340, 2480],
      [-1790, 2190],
      [-655, 1730],
      [71, 1464],
      [1404, 1278],
      [-984, 786],
      [99, -386],
      [1730, 135],
    ]) {
      if (!visible(px, py, 365)) continue;
      for (let i = 0; i < 15; i++) {
        const fx = px + sin(t * 0.49) * 211 + sin(i * 6.8) * 89,
          fy = py + 34 * cos(t * 0.56) + i * 5 + 18 * cos(i * 7.1);
        c.save();
        c.translate(fx, fy);
        c.scale(cos(t * 0.49) > 0.0 ? 1 : -1, 1);
        c.rotate(0.1 * sin(i + 5 * t));
        oval(c, 0, 0, 12, 4, "#063f6091");
        c.fillStyle = "#124c689c";
        c.beginPath();
        c.moveTo(-7, 0);
        c.lineTo(-17, -5);
        c.lineTo(-17, 5);
        c.fill();
        c.restore();
      }
    }
    if (night) night(c, clock, nearIsland);
    if (v.helm === "manual" && v.route.length) {
      c.save();
      c.strokeStyle = "#ebfaffad";
      c.lineWidth = 3;
      c.lineCap = "round";
      c.setLineDash([2, 14]);
      c.lineDashOffset = -23 * t;
      c.beginPath();
      c.moveTo(...v.pos);
      for (const p of v.route) c.lineTo(...p);
      c.stroke();
      c.setLineDash([]);
      c.beginPath();
      c.ellipse(...v.route[v.route.length - 1], 22 + 3 * sin(t * 3), 9, 0, 0, tau);
      c.stroke();
      c.restore();
    }
    if (visible(...stations.wreck, 653) && (!v.visited.wreck || active || v.destination === "wreck"))
      around(c, stations.wreck, () =>
        ghost(
          c,
          started ? Math.min(wreckTime, lengths.wreck) : 0,
          t,
          this.art.wraith,
          this.art.mantle,
          quiet,
        ),
      );
    const leaping = v.leg === "pod";
    if (visible(...stations.pod, 563))
      around(c, stations.pod, () => pod(c, leaping ? v.age : t % 10, false, quiet));
    for (const [i, spot] of this.wake.entries()) {
      const f = (v.clock - spot.at) / 1.65;
      c.save();
      c.translate(...spot.p);
      c.rotate(spot.angle);
      c.globalAlpha = (0.16 + 0.67 * spot.speed) * (1 - f) ** 2;
      for (const side of [-1, 1]) {
        const lateral = side * (6 + f * (30 + spot.speed * 97) + (5 + 10 * f) * sin(spot.at * 22 + side));
        oval(c, -31, lateral, 5 + 15 * spot.speed, 1.9 + spot.speed * 5, "#66e3ed");
        oval(c, -35, lateral + side * 4, 4 + 6 * spot.speed, 2.2, "#e7ffff");
        oval(c, -18, lateral + side * (12 + (i % 6)), 3, 2, "#edffff");
      }
      c.restore();
    }
    skiff(c, this.art.mariner, v, t, this.facing, this.tilt);
    if (leaping) around(c, stations.pod, () => pod(c, v.age, true, quiet));
    drawReefs(true);
    birds(c, t);
    if (dark > 0) {
      const vignette = c.createRadialGradient(
        x + w / 2,
        y + h / 2,
        232,
        x + w / 2,
        y + h / 2,
        Math.max(w, h) * 0.65,
      );
      vignette.addColorStop(0, "#00183100");
      vignette.addColorStop(1, "rgba(0,11,34," + dark * 0.82 + ")");
      c.fillStyle = vignette;
      c.fillRect(x, y, w, h);
    }
    return view;
  }
}
