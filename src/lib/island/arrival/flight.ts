import { clamp, ease, portrait, type Point, type Art } from "./frame";

type Context = CanvasRenderingContext2D;
function cubic(t: number, a: number, b: number, c: number, d: number) {
  const s = 1 - t;
  return s * s * s * a + 3 * s * s * t * b + 3 * s * t * t * c + t * t * t * d;
}

// Flight path above the dock, on a separate depth plane from the shore.
// The launch continues past the viewport so another preview can start seamlessly.
export function flightPoint(a: Art, left: number, t: number) {
  const [x, y] = a.landing;
  const start = left - 126;
  if (t < 4.24) {
    const u = clamp(t / 4.24);
    return {
      // Give the wings enough clearance on the way in from a narrow screen.
      x:
        a === portrait
          ? cubic(u, start, start + 0.65 * (x - start), start + 0.75 * (x - start), x)
          : cubic(u, start, x * 0.46, x * 0.74, x),
      y: cubic(u, y - 55, y - (a === portrait ? 460 : 550), y - 175, y),
      h: cubic(u, 186, 340, 232, 0),
    };
  }
  const u = ease(7.1, 9.26, t);
  return {
    x: cubic(u, x, x + 124, a.size[0] + 144, a.size[0] + 393),
    y: cubic(u, y, y + 2, y - 426, y - 506),
    h: 274 * u,
  };
}

export function fly(c: Context, a: Art, left: number, t: number) {
  if (t >= 9.26) return;
  const p = flightPoint(a, left, t);
  const next = flightPoint(a, left, t + 0.015),
    prev = flightPoint(a, left, t - 0.015);
  const glide = 1 - ease(3.5, 4.22, t) + ease(7.09, 7.46, t);
  const pitch = 0.77 * glide * Math.atan2(next.y - prev.y, next.x - prev.x);
  const roll = (0.21 * Math.sin(1.55 * t) - 0.13) * glide;
  const scale = 0.72 + 0.52 * clamp(p.h / 208);
  // A broken chalk line traces the actual recent trajectory, skipping the folds.
  const fade = 1 - ease(3.2, 4.13, t) + ease(7.16, 7.76, t);
  c.save();
  if (fade > 0) {
    c.globalAlpha = fade * 0.95;
    c.strokeStyle = "#f7ffff";
    c.lineWidth = 7;
    c.lineCap = "round";
    c.setLineDash([13, 19]);
    c.beginPath();
    for (let i = 0; i <= 50; i++) {
      const v = flightPoint(a, left, t - 1.48 + i * 0.0296);
      c.lineTo(v.x, v.y);
    }
    c.stroke();
    c.setLineDash([]);
  }
  c.save();
  c.translate(p.x + 21 + p.h * 0.16, p.y + 10 + p.h * 0.61);
  c.rotate(pitch * 0.32);
  c.scale(scale, scale);
  c.globalAlpha = 0.08 + 0.23 * (1 - glide);
  c.fillStyle = "#41243a";
  c.beginPath();
  c.moveTo(-44, -15);
  c.lineTo(69, 2);
  c.lineTo(-44, 16);
  c.lineTo(-32, 0);
  c.fill();
  c.restore();
  c.globalAlpha = 1;
  c.translate(p.x, p.y);
  c.rotate(pitch);
  c.scale(scale, scale);
  // Individual folds share a keel. Rotate their span around it for banking.
  const project = (x: number, y: number, z: number): Point => {
    const bank = roll + 0.79;
    return [x + y * 0.18, y * Math.sin(bank) - z * Math.cos(bank)];
  };
  const nose = project(66, 0, 0);
  const facet = (color: string, ...v: Point[]) => {
    c.fillStyle = c.strokeStyle = color;
    c.lineWidth = 1;
    c.beginPath();
    for (const [x, y] of v) c.lineTo(x, y);
    c.closePath();
    c.fill();
    c.stroke();
  };
  const keel = project(-20, 0, -33),
    fold = project(-29, 0, 0);
  facet("#fdfdff", nose, project(-58, -48, 5), fold);
  facet("#d5dcf1", nose, project(-58, -48, 5), project(-24, -6, 0));
  facet("#8a93bd", nose, fold, keel);
  facet("#c3cae7", nose, keel, project(-14, 10, 0));
  facet("#ffffff", nose, project(-17, 8, 0), project(-57, 48, 7));
  facet("#e7edfb", nose, project(-56, 47, 7), project(-26, 16, 0));
  c.restore();
}
