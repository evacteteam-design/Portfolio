import { clamp, ease, type Point } from "./frame";
import { breaches, mixPoint } from "./voyage";
type C = CanvasRenderingContext2D;
const { sin, cos, PI } = Math;
const tau = PI * 2;

export function oval(c: C, x: number, y: number, w: number, h: number, ink: string) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, tau);
  c.fillStyle = ink;
  c.fill();
}
function curve(c: C, d: string, ink: string | CanvasGradient) {
  c.fillStyle = ink;
  c.fill(new Path2D(d));
}
// Foam flecks and contracting spray follow a short ballistic arc, then settle into rings.
export function splash(c: C, x: number, y: number, u: number, size: number) {
  if (u < 0 || u >= 1) return;
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.globalAlpha *= 1 - u * u;
  c.lineWidth = 3.5 * (1 - u) + 0.5;
  for (let j = 0; j < 3; j++) {
    const r = 9 + u * 90 + j * 11;
    c.strokeStyle = j === 1 ? "#9adfe9" : "#ebffff";
    c.beginPath();
    c.ellipse(0, 0, r, r * 0.26, 0, 1.5 * j + u, 1.5 * j + 4.8 + u);
    c.stroke();
  }
  for (let i = 0; i < 23; i++) {
    const f = clamp(u * (1 + 0.57 * sin(i * 27) ** 2));
    if (f >= 1) continue;
    const a = sin(i * 3.63),
      s = 2 + 4 * cos(i * 8) ** 2;
    const px = a * (12 + 90 * f),
      py = cos(i * 3) * 9 - 4 * f * (1 - f) * (14 + 58 * cos(i * 1.37) ** 4);
    c.beginPath();
    c.ellipse(px, py, s * (1 - f), s * (1 - f) * (1.2 + Math.abs(f - 0.52) * 3), a * (1 - 2 * f), 0, tau);
    c.fillStyle = i % 3 === 0 ? "#76d8e6" : "#f9ffff";
    c.fill();
  }
  c.restore();
}

function flipper(c: C, t: number) {
  const flick = 0.29 * sin(6 * t);
  c.save();
  c.translate(-68, 7);
  c.rotate(flick);
  curve(c, "M9 -12 Q-21 -3 -36 -13 Q-35 -1 -22 5 Q-22 15 -39 22 Q-18 28 6 7Z", "#225183");
  curve(c, "M-34 -11 Q-26 -6 -2 -6 L5 3 Q-22 2 -34 -11Z", "#59b0d2");
  c.restore();
  const coat = c.createLinearGradient(0, -37, 0, 25);
  coat.addColorStop(0, "#b9f4fc");
  coat.addColorStop(0.18, "#68bddc");
  coat.addColorStop(0.51, "#3987bd");
  coat.addColorStop(0.82, "#22528a");
  coat.addColorStop(1, "#173c69");
  const body =
    "M-76 4 Q-64 -11 -35 -22 Q-34 -36 -49 -49 Q-20 -49 -9 -29 Q42 -37 59 -10 Q69 -6 81 -6 Q92 -7 88 1 Q82 7 63 7 Q43 24 8 18 Q-27 12 -47 6 Q-59 5 -73 15Z";
  c.save();
  c.clip(new Path2D(body));
  curve(c, body, coat);
  curve(c, "M-72 16 Q-46 -2 -10 6 Q24 11 57 3 Q76 4 92 0 V46 H-72Z", "#f3fcf3");
  curve(c, "M-70 -1 Q-38 -25 0 -23 Q40 -24 58 -8 Q24 -37 -17 -35Z", "#ccffffab");
  curve(c, "M-10 -16 L21 -17 L0 -7 L-28 -7Z", "#bbffff44");
  c.restore();
  c.save();
  c.rotate(flick * 0.43);
  curve(c, "M19 3 Q-1 29 -28 27 Q-10 11 -12 0 Q1 -8 19 3", "#1d5385");
  curve(c, "M16 2 Q-4 9 -23 24 L-6 -2Z", "#337fb3");
  c.restore();
  oval(c, 45, -6, 5, 5.8, "#102b46");
  oval(c, 46.5, -8.6, 1.8, 1.8, "#fff");
  c.beginPath();
  c.moveTo(53, 1);
  c.quadraticCurveTo(60, 8, 82, 2);
  c.strokeStyle = "#173854";
  c.lineWidth = 1.6;
  c.stroke();
}

