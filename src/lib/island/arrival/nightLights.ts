import { glow } from "./sets";
import type { Point } from "./frame";

type C = CanvasRenderingContext2D;
export type NightLights = (c: C, time: number, nearIsland: boolean, strength?: number) => void;
const { sin, cos, PI } = Math;

// Light positions are in the same coordinates as the trails and island painting.
const lamps: Point[] = [
  [459, 356],
  [672, 417],
  [980, 426],
  [697, 231],
  [847, 231],
  [650, 666],
  [816, 666],
];
const beds: Point[] = [
  [468, 600],
  [1068, 605],
  [1230, 465],
  [562, 348],
  [917, 327],
];
const windows: Point[] = [
  [1019, 352],
  [1083, 291],
  [1136, 385],
  [1223, 377],
];

function pool(c: C, x: number, y: number, rx: number, ry: number, color: string) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}

// Bake the light falling on the ground and architecture once. Multiplying by
// the painting retains the mullions, shingle shadows and detail of the paths.
function lightMap(land: HTMLImageElement) {
  const map = document.createElement("canvas");
  map.width = land.naturalWidth;
  map.height = land.naturalHeight;
  const c = map.getContext("2d", { alpha: false })!;
  c.globalCompositeOperation = "lighter";
  pool(c, 738, 496, 428, 340, "#194052ab");
  pool(c, 735, 821, 236, 143, "#37619fc2");
  pool(c, 486, 832, 127, 150, "#583625b9");
  for (const [x, y] of lamps) {
    pool(c, x, y + 37, 111, 54, "#ff921fd4");
    pool(c, x, y, 48, 52, "#ff8c27b8");
    pool(c, x, y, 20, 23, "#ffe785");
  }
  pool(c, 1074, 438, 133, 62, "#ee844bbe");
  pool(c, 1079, 371, 200, 120, "#b4491c86");
  for (const [x, y] of windows) {
    pool(c, x, y, 46, 51, "#ffbd33");
    pool(c, x, y, 30, 33, "#ffdc57");
  }
  pool(c, 337, 189, 97, 99, "#ffac41");
  pool(c, 337, 189, 47, 41, "#fff4ab");
  for (const [x, y] of [
    [313, 261],
    [363, 266],
    [310, 299],
    [306, 337],
  ]) {
    pool(c, x, y, 24, 31, "#ffb51f");
  }
  pool(c, 382, 381, 81, 51, "#ff94444d");
  c.globalCompositeOperation = "multiply";
  c.drawImage(land, 0, 0);
  return map;
}

// Project the turning beam into the island's shallow isometric view.
function lighthouse(c: C, t: number) {
  const a = t * 0.58 + 0.2;
  const dx = cos(a),
    dy = 0.47 * sin(a);
  const reach = 760 * Math.hypot(dx, dy);
  c.save();
  c.translate(338, 187);
  c.rotate(Math.atan2(dy, dx));
  const cone = c.createLinearGradient(0, 0, reach, 0);
  cone.addColorStop(0, "#ffeda46e");
  cone.addColorStop(0.46, "#ffecad30");
  cone.addColorStop(1, "#ffeda400");
  c.fillStyle = cone;
  c.globalAlpha *= 0.2;
  for (let i = 0; i < 5; i++) {
    const edge = 72 + 14 * i;
    c.beginPath();
    c.moveTo(14, -9);
    c.lineTo(reach, -edge);
    c.lineTo(reach, edge);
    c.lineTo(14, 9);
    c.fill();
  }
  c.restore();
  const flare = Math.max(0, sin(a)) ** 18;
  glow(c, 338, 186, 123, 0.29 + 0.27 * flare);
  pool(c, 338, 187, 82 + 139 * flare, 6 + 5 * flare, "#fff7bd85");
}

function reflections(c: C, t: number, strength: number) {
  // The path lights break into short streaks in the moving water by the pier.
  for (const [x, y] of [
    [605, 921],
    [851, 920],
    [330, 804],
    [1258, 777],
  ]) {
    for (let i = 0; i < 8; i++) {
      const u = (i + 0.5) / 8;
      const px = x + sin(t * 1.6 + i * 11 + x) * (3 + 9 * u);
      const py = y + u * 83 + sin(i * 3 + t * 1.75) * 3;
      const w = (18 - 9 * u) * (1 + 0.4 * cos(i + t * 1.49));
      c.globalAlpha = strength * (1 - u) * (0.45 + 0.35 * sin(t * 2.3 + i * 4 + x));
      c.fillStyle = "#ffbd65";
      c.beginPath();
      c.moveTo(px - w, py);
      c.lineTo(px, py - 3);
      c.lineTo(px + w, py);
      c.lineTo(px - 2, py + 3);
      c.fill();
    }
  }
  c.globalAlpha = strength;
}

