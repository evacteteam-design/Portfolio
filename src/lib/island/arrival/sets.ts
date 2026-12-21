import { ease, type Point } from "./frame";
import type { NightLights } from "./nightLights";
type C = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;

export function glow(c: C, x: number, y: number, r: number, alpha: number) {
  c.save();
  c.globalCompositeOperation = "lighter";
  c.globalAlpha *= alpha;
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, "#ffb235");
  light.addColorStop(1, "#ff9e1a00");
  c.fillStyle = light;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
  c.restore();
}
function box(c: C, color: string, x: number, y: number, w: number, h: number, r = 0) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = color;
  c.fill();
}
export function shadows(c: C, x: number, y: number, scale: number, opacity = 1) {
  c.save();
  c.globalAlpha *= opacity;
  c.translate(x, y);
  c.scale(scale, scale);
  for (const [cx, cy, w, h, a] of [
    [32, -11, 82, 22, 0.35],
    [-2, -3, 53, 13, 0.25],
  ]) {
    c.fillStyle = "rgba(58,29,39," + a + ")";
    c.beginPath();
    c.ellipse(cx, cy, w, h, -0.128, 0, PI * 2);
    c.fill();
  }
  c.restore();
}
export function board(c: C, t: number) {
  c.save();
  c.transform(0.87, 0.079, 0, 0.87, 467, 423);
  c.fillStyle = "#81502650";
  c.beginPath();
  c.ellipse(190, 336, 215, 20, -0.028, 0, 2 * PI);
  c.fill();
  for (const x of [28, 303]) {
    box(c, "#703620", x, 181, 28, 160, 3);
    box(c, "#b86b30", x, 182, 20, 159, 3);
  }
  box(c, "#73321a", 0, 0, 360, 234, 12);
  box(c, "#c47b38", -9, -8, 360, 232, 12);
  box(c, "#182b43", 1, 2, 339, 211, 6);
  c.fillStyle = "#fffaeb";
  c.font = "bold 23px sans-serif";
  c.fillText("Departures", 87, 51);
  c.save();
  c.translate(51, 40);
  c.rotate(-0.36);
  c.fill(
    new Path2D(
      "M-28 -12L-20 -12L-12 -4L-4 -4L-15 -25L-8 -25L9 -4L23 -4Q36 0 23 4H9L-8 25H-15L-4 4H-12L-20 12H-28L-23 0Z",
    ),
  );
  c.restore();
  c.textAlign = "center";
  Array.from("ORD→DEN").forEach((letter, i) => {
    const x = 13 + i * 45;
    box(c, "#2c4464", x, 79, 42, 75, 3);
    c.fillStyle = "#fffcf0";
    c.font = "bold 41px monospace";
    c.fillText(t > 0.3 + i * 0.085 ? letter : "FJRWQ"[Math.floor(t * 18 + i) % 5], x + 21, 130);
    box(c, "#07142388", x, 115, 42, 3);
  });
  c.fillStyle = "#aeccdb";
  c.font = "22px sans-serif";
  c.fillText("Chicago   to   Denver", 169, 191);
  c.restore();
}
export function studio(c: C, t: number) {
  c.save();
  c.transform(1, -0.39, 0, 1, 230, 518);
  box(c, "#d5eef2", 0, 0, 137, 87, 4);
  box(c, "#104574", 0, 0, 137, 14, 3);
  for (let i = 0; i < 4; i++) {
    box(c, "#7aa7c2", 10, i * 16 + 22, 50, 5, 1);
    box(c, i === 2 ? "#f59639" : "#80bbaa", 82, i * 16 + 22, 39, 5, 1);
  }
  c.restore();
  glow(c, 447, 415, 82, 0.28);
  for (let i = 0; i < 26; i++) {
    c.fillStyle = "rgba(255,246,172," + (0.33 + 0.3 * sin(i + t * 1.52)) + ")";
    c.beginPath();
    c.arc(
      261 + ((i * 293) % 626) + sin(i + t * 0.73) * 24,
      232 + ((i * 79) % 405) + sin(3 * i + t * 0.43) * 27,
      2.5,
      0,
      2 * PI,
    );
    c.fill();
  }
}