export function pod(c: C, age: number, foreground: boolean, quiet: boolean) {
  breaches.forEach((at, i) => {
    const front = i === 3 || i === 4;
    if (front !== foreground) return;
    const f = (age - at) / 1.63;
    if (f < -0.42 || f > 1.7) return;
    const scale = [0.7, 0.92, 0.64, 0.93, 0.64, 0.8, 1][i];
    const dir = front ? 1 : -1,
      x0 = [274, 123, 10, -196, -312, 270, 159][i];
    const travel = scale * 424,
      y = [-56, 40, -15, 259, 279, -48, 24][i],
      x = x0 + dir * f * travel;
    const h = (quiet ? 95 : 146) * scale;
    c.save();
    c.globalAlpha *= 0.26 * (1 - ease(1, 1.64, f)) * ease(-0.42, -0.06, f);
    c.translate(x, y + 7);
    c.scale(dir * scale, 0.48 * scale);
    curve(c, "M-87 -9L-69 -1 Q-5 -42 69 -6 L89 1L63 5Q12 34 -69 8L-92 14Z", "#063a57");
    c.restore();
    if (f < 1.2) {
      c.save();
      c.beginPath();
      c.rect(x - 155, y - 320, 310, 325);
      c.clip();
      c.translate(x, y - 4 * h * f * (1 - f));
      c.scale(dir * scale, scale);
      c.rotate(Math.atan2(4 * h * (2 * f - 1), travel));
      flipper(c, age + i);
      c.restore();
    }
    splash(c, x0, y, (f + 0.045) * 1.68, scale * 0.92);
    splash(c, x0 + dir * travel, y, (f - 0.945) * 1.48, scale * 1.29);
  });
}

// A tapered ribbon follows the arm's moving joint chain. Interpolate its
// normals for the two shaded sides and orient each sucker along the inside.
function tentacle(c: C, points: Point[], width: number, side: number, t: number) {
  const spine: Point[] = [];
  const ribbons: Point[][] = [[], [], [], [], []];
  const n = points.length - 1;
  for (let j = 0; j <= n * 8; j++) {
    const i = Math.min(n - 1, Math.floor(j / 8)),
      u = j / 8 - i;
    const a = points[Math.max(0, i - 1)],
      b = points[i],
      d = points[i + 1],
      e = points[Math.min(i + 2, n)];
    const val = (k: number) =>
      b[k] +
      0.5 *
        u *
        (d[k] - a[k] + u * (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k] + u * (3 * (b[k] - d[k]) + e[k] - a[k])));
    spine.push([val(0), val(1)]);
  }
  for (const [i, p] of spine.entries()) {
    const a = spine[Math.max(0, i - 1)],
      b = spine[Math.min(i + 1, spine.length - 1)];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]) + PI * 0.5;
    const s = i / (spine.length - 1),
      r = width * (1 - 0.96 * s ** 1.43) * (1 + 0.045 * sin(s * 11 - t * 4));
    for (const [k, v] of [-1, -0.76, 0.18, 0.62, 1].entries())
      ribbons[k].push([p[0] + cos(angle) * r * v * side, p[1] + sin(angle) * r * v * side]);
  }
  for (const [k, col] of ["#9b1731", "#ed332c", "#ff6834", "#ffb554"].entries()) {
    c.beginPath();
    for (const p of ribbons[k]) c.lineTo(...p);
    for (let j = spine.length - 1; j >= 0; j--) c.lineTo(...ribbons[k + 1][j]);
    c.fillStyle = c.strokeStyle = col;
    c.lineWidth = 1.1;
    c.fill();
    c.stroke();
  }
  for (let i = 4; i < spine.length - 2; i += 4) {
    const [x, y] = ribbons[3][i],
      r = width * (1 - (i / spine.length) ** 1.42) * 0.27;
    c.save();
    c.translate(x, y);
    c.rotate(Math.atan2(spine[i + 1][1] - spine[i - 1][1], spine[i + 1][0] - spine[i - 1][0]));
    oval(c, 0, 0, r, r * 0.76, "#ffdd86");
    oval(c, 0, 0, r * 0.55, r * 0.38, "#af3926");
    c.restore();
  }
  // The arc can cross the surface twice at very different points. Find
  // both edges of each exposed section, including when the tip dips in.
  return [...ribbons[0], ...ribbons[4].reverse()];
}

