import { layerView, lensRadius, toScreen, type Offset, type View } from "@/lib/island/skills/sky";

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function sparkle(tint: string) {
  const sprite = document.createElement("canvas");
  sprite.width = sprite.height = 48;
  const g = sprite.getContext("2d");
  if (!g) throw new Error("Cannot draw the telescope's star glow.");
  const halo = g.createRadialGradient(24, 24, 0, 24, 24, 24);
  halo.addColorStop(0, "#fff"); halo.addColorStop(.09, tint); halo.addColorStop(.28, `${tint}4d`); halo.addColorStop(1, `${tint}00`);
  g.fillStyle = halo; g.fillRect(0, 0, 48, 48);
  return sprite;
}

/** Paint once per viewport. This closer plane slides across the slow, distant
 * nebula outside the eyepiece without running a second full-screen shader. */
export function paintOuterStars(canvas: HTMLCanvasElement) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const ratio = Math.min(devicePixelRatio, 1.5, Math.sqrt(2_200_000 / (w * h)));
  const width = Math.round(w * ratio), height = Math.round(h * ratio);
  if (!width || !height || (canvas.width === width && canvas.height === height)) return;
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d");
  if (!g) return;
  g.scale(ratio, ratio);
  const blue = sparkle("#aad9ff"), warm = sparkle("#ffdda1");
  for (let i = 1; i <= w * h / 3300; i++) {
    const x = hash(i, 3) * w, y = hash(i, 7) * h, light = hash(i, 8) ** 5;
    const size = 3 + light * 12;
    g.globalAlpha = .28 + light * .58;
    g.drawImage(i % 5 ? blue : warm, x - size / 2, y - size / 2, size, size);
  }
}

const nearLayers = [
  { depth: 1.65, spacing: 74, density: .68, size: 1.95, seed: 47 },
  { depth: 2.2, spacing: 97, density: .65, size: 3, seed: 67 },
  { depth: 3.3, spacing: 92, density: .52, size: 4.2, seed: 89 },
];

export function createSkySparks() {
  const glows = [sparkle("#a9d8ff"), sparkle("#e1c4f4")];
  let next = 1.8, sequence = 0;
  const history = new Map<number, View>();
  let lastTime = 0;
  let meteor: { born: number; x: number; y: number; dx: number; dy: number; hue: number } | null = null;
  return (g: CanvasRenderingContext2D, view: View, w: number, h: number, t: number, calm: boolean, offset: Offset) => {
    const r = lensRadius(w, h);
    const exposure = Math.min(1, .011 / Math.max(.001, t - lastTime));
    lastTime = t;
    g.save(); g.globalCompositeOperation = "lighter";
    for (const layer of nearLayers) {
      const v = layerView(view, layer.depth, offset);
      const previous = history.get(layer.seed);
      history.set(layer.seed, v);
      const step = v.zoom * layer.depth, reach = (r + 28) / step, s = layer.spacing;
      const lastX = Math.ceil((v.x + reach) / s), lastY = Math.ceil((v.y + reach) / s);
      for (let iy = Math.floor((v.y - reach) / s); iy < lastY; iy++) for (let ix = Math.floor((v.x - reach) / s); ix < lastX; ix++) {
        const n = hash(ix + layer.seed, iy - layer.seed);
        if (n > layer.density) continue;
        const x = ((ix + .1 + .8 * hash(ix + layer.seed * 2, iy + 11)) * s - v.x) * step;
        const y = ((iy + .1 + .8 * hash(ix - 17, iy + layer.seed * 3)) * s - v.y) * step;
        if (x*x + y*y > (r + 24) ** 2) continue;
        const variation = hash(ix + 31, iy + layer.seed);
        const size = Math.max(3, Math.min(42, layer.size * v.zoom * (2 + 5 * variation)));
        g.globalAlpha = (.38 + .47 * variation) * (calm ? 1 : .82 + .18 * Math.sin(t * (1 + n) + variation * 60));
        // Exposure streaks are measured from the projected motion of this
        // particular depth plane. Stationary lights remain circular.
        const sprite = glows[variation > .8 ? 1 : 0];
        const vx = previous ? (v.x - previous.x) * step + x * (previous.zoom / v.zoom - 1) : 0;
        const vy = previous ? (v.y - previous.y) * step + y * (previous.zoom / v.zoom - 1) : 0;
        const streak = calm ? 0 : Math.min(42, Math.hypot(vx,vy) * exposure);
        if (streak > 2) {
          g.save();
          g.translate(w / 2 + x, h / 2 + y);
          g.rotate(Math.atan2(vy,vx));
          g.globalAlpha *= .68;
          g.drawImage(sprite, -size / 2 - streak * .26, -size * .4, size + streak, size * .8);
          g.restore();
        } else g.drawImage(sprite, w / 2 + x - size / 2, h / 2 + y - size / 2, size, size);
      }
    }

    const v = layerView(view, 1.4, offset);
    if (!calm && t >= next) {
      const dir = sequence % 2 === 0 ? 1 : -1;
      // Start inside the visible lens and leave the streak in sky coordinates if the observer pans.
      meteor = { born: t, x: v.x - dir * r * (.22 + .48 * hash(sequence, 8)) / v.zoom,
        y: v.y - r * (.18 + .44 * hash(sequence, 3)) / v.zoom, dx: dir * r * .93 / v.zoom,
        dy: r * .44 / v.zoom, hue: 184 + 95 * hash(sequence, 12) };
      next = t + 4 + 4 * hash(++sequence, 7);
    }
    if (!calm && meteor) {
      const age = t - meteor.born;
      if (age >= 1.15) meteor = null;
      else {
        const head = toScreen(v, w, h, meteor.x + age * meteor.dx, meteor.y + age * meteor.dy);
        const tailAge = Math.max(-.02, age - .27);
        const tail = toScreen(v, w, h, meteor.x + tailAge * meteor.dx, meteor.y + tailAge * meteor.dy);
        const trail = g.createLinearGradient(tail.x, tail.y, head.x, head.y);
        trail.addColorStop(0, "transparent"); trail.addColorStop(.65, `hsla(${meteor.hue},95%,73%,.6)`); trail.addColorStop(1, "#f5faff");
        g.globalAlpha = Math.sin(Math.PI * age / 1.15);
        g.strokeStyle = trail; g.lineWidth = Math.max(1.2, Math.min(2.6, r / 160)); g.lineCap = "round";
        g.shadowColor = `hsl(${meteor.hue},90%,74%)`; g.shadowBlur = 7;
        g.beginPath(); g.moveTo(tail.x, tail.y); g.lineTo(head.x, head.y); g.stroke();
        g.drawImage(glows[0], head.x - 8, head.y - 8, 16, 16);
      }
    }
    g.restore();
  };
}
