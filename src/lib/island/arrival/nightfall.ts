import { clamp, ease } from "./frame";

import { sunsetDolphin } from "./sets";

type C = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
function hash(i: number) {
  const f = sin(i * 45.813 + 17) * 41721.117;
  return f - Math.floor(f);
}
function disk(c: C, x: number, y: number, r: number, color: string) {
  c.beginPath();
  c.arc(x, y, r, 0, 2 * PI);
  c.fillStyle = color;
  c.fill();
}
function haze(c: C, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function gradient(c: C, y: number, bottom: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, y, 0, bottom);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

// A uniform sky plus a denser diagonal band. Positions and colour stay fixed
// while each star has its own frequency, brightness and depth.
const stars = Array.from({ length: 2100 }, (_, i) => {
  const x = hash(i + 11);
  const y = i < 990 ? hash(20000 + i) : 0.89 - 0.86 * x + (hash(i + 41) + hash(i + 61) - 1) * 0.24;
  const brightness = hash(i + 710) ** 4;
  return {
    x,
    y,
    size: (0.32 + brightness * 1.19) * (i < 990 ? 1 : 0.62),
    phase: hash(i + 352) * 6,
    brightness,
  };
});
function sky(c: C, w: number, h: number, t: number, night: number) {
  const scale = clamp(w / 1070, 0.7, 1.85);
  c.save();
  c.globalCompositeOperation = "screen";
  c.globalAlpha = 0.28 * night;
  for (let i = 0; i < 19; i++) {
    const x = (i + 0.5) / 19,
      y = 0.89 - 0.86 * x;
    haze(c, x * w, y * h, h * (0.11 + hash(i) * 0.16), "#328cbe97");
  }
  for (const p of stars) {
    if (p.x * w + 3 < 0 || p.y > 1 || p.y < 0) continue;
    const x = p.x * w + 4 * sin(t * 0.035) * p.brightness,
      y = p.y * h;
    const flicker = sin(t * (1.28 + p.brightness) + p.phase);
    c.globalAlpha = night * clamp(0.43 + p.brightness * 0.4 + flicker * 0.19);
    const r = p.size * scale * (1 + flicker * 0.11);
    disk(c, x, y, r, p.phase > 5.35 ? "#ffe4ab" : p.phase > 3.3 ? "#b9ebff" : "#fffdfa");
    if (p.size > 1.37) {
      haze(c, x, y, 9 * r, "#79ddff83");
      c.fillStyle = "#d9ffff";
      c.fillRect(x - 3 * r, y - 0.34, 6 * r, 0.68);
      c.fillRect(x - 0.34, y - 3 * r, 0.68, 6 * r);
    }
  }
  c.restore();
}

// Draw two pleated curtains in columns. A slow wave moves the entire fold
// and the finer rays shimmer at a different rate near its lower edge.
function curtains(c: C, w: number, h: number, t: number, light: number) {
  if (light <= 0) return;
  c.save();
  c.globalCompositeOperation = "screen";
  const n = Math.min(460, Math.ceil(w / 2));
  for (const side of [0, 1]) {
    const band = c.createLinearGradient(0, 0, 0, 1);
    band.addColorStop(0, "#0051ff00");
    band.addColorStop(0.42, side ? "#0469fc3a" : "#2166ff48");
    band.addColorStop(0.75, side ? "#00eead91" : "#08baf384");
    band.addColorStop(0.89, side ? "#23ffacdd" : "#28eeff96");
    band.addColorStop(0.93, side ? "#a5ffd598" : "#16dcff4b");
    band.addColorStop(1, "#08ffad00");
    for (let i = -8; i < n + 8; i++) {
      const u = i / n,
        fold = u * 9 + 0.58 * sin(u * 12 - t * 0.34) + 0.36 * sin(t * 0.48 + side * 2);
      const y =
        h *
        (side
          ? 0.4 + 0.32 * u + 0.115 * sin(fold + 1.5) + 0.04 * cos(fold * 1.9)
          : 0.34 + 0.18 * sin(fold - 0.6) - 0.21 * u);
      const peak = 0.5 + 0.5 * cos(fold * 1.35 + t * 0.23);
      const height = h * (0.18 + 0.45 * peak + 0.048 * sin(u * 38 + t) + 0.04 * cos(u * 107 - t * 1.7));
      c.globalAlpha =
        light *
        (side ? 0.76 : 0.41) *
        (0.64 + 0.16 * cos(u * 101 - t) + 0.12 * cos(u * 235 + t) + 0.08 * hash(i)) *
        (0.33 + peak * 0.67);
      c.save();
      // Anchor each ray at the undulating base, independent of its height.
      const tilt = h * (0.06 + 0.02 * sin(fold));
      c.translate(u * w + tilt, y - height);
      c.transform(1, 0, -tilt, height, 0, 0);
      c.fillStyle = band;
      c.fillRect(0, 0, w / n + 0.43, 1);
      c.restore();
    }
  }
  c.restore();
}

const shower = [
  [4.55, 0.79, 0.16, -0.33, 0.31],
  [5.45, 0.97, 0.39, -0.18, 0.2],
  [6.55, 0.54, 0.115, -0.32, 0.34],
  [7.85, 0.78, 0.35, -0.16, 0.15],
  [10.3, 0.67, 0.1, -0.29, 0.36],
  [12.1, 0.88, 0.24, -0.29, 0.33],
];
function meteors(c: C, w: number, h: number, time: number) {
  c.save();
  c.globalCompositeOperation = "lighter";
  for (const [start, x, y, dx, dy] of shower) {
    const u = ((time % 14) - start) / 1.23;
    if (u < 0 || u >= 1) continue;
    const ax = w * (x + dx * u),
      ay = h * (y + dy * u);
    const tail = Math.min(u, 0.52) * (1 - 0.42 * u);
    const bx = ax - dx * w * tail,
      by = ay - dy * h * tail;
    c.globalAlpha = ease(0, 0.15, u) * (1 - ease(0.54, 1, u));
    const g = c.createLinearGradient(bx, by, ax, ay);
    g.addColorStop(0, "#73dfff00");
    g.addColorStop(0.75, "#9ce4ffd1");
    g.addColorStop(1, "#fff4b3");
    c.strokeStyle = g;
    c.lineWidth = clamp(w / 800, 1.1, 2.6);
    c.beginPath();
    c.moveTo(bx, by);
    c.lineTo(ax, ay);
    c.stroke();
    haze(c, ax, ay, 16, "#6dcfffbb");
    disk(c, ax, ay, 2.15, "#fffbe6");
    for (let i = 0; i < 13; i++) {
      const q = hash(i + 3);
      disk(c, ax + (bx - ax) * q, ay + (by - ay) * q + 3 * q * sin(i + u * 4), 1 - q, "#d6ffff");
    }
  }
  c.restore();
}

function hills(c: C, w: number, h: number, t: number, night: number) {
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side === 1 ? 0 : w, h);
    c.scale(side, 1);
    for (const layer of [0, 1]) {
      const span = w * (layer === 0 ? 0.34 : side === 1 ? 0.185 : 0.14);
      const rise = h * (layer === 0 ? 0.09 : 0.064);
      c.fillStyle = layer ? "#0c2841" : "#424f75";
      c.globalAlpha = layer ? 0.74 + 0.25 * night : 0.61;
      c.beginPath();
      c.moveTo(0, 0);
      for (let i = 0; i <= 46; i++) {
        const u = i / 46;
        const y =
          rise * (1 - u) * (0.95 + 0.29 * sin(17 * u + side * layer) + 0.23 * sin(7 * u) + 0.14 * hash(i));
        c.lineTo(span * u, -y);
      }
      c.closePath();
      c.fill();
      if (layer)
        for (let i = 0; i < 26; i++) {
          const x = hash(i + layer * 41) * span * 0.85;
          c.globalAlpha = (0.3 + 0.49 * night) * (0.68 + 0.28 * sin(t + 3 * i));
          disk(c, x, -h * 0.008 * hash(i), 1 + hash(i + 5), "#ffcb78");
        }
    }
    c.restore();
  }
}