function surfaceFoam(c: C, outline: Point[], waterY: number, t: number) {
  const contact: number[] = [];
  for (let i = 0; i < outline.length; i++) {
    const [ax, ay] = outline[i],
      [bx, by] = outline[(i + 1) % outline.length];
    if (ay < waterY !== by < waterY) contact.push(ax + ((bx - ax) * (waterY - ay)) / (by - ay));
  }
  contact.sort((a, b) => a - b);
  for (let i = 1; i < contact.length; i += 2) {
    const left = contact[i - 1],
      right = contact[i];
    const middle = (left + right) * 0.5,
      radius = (right - left) * 0.5 + 9;
    oval(c, middle, waterY + 5, radius + 6, 7, "#003444a6");
    surf(c, middle, waterY, radius, t);
  }
}

// Small broken wave crests hide the moving intersections with the water.
function surf(c: C, x: number, y: number, radius: number, t: number) {
  for (let i = 0; i < 18; i++) {
    const u = (i - 8.5) / 9;
    const crest = Math.sin(3.3 * t + 5.7 * i);
    const edge = Math.cos(2.7 * t + i);
    const px = x + radius * u;
    const py = y + 4 * (1 - u * u) + crest * 3;
    oval(c, px, py, radius * (0.109 + 0.038 * edge), 4 + edge * 1.3, i % 3 === 1 ? "#82edf6" : "#e8ffff");
    oval(c, px + edge * 8, py + 6 + 4 * crest, radius * 0.061, 1.7, "#acf8fff0");
    if (crest > 0.25) oval(c, px, py - 11 * crest, 2, 2.5, "#ffffffcf");
  }
}

const arms = [
  [-318, -86, 1.1],
  [231, -64, 1.18],
  [-104, 89, 0.76],
  [150, 94, 0.96],
  [-301, 76, 0.56],
  [285, 56, 0.88],
];

function arm(c: C, i: number, t: number, quiet: boolean) {
  const rear = i < 2,
    side = i % 2 === 0 ? -1 : 1,
    outer = i >= 4;
  const rise = 1.68 + i * 0.38,
    reach = ease(rise, rise + 1.48, t);
  const grip = ease(4.1 + i * 0.25, 6.01 + i * 0.18, t);
  const sink = ease(6.64 + i * 0.17, 9.93 + i * 0.16, t);
  const [x, y, l] = arms[i];
  if (t < rise || sink >= 1) return;
  const near: Point[] = [
    [0, 36],
    [24, -52],
    [91, -168],
    [72, -253],
    [-3, -288],
    [-55, -248],
    [-40, -203],
    [-8, -213],
  ];
  const wrapped: Point[] = [
    [0, 34],
    [-8, -64],
    [-52, -174],
    [-124, -227],
    [-173, -213],
    [-185, -169],
    [-155, -147],
    [-131, -166],
  ];
  const chain = near.map((p, j): Point => {
    const [dx, dy] = mixPoint(p, wrapped[j], grip * (outer ? 0.4 : rear ? 0.8 : 1));
    const twist = quiet ? 0 : sin(t * 2.78 + i + j * 0.76) * j * 2.2;
    return [
      x + side * (dx * l + twist - (grip * (outer ? 106 : i === 3 ? 41 : 0) * j) / 7),
      y + dy * l + twist * 0.61 + (1 - reach + sink) * 364 * l,
    ];
  });
  c.save();
  c.beginPath();
  c.rect(x - 425, y - 520, 850, 520);
  c.clip();
  const outline = tentacle(c, chain, outer ? 26 : rear ? 36 : 31, side, quiet ? i : t);
  const shade = c.createLinearGradient(x, y - 143, x, y);
  shade.addColorStop(0, "#42153700");
  shade.addColorStop(0.8, "#7a12294a");
  shade.addColorStop(1, "#07354cb5");
  c.beginPath();
  for (const p of outline) c.lineTo(...p);
  c.fillStyle = shade;
  c.fill();
  c.restore();
  surfaceFoam(c, outline, y, quiet ? i : t + i);
  splash(c, x, y, t - rise - 0.38, 1.34);
  splash(c, x, y, t - 8.8 - i * 0.18, 1.1);
}