// In the two desk scenes the lamp, foliage and hair overlap the window.
// Keep the blue light inside the visible panes and off the wooden dividers.
const panes = [
  [
    "M0 0H295L0 280Z",
    "M128 370L194 313V357L128 385Z M213 302L271 275V331L213 352Z",
    "M321 255L386 230V286L321 311Z M406 224L473 198V255L406 280Z",
    "M128 402L194 375V388Q181 378 157 397L165 404Q136 398 128 416Z",
    "M213 368L271 347V406L241 418Q230 404 214 411Z",
    "M321 331L386 305V363L321 389Z M406 299L473 273V332L406 357Z",
  ].join(" "),
  [
    "M120 0H358V85L120 115Z M404 0H572V55L404 78Z",
    "M120 155L358 119V229L330 235L332 225L273 255L254 259L249 250L237 263L120 270Z",
    "M403 114L572 88V179Q530 185 505 212L403 232Z",
  ].join(" "),
];

// A project can be revisited from the cottage at night. Keep the board and
// screens at full contrast by lighting their surroundings before drawing them.
export function projectAtNight(c: C, shot: number) {
  c.save();
  c.globalCompositeOperation = "multiply";
  if (shot === 1) {
    c.fillStyle = "#3b5798";
    c.fillRect(0, 0, 1536, 1024);
    c.globalCompositeOperation = "lighter";
    pool(c, 382, 742, 455, 200, "#ffab493c");
    for (const [x, y] of [
      [1270, 238],
      [1419, 104],
      [1533, 305],
    ]) {
      pool(c, x, y, 90, 102, "#ff9a236e");
      // Light the glass either side of the window frame.
      for (const side of [-1, 1])
        for (const row of [-1, 1]) {
          pool(c, x + side * 15, y + row * 17 + side * 3, 17, 20, "#ffb542ac");
        }
    }
  } else {
    const studio = shot === 2;
    const [x, y] = studio ? [440, 430] : [568, 290];
    const warmth = c.createRadialGradient(x, y + 100, 46, x, y + 100, studio ? 565 : 749);
    warmth.addColorStop(0, "#fff3cd");
    warmth.addColorStop(0.52, "#c29c90");
    warmth.addColorStop(1, "#555481");
    c.fillStyle = warmth;
    c.fillRect(0, 0, 1536, 1024);
    // Blue moonlight on the ocean visible through the studio windows.
    c.fillStyle = "#2a5292";
    c.fill(new Path2D(panes[studio ? 0 : 1]));
    c.globalCompositeOperation = "lighter";
    pool(c, x, y, 115, 99, "#ffc85866");
    pool(c, x, y + 104, 205, 137, "#ffb03f30");
  }
  c.restore();
}

export function createNightLights(land: HTMLImageElement): NightLights {
  const light = lightMap(land);
  return (c, t, nearIsland, strength = 1) => {
    // Tint the entire viewport, including any sea outside the painted bounds.
    c.save();
    c.globalAlpha = strength;
    c.save();
    c.resetTransform();
    c.globalCompositeOperation = "multiply";
    c.fillStyle = "#344f94";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.globalCompositeOperation = "lighter";
    c.fillStyle = "#050e24";
    c.fillRect(0, 0, c.canvas.width, c.canvas.height);
    c.restore();
    if (nearIsland) {
      c.globalCompositeOperation = "lighter";
      c.drawImage(light, 0, 0);
      for (const [x, y] of lamps) {
        const intensity = 0.36 + 0.06 * sin(2.3 * t + x) + 0.04 * sin(5 * t + y);
        glow(c, x, y, 48, intensity);
        pool(c, x, y, 14, 16, "#ffe5aaa1");
      }
      for (const [x, y] of windows) {
        glow(c, x, y, 72, 0.19 + 0.04 * cos(t * 1.72 + x));
      }
      // Moonlit foam in the open water beyond the beach.
      for (let i = 0; i < 52; i++) {
        const x = ((i * 379) % 1536) + 8 * sin(t + i);
        const y = i % 2 ? 919 + ((i * 17) % 94) : 16 + ((i * 37) % 75);
        const shimmer = (0.5 + 0.5 * sin(i * 13.1 + t * 1.75)) ** 3;
        c.fillStyle = "#6ddcfa";
        c.globalAlpha = strength * shimmer * 0.56;
        c.beginPath();
        c.ellipse(x, y, 6 + 11 * shimmer, 1.6, 0, 0, 2 * PI);
        c.fill();
      }
      reflections(c, t, strength);
      lighthouse(c, t);
      // Fireflies drift over the flower beds, well clear of the walking route.
      for (let i = 0; i < 34; i++) {
        const [cx, cy] = beds[i % beds.length];
        const x = cx + 99 * sin(i * 4.34 + 0.34 * t) + 12 * cos(t + i);
        const y = cy + 42 * cos(i * 7.2 + 0.54 * t) + 13 * sin(t * 1.3 + i);
        c.globalAlpha = strength * (0.5 + 0.5 * sin(1.76 * t + i * 24.65)) ** 2;
        pool(c, x, y, 9, 9, "#ffc63889");
        c.fillStyle = "#fff9a9";
        c.beginPath();
        c.arc(x, y, 1.8, 0, 2 * PI);
        c.fill();
      }
    }
    c.restore();
  };
}