function ocean(
  c: C,
  reflection: HTMLCanvasElement,
  w: number,
  h: number,
  y: number,
  t: number,
  sun: number,
  night: number,
) {
  const depth = h - y;
  c.save();
  c.fillStyle = gradient(c, y, h, "#ed8662", "#a36472", "#27526a", "#042b48");
  c.fillRect(0, y, w, depth);
  c.globalAlpha = night;
  c.fillStyle = gradient(c, y, h, "#0a607e", "#07315e", "#041737");
  c.fillRect(0, y, w, depth);
  c.globalAlpha = 0.34;
  // Sample the sky once. Drawing every strip back into its source would
  // repeatedly copy a full-resolution frame on some mobile GPUs.
  const { width: rw, height: rh } = reflection;
  reflection
    .getContext("2d")!
    .drawImage(c.canvas, 0, 0, c.canvas.width, y * c.getTransform().a, 0, 0, rw, rh);
  c.save();
  c.translate(0, y);
  c.scale(1, -1);
  // Break up the moon and coastline into undulating horizontal reflections.
  for (let row = 0; row < 50; row++) {
    const z = row / 50;
    const shift = (2 + 12 * z) * sin(row * 2.73 + 2.1 * t) + 8 * sin(row * 14.8 + t);
    c.drawImage(
      reflection,
      0,
      (1 - z - 1 / 50) * rh,
      rw,
      rh / 50,
      shift - 22,
      -(z + 1 / 50) * depth,
      w + 44,
      depth / 50 + 0.45,
    );
  }
  c.restore();
  const n = clamp(Math.floor(w * 1.15), 650, 2200);
  for (let i = 0; i < n; i++) {
    const z = hash(i + 42) ** 1.45;
    const px = w * hash(i + 877) + sin(t * 0.55 + i * 0.75) * 14;
    const py = y + z * depth + sin(t * 0.89 + i * 0.34) * (z * 2 + 0.66);
    const sparkle = 0.5 + 0.5 * sin(i + t * (1.4 + hash(i) * 0.64));
    const r = (5 + hash(i + 775) * 27) * (z + 0.26);
    const solar = clamp(1 - Math.abs(px - sun) / (w * (0.07 + 0.17 * z))) * (1 - night);
    const lunar = night * clamp(1 - Math.abs(px - w * 0.8) / (w * (0.038 + 0.105 * z)));
    const mint = night * clamp(0.4 + sin((px / w) * 10 + z * 4 - t * 0.4) * 0.51);
    c.globalAlpha = 0.38 + 0.4 * sparkle;
    c.fillStyle =
      solar > 0.3
        ? solar > 0.53
          ? "#fffca9"
          : "#ffbd57"
        : lunar * sparkle > 0.35
          ? "#a4ffffb5"
          : mint > 0.42 && sparkle > 0.45
            ? "#239eb2a3"
            : i % 3
              ? "#12375175"
              : "#9bcefa59";
    c.beginPath();
    c.moveTo(px - r, py);
    c.lineTo(px, py - (0.6 + z * 2.4));
    c.lineTo(px + r, py);
    c.lineTo(px + 0.3 * r, py + 1 + z * 2);
    c.fill();
  }
  c.restore();
}