export function ghost(
  c: C,
  t: number,
  time: number,
  ship: HTMLImageElement,
  head: HTMLImageElement,
  quiet: boolean,
) {
  const storm = ease(0.6, 3, t) * (1 - ease(9.9, 12.6, t));
  const sink = ease(6.4, 9.5, t);
  const float = quiet ? 0 : Math.sin(time * 1.6);
  c.save();
  const shade = c.createRadialGradient(0, -4, 17, 0, -4, 439);
  shade.addColorStop(0, "#021b34ee");
  shade.addColorStop(0.7, "#01334a85");
  shade.addColorStop(1, "#08345100");
  c.scale(1, 0.5);
  c.fillStyle = shade;
  c.fillRect(-450, -450, 900, 900);
  for (let i = 1; i < 18; i++) {
    c.beginPath();
    const r = 88 + 16 * i + 8 * sin(i + time * 2),
      a = i * 4.31 - time * (0.18 + storm * 0.76);
    c.arc(0, 0, r, a, a + 1 + sin(i * 4) * 0.4);
    c.strokeStyle = i % 3 ? "#59f6f8" : "#eeffff";
    c.lineWidth = i % 3 ? 6 : 3;
    c.globalAlpha = 0.17 + storm * 0.49;
    c.stroke();
  }
  c.restore();
  if (storm > 0) {
    arm(c, 0, t, quiet);
    arm(c, 1, t, quiet);
    c.save();
    c.translate(-239, -131);
    c.beginPath();
    c.rect(-260, -420, 504, 420);
    c.clip();
    const u = 1 - ease(1.48, 3.48, t) + ease(8.24, 10.11, t);
    if (!quiet) c.translate(4 * sin(1.3 * t), -5 + 4 * cos(2 * t));
    c.drawImage(head, -137, -253 + u * 263, 274, 274);
    c.restore();
    splash(c, -245, -137, t - 2.42, 1.8);
    if (u < 0.93) surf(c, -239, -131, 122 * (1 - u * u), time);
  }
  if (sink < 1) {
    c.save();
    c.beginPath();
    c.rect(-450, -610, 900, 634);
    c.clip();
    c.translate(34 + 18 * sin(t * 0.8), 12 + float * 6 + sink * 431);
    c.rotate(float * 0.028 - (quiet ? 0.14 : 0.58) * sink + storm * (quiet ? 0 : 0.056) * sin(t * 6.4));
    c.drawImage(ship, -191, -363, 382, 382);
    c.restore();
    if (sink > 0.02 && sink < 0.94) surf(c, 28 - 122 * sink, 23, 158 * (1 - sink) + 26, time);
    for (let i = 0; i < 20; i++) {
      const v = (i * 0.127 + time * 0.26) % 1;
      oval(c, 60 + 161 * sin(i * 2.5 + v), -21 - v * 395, 2 + (i % 4), 1.7, "#81ffe4a6");
    }
  }
  if (storm > 0) {
    for (let i = 2; i < 6; i++) arm(c, i, t, quiet);
    for (let i = 0; i < 9; i++)
      splash(
        c,
        158 * sin(i * 2.27),
        32 + 29 * cos(i * 1.34),
        (t - 6.92 - i * 0.256) / 1.31,
        1.25 + (i % 3) * 0.62,
      );
  }
  for (let i = 0; i < 11; i++) {
    const f = t - 8 - i * 0.26;
    if (f < 0 || f > 2.9) continue;
    c.save();
    c.translate(sin(i * 16) * (73 + 98 * f), -9 + cos(i * 9) * f * 43);
    c.rotate(i + f * 0.39);
    c.globalAlpha = Math.min(1, f) * (1 - ease(1.7, 2.9, f));
    c.fillStyle = "#c78b47";
    c.fillRect(-14, -3, 28, 6);
    c.restore();
  }
}