// Build a working sample on the illustrated display in its own coordinate system.
export function monitor(c: C, t: number, sample: number) {
  c.save();
  c.transform(1, 0.048, 0, 1, 762, 186);
  c.beginPath();
  c.roundRect(0, 0, 654, 325, 6);
  c.clip();
  const on = ease(0, 0.7, t);
  c.globalAlpha = on;
  box(c, "#f3f8fe", 0, 0, 654, 325);
  box(c, "#0f2d50", 0, 0, 654, 56);
  c.fillStyle = "white";
  c.font = "bold 27px sans-serif";
  c.fillText("UX Architect", 23, 37);
  c.fillStyle = "#183b5c";
  c.font = "bold 22px sans-serif";
  const inputs = ["Find a dog walker nearby", "Finish a project on time"];
  c.fillText(inputs[sample].slice(0, Math.floor(t * 22)), 24, 101);
  const steps = sample
    ? ["Pick a task", "Set a timer", "See progress"]
    : ["Find a walk", "Meet a walker", "Book a time"];
  for (let i = 0; i < 3; i++) {
    const x = 21 + i * 210;
    c.save();
    c.globalAlpha = ease(1.26 + i * 0.44, 1.73 + i * 0.44, t);
    box(c, "#dbeaf6", x, 130, 189, 171, 9);
    box(c, "#ffffff", x + 7, 137, 175, 157, 6);
    c.fillStyle = "#114874";
    c.fillText(steps[i], x + 15, 168);
    if (i === 0) {
      for (let j = 0; j < 3; j++) {
        box(c, "#82bbdd", x + 16, 183 + j * 24, 16, 16, sample ? 3 : 9);
        box(c, "#b7d8e6", x + 40, 185 + j * 24, 122, 10, 3);
      }
    } else if (i === 1) {
      c.lineWidth = 7;
      c.strokeStyle = "#38ac99";
      c.beginPath();
      c.arc(x + 94, 217, 30, 0, PI * 1.59);
      c.stroke();
      c.fillStyle = "#244064";
      c.font = "bold 17px sans-serif";
      c.fillText(sample ? "25m" : "4.9 ★", x + 73, 222);
    } else {
      for (let j = 0; j < 5; j++) box(c, "#7ab4eb", x + 16 + j * 31, 242 - j * 11, 24, 12 + j * 11, 3);
    }
    box(c, "#0864ba", x + 18, 264, 147, 19, 6);
    c.restore();
  }
  c.restore();
}