export function nightfall(
  c: C,
  jetty: HTMLImageElement,
  reflection: HTMLCanvasElement,
  w: number,
  h: number,
  age: number,
  calm: boolean,
) {
  const t = calm ? 6.94 : age;
  const up = ease(0.35, 6.25, t);
  const night = ease(1.5, 5.45, t);
  const horizon = h * (0.415 + 0.238 * up),
    sun = w * (0.688 + 0.042 * up);
  const low = clamp(Math.min(w, h) * 0.066, 18, 90);
  const sy = horizon - low * (1.58 - 3.1 * ease(0.65, 4.65, t));
  c.save();
  c.fillStyle = gradient(c, 0, horizon, "#1366ae", "#538ccf", "#ff907c", "#ffdb79");
  c.fillRect(0, 0, w, h);
  c.globalAlpha = night;
  c.fillStyle = gradient(c, 0, horizon, "#020c29", "#092553", "#135584", "#258aa5");
  c.fillRect(0, 0, w, h);
  c.globalAlpha = 1;
  c.save();
  c.beginPath();
  c.rect(0, 0, w, horizon);
  // Keep an amber afterglow as the first brighter stars come into view.
  c.globalAlpha = 0.66 * sin(night * PI);
  c.fillStyle = gradient(c, 0, horizon, "#17234300", "#f3626200", "#ff9a5b");
  c.fillRect(0, 0, w, horizon);
  c.clip();
  if (night < 1) {
    c.globalAlpha = 1 - night;
    haze(c, sun, sy, h * 0.55, "#ffac258c");
    haze(c, sun, sy, low * 3, "#ffe86ae0");
    disk(c, sun, sy, low, "#fffdd2");
    for (let i = 0; i < 48; i++) {
      const x = (w + 200) * hash(i + 899) + t * 6 - 130;
      const cy = horizon * (0.27 + hash(i + 81) * 0.69);
      const radius = (0.016 + 0.093 * hash(i + 4)) * w;
      c.fillStyle = i % 2 ? "#fff4a76b" : "#ffb89694";
      c.beginPath();
      c.moveTo(x - radius, cy);
      c.lineTo(x - radius * 0.32, cy - 1);
      c.lineTo(x + radius * 0.18, cy - 3 - hash(i) * 6);
      c.lineTo(x + radius, cy + 1);
      c.lineTo(x + radius * 0.2, cy + 3);
      c.fill();
    }
    // A group of gulls crosses the last sunlight at different depths.
    c.save();
    c.lineCap = "round";
    c.strokeStyle = "#433243";
    for (let i = 0; i < 5; i++) {
      const size = low * (0.1 + 0.11 * hash(i + 8));
      const x = w * (0.43 + t * 0.053 + 0.036 * i);
      const y = horizon * (0.56 + Math.abs(i - 2) * 0.047) + sin(i + 2.7 * t) * 3;
      const wing = size * (0.35 + sin(5 * t + i * 3.3) * 0.62);
      c.globalAlpha = (1 - night) * 0.8;
      c.lineWidth = Math.max(1, size * 0.18);
      c.beginPath();
      c.moveTo(x - size, y - wing);
      c.quadraticCurveTo(x - size * 0.46, y - wing * 0.74 - 2, x, y);
      c.quadraticCurveTo(x + size * 0.46, y - wing * 0.74 - 2, x + size, y - wing);
      c.stroke();
    }
    c.restore();
  }
  if (night > 0) {
    sky(c, w, horizon, t, night);
    curtains(c, w, horizon, t, ease(2.7, 5.6, t));
    c.globalAlpha = night;
    const moonX = w * 0.8,
      moonY = horizon * 0.36;
    haze(c, moonX, moonY, low * 2.55, "#99d6ff80");
    c.beginPath();
    // Two arcs with shared tips keep the crescent crisp at every pixel density.
    const r = low * 0.6,
      angle = -0.68,
      tip = Math.acos(0.29);
    c.arc(moonX, moonY, r, angle + tip, angle + 2 * PI - tip);
    c.arc(
      moonX + 0.58 * r * cos(angle),
      moonY + 0.58 * r * sin(angle),
      r,
      angle + PI + tip,
      angle + PI - tip,
      true,
    );
    c.fillStyle = "#fff8cc";
    c.fill();
    meteors(c, w, horizon, t);
  }
  c.restore();
  hills(c, w, horizon, t, night);
  ocean(c, reflection, w, h, horizon, t, sun, night);
  const leap = Math.min(w * 0.173, h * 0.27);
  sunsetDolphin(c, t, w * 0.71, horizon + (h - horizon) * 0.32, leap);
  // The camera tilts toward the sky while the nearby pier moves down the frame.
  const jettyW = Math.min(h * (1.23 - 0.35 * up), w * (w < h ? 1.23 - 0.16 * up : 0.84));
  const jettyH = (jettyW * 2) / 3;
  const x = w < h ? -jettyW * 0.057 : 0,
    y = h - jettyH * 0.965;
  // The post meets the water just inside the edge of the transparent illustration.
  const postX = x + jettyW * 0.672,
    postY = y + jettyH * 0.865;
  c.save();
  c.translate(postX, postY);
  c.scale(jettyW / 1000, jettyW / 1000);
  for (let i = 0; i < 7; i++) {
    c.fillStyle = i % 2 ? "#07173580" : "#07173540";
    c.beginPath();
    c.ellipse(5 * sin(t + i * 2), i * 11, 55 - i * 3, 10, 0, 0, 2 * PI);
    c.fill();
  }
  c.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    const wave = (i / 3 + t * 0.52) % 1;
    c.strokeStyle = "#a5fff5";
    c.globalAlpha = (1 - wave) * 0.88;
    c.beginPath();
    c.ellipse(2 * cos(t + i * 2), 0, 48 + wave * 51, 8 + wave * 9, 0, 0, 2 * PI);
    c.stroke();
  }
  c.restore();
  c.drawImage(jetty, x, y, jettyW, jettyH);
  if (night > 0) {
    c.fillStyle = gradient(c, horizon * 0.75, h, "#0a254300", "#06245629", "#020e3c87");
    c.globalAlpha = night;
    c.fillRect(0, horizon * 0.75, w, h);
  }
  c.globalAlpha = 0.86 + 0.09 * sin(3.6 * t) + 0.045 * sin(7 * t);
  haze(c, x + jettyW * 0.119, y + jettyH * 0.4, jettyH * 0.23, "#ffb326a9");
  for (let i = 0; i < 19; i++) {
    const ox = w * (0.08 + 0.89 * hash(i + 191)),
      oy = h * (0.72 + hash(i + 418) * 0.26);
    const fx = ox + 13 * sin(t * 0.75 + 2 * i),
      fy = oy + 17 * cos(t * 0.83 + 5 * i);
    c.globalAlpha = (0.22 + 0.75 * night) * (0.5 + 0.5 * sin(t * 1.9 + i));
    haze(c, fx, fy, 8, "#ffb825cc");
    disk(c, fx, fy, 1.4, "#fff798");
  }
  c.restore();
}