export function sunsetDolphin(c: C, t: number, x: number, y: number, span: number) {
  const f = ((t % 17) - 1.12) / 1.58;
  if (f < -0.16 || f > 1.55) return;
  const sx = 0,
    sy = 0,
    travel = 394;
  c.save();
  c.translate(x, y);
  c.scale(span / travel, span / travel);
  c.save();
  c.beginPath();
  c.rect(-154, -340, 700, 348);
  c.clip();
  c.translate(travel * f, -570 * f * (1 - f));
  c.rotate(Math.atan2(570 * (2 * f - 1), travel));
  c.scale(0.82, 0.82);
  c.save();
  c.translate(-74, 18);
  c.rotate(0.27 * sin(7 * t));
  c.fillStyle = "#3475aa";
  c.fill(new Path2D("M8 -5Q-6 -9-40 -4Q-33 6 -18 8L-31 29Q-1 24 9 4Z"));
  c.restore();
  const body = new Path2D(
    "M-82 14 Q-59 -20 -26 -25Q-28 -39 -42 -49Q-19 -52 0 -30Q54 -35 66 -10Q92 -10 89 -2 Q81 7 63 6 Q45 18 4 8 Q-45 -4 -76 23Z",
  );
  c.fillStyle = "#457fb3";
  c.fill(body);
  c.save();
  c.clip(body);
  c.fillStyle = "#9ed5e8";
  c.fill(new Path2D("M-73 6Q-35 -38 76 -21L54 -58H-64Z"));
  c.fillStyle = "#f4f6df";
  c.fill(new Path2D("M-76 20Q-49 -13 31 -2 Q60 3 92 -4V40H-76Z"));
  c.restore();
  c.fillStyle = "#286499";
  c.fill(new Path2D("M7 -6Q-6 12 -22 17Q-10 29 22 -3Z"));
  c.fillStyle = "#0a233e";
  c.beginPath();
  c.arc(43, -10, 4.2, 0, 2 * PI);
  c.fill();
  c.restore();
  for (const [x, start] of [
    [sx, 0],
    [sx + travel, 1],
  ]) {
    const u = (f - start + 0.06) * 1.85;
    if (u < 0 || u >= 1) continue;
    c.save();
    c.globalAlpha = 1 - u;
    c.fillStyle = c.strokeStyle = "#d8fffc";
    c.lineWidth = 4;
    c.beginPath();
    c.ellipse(x, sy + 8, 25 + u * 83, 6 + u * 19, 0, 0, 2 * PI);
    c.stroke();
    for (let i = 0; i < 19; i++) {
      c.beginPath();
      c.arc(
        x + sin(23 * i) * u * 97,
        sy + 12 - 4 * u * (1 - u) * (38 + 32 * cos(i * 17)),
        2 + (i % 5),
        0,
        2 * PI,
      );
      c.fill();
    }
    c.restore();
  }
  c.restore();
}
export function seaLight(c: C, t: number, strength = 1) {
  c.save();
  for (let i = 0; i < 170; i++) {
    const x = ((i * 379) % 1536) + 18 * sin(t * 1.35 + i),
      y = ((i * 257.87) % 1024) + sin(i + t) * 6;
    if ((x - 765) ** 2 / 735 ** 2 + (y - 486) ** 2 / 408 ** 2 < 1) continue;
    c.globalAlpha = strength * 0.62 * (0.5 + 0.5 * sin(t * 2.24 + i * 7.7)) ** 4;
    c.fillStyle = y > 784 && i % 4 === 0 ? "#ffe4a2" : "#9beeff";
    const w = 5 + 24 * (0.5 + 0.5 * sin(i * 3.8 + t));
    c.beginPath();
    c.moveTo(x - w, y + 1);
    c.lineTo(x, y - 3);
    c.lineTo(x + w, y - 1);
    c.lineTo(x + 5, y + 2);
    c.fill();
  }
  c.globalAlpha = strength;
  glow(c, 336, 185, 97, 0.35 + 0.23 * sin(t * 2.48));
  for (const [x, y] of [
    [459, 351],
    [650, 666],
    [816, 667],
    [981, 416],
    [673, 417],
    [847, 230],
    [697, 228],
    [1090, 304],
  ]) {
    glow(c, x, y, 35, 0.32 + 0.12 * sin(t * 2 + x));
  }
  c.translate(339, 190);
  c.rotate(sin(t * 0.53) * 0.38 - 0.18);
  const cone = c.createLinearGradient(0, 0, 483, 0);
  cone.addColorStop(0, "#ffdf843f");
  cone.addColorStop(1, "#ffefaf00");
  c.fillStyle = cone;
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(486, -59);
  c.lineTo(486, 60);
  c.fill();
  c.restore();
}
// The water surrounding the island extends into wider and taller screens.
// Reflect open water from the painting and fade into the deep sea at distance.
export function oceanEdge(
  c: C,
  land: HTMLImageElement,
  left: number,
  top: number,
  width: number,
  height: number,
  t: number,
) {
  const base = "#044865";
  c.fillStyle = base;
  c.fillRect(left, top, width, height);
  for (const [x, y, dx, dy] of [
    [0, 0, 0, -1],
    [0, 1024, 0, 1],
    [0, 0, -1, 0],
    [1536, 0, 1, 0],
  ]) {
    if (
      (dx < 0 && left >= 0) ||
      (dx > 0 && left + width <= 1536) ||
      (dy < 0 && top >= 0) ||
      (dy > 0 && top + height <= 1024)
    )
      continue;
    const span = dx ? 147 : 194;
    c.save();
    c.translate(x, y);
    c.scale(dx ? -1 : 1, dy ? -1 : 1);
    if (dx) c.drawImage(land, x ? 1498 : 0, 0, 38, 1024, x ? -span : 0, 0, span, 1024);
    else c.drawImage(land, 0, y ? 955 : 0, 1536, y ? 69 : 58, 0, y ? -span : 0, 1536, span);
    c.restore();
    const g = c.createLinearGradient(x, y, x + dx * span, y + dy * span);
    g.addColorStop(0, base + "00");
    g.addColorStop(0.3, base + "6b");
    g.addColorStop(1, base);
    c.fillStyle = g;
    c.fillRect(x, y, dx ? dx * width : 1536, dy ? dy * height : 1024);
  }
  // The corners are visible on ultrawide displays and at the end of the zoom.
  for (const x of [0, 1536])
    for (const y of [0, 1024]) {
      if ((x ? left + width <= x : left >= 0) || (y ? top + height <= y : top >= 0)) continue;
      c.save();
      c.translate(x, y);
      c.scale(x ? 1 : -1, y ? 1 : -1);
      c.scale(147, 194);
      c.save();
      c.scale(x ? -1 : 1, y ? -1 : 1);
      c.drawImage(land, x ? 1498 : 0, y ? 955 : 0, 38, y ? 69 : 58, x ? -1 : 0, y ? -1 : 0, 1, 1);
      c.restore();
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, base + "00");
      g.addColorStop(0.3, base + "6b");
      g.addColorStop(1, base);
      c.fillStyle = g;
      c.fillRect(0, 0, 1, 1);
      c.restore();
    }
  c.save();
  for (let i = 0; i < 230; i++) {
    const x = left + (((i * 379) % 1019) * width) / 1019,
      y = top + (((i * 193) % 1027) * height) / 1027;
    if (x > 0 && x < 1536 && y > 0 && y < 1024) continue;
    c.fillStyle = "#57c1dc";
    c.globalAlpha = 0.09 + 0.14 * (0.5 + 0.5 * sin(t * 1.2 + i)) ** 3;
    c.beginPath();
    c.ellipse(x, y, 10 + 9 * sin(i * 9 + t), 2, 0, 0, PI * 2);
    c.fill();
  }
  c.restore();
}
export function drawMap(
  c: C,
  land: HTMLImageElement,
  boat: HTMLImageElement,
  t: number,
  route: Point[],
  night: NightLights | undefined,
  dusk: number,
) {
  c.drawImage(land, 0, 0);
  c.drawImage(boat, 431, 719 + 3 * sin(t * 1.64), 158, 236);
  if (dusk < 1) seaLight(c, t, 1 - dusk);
  if (night && dusk > 0) night(c, t, true, dusk);
  if (route.length > 1) {
    c.save();
    c.strokeStyle = "#fffbd5";
    c.lineWidth = 5;
    c.lineCap = "round";
    c.setLineDash([1, 14]);
    c.lineDashOffset = -t * 22;
    c.beginPath();
    for (const p of route) c.lineTo(...p);
    c.stroke();
    const end = route[route.length - 1];
    c.setLineDash([]);
    c.beginPath();
    c.ellipse(...end, 16 + sin(t * 7) * 2, 9, 0, 0, PI * 2);
    c.stroke();
    c.restore();
  }
}
