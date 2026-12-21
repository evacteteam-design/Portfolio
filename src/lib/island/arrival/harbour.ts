import { type Art, type Point, portrait } from "./frame";
type Context = CanvasRenderingContext2D;
const { sin, cos, PI } = Math,
  tau = 2 * PI;
function oval(c: Context, x: number, y: number, w: number, h: number, color: string, angle = 0) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, tau);
  c.fill();
}
function arc(c: Context, x: number, y: number, r: number, angle: number, span: number) {
  c.beginPath();
  c.ellipse(x, y, r, r * 0.35, 0, angle, angle + span);
  c.stroke();
}

// Water surfaces are bounded independently of the dock. Clip particles and
// caustic highlights to water, keeping all wooden posts and the sand dry.
export function waterMask(tall: boolean) {
  return new Path2D(
    tall
      ? "M-4096 186L185 205 85 342 18 466 122 545 362 690 442 759 439 790 220 756 109 776 109 913 160 919 161 866 354 913 354 994 404 994 406 918 681 979 681 1051 736 1051 740 990 787 980 940 1022 940 1700 -4096 1700Z"
      : "M-4096 0L461 0 328 188 299 240 560 388 741 525 773 556 527 513 475 511 423 550 353 577 354 697 422 702 422 653 647 706 649 787 716 794 718 722 1051 803 1051 865 1122 862 1124 801 1190 759 1536 865 1536 1100 -4096 1100Z",
  );
}

function fish(c: Context, x: number, y: number, size: number, t: number, heading: number) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  const tilt = heading + sin(t * 1.8) * 0.097;
  oval(c, 5, 18, 28, 9, "#04586550", tilt);
  c.rotate(tilt);
  const tail = sin(t * 8.72);
  // Forked tail pivots around the narrow part of the body.
  c.save();
  c.translate(-17, 0);
  c.rotate(0.34 * tail);
  c.scale(0.93 + 0.2 * cos(t * 8.72), 1);
  c.fillStyle = "#ff9953";
  c.beginPath();
  c.moveTo(5, 0);
  c.quadraticCurveTo(-6, -10, -22, -14);
  c.lineTo(-14, 0);
  c.lineTo(-22, 14);
  c.quadraticCurveTo(-5, 11, 5, 0);
  c.fill();
  c.restore();
  oval(c, 0, -11, 11, 6, "#ed713d", 0.22);
  c.beginPath();
  c.moveTo(-22, 0);
  c.bezierCurveTo(-16, -20, 13, -24, 32, 0);
  c.bezierCurveTo(17, 22, -8, 19, -22, 0);
  c.fillStyle = "#ffb052";
  c.fill();
  c.save();
  c.clip();
  oval(c, 4, 16, 30, 10, "#ffdf8d");
  for (const off of [-10, 4]) {
    c.fillStyle = "#f35a33";
    c.beginPath();
    c.moveTo(off, -19);
    c.quadraticCurveTo(off - 10, 1, off, 17);
    c.lineTo(off + 7, 17);
    c.quadraticCurveTo(off - 2, 1, off + 9, -19);
    c.fill();
  }
  oval(c, 5, -11, 12, 2, "#fff3ce80");
  c.restore();
  oval(c, 1, 6, 8, 4, "#ff8138", -0.29 + 0.25 * tail);
  oval(c, 19, -2, 3.6, 4.1, "#39262e");
  oval(c, 20, -3, 1.1, 1.4, "white");
  c.restore();
}

export function water(c: Context, a: Art, mask: Path2D, t: number, left: number) {
  const tall = a === portrait;
  c.save();
  c.clip(mask);
  // Small, angular facets catch light at different phases of the swell.
  for (let i = 0; i < 180; i++) {
    const span = a.size[0] - Math.min(0, left);
    const x = span * ((i * 0.618034) % 1) + Math.min(0, left) + sin(t * 0.82 + i) * 19;
    const y = a.size[1] * ((i * 0.352149) % 1) + sin(2 * t + 0.71 * i) * 4;
    const light = (0.5 + 0.5 * sin(1.37 * t + i * 7.16)) ** 3;
    const w = 15 + 17 * (1 + cos(i * 2.31)),
      h = 3.1 + 4 * sin(i) ** 2;
    c.globalAlpha = 0.18 * light;
    c.fillStyle = i % 3 ? "#a5f9ec" : "#026795";
    c.beginPath();
    c.moveTo(x - w, y + 4);
    c.lineTo(x - w * 0.18, y - h);
    c.lineTo(x + w, y - 3);
    c.lineTo(x + 0.27 * w, y + h);
    c.closePath();
    c.fill();
  }
  c.globalAlpha = 1;
  const school = tall
    ? [
        [153, 644, 53],
        [653, 1258, 110],
        [383, 1430, 216],
      ]
    : [
        [175, 563, 61],
        [1253, 909, 89],
        [167, 216, 88],
      ];
  school.forEach(([x, y, rx], j) => {
    for (let i = 0; i < (j === 2 ? 1 : 2); i++) {
      const u = t * (0.42 - 0.05 * j) + j * 1.53 - i * 0.89;
      const scale = 0.95 + 0.27 * cos(4 * i + j);
      const turn = cos(u);
      fish(
        c,
        x + sin(u) * rx - i * 44,
        y + 48 * i + 24 * cos(u) + sin(t * 2 - i) * 6,
        scale * (0.89 + 0.11 * Math.abs(turn)),
        t + i * 1.61 + j,
        Math.atan2(-24 * sin(u), rx * turn),
      );
    }
  });
  c.lineCap = "round";
  for (let i = 0; i < 67; i++) {
    const x = (a.size[0] + 100) * ((0.754877 * i) % 1) - 30 + 26 * sin(i * 4 + t * 0.72);
    const y = a.size[1] * ((0.56984 * i) % 1) + cos(t * 2 + i) * 6;
    const d = (0.5 + 0.5 * sin(t * 2.5 + i * 39.1)) ** 7;
    c.strokeStyle = "#fffdeb";
    c.lineWidth = 2.5;
    c.globalAlpha = d * 0.83;
    c.beginPath();
    c.moveTo(x - d * 14, y + 1.5);
    c.lineTo(x + d * 14, y - 1.5);
    c.stroke();
    if (i % 2 === 0) {
      c.beginPath();
      c.moveTo(x, y - d * 10);
      c.lineTo(x, y + d * 10);
      c.stroke();
    }
  }
  // Short broken crests advance diagonally up the beach, then dissolve.
  const coast = tall
    ? [
        [52, 510],
        [129, 575],
        [242, 641],
        [323, 690],
        [834, 1010],
      ]
    : [
        [350, 265],
        [475, 333],
        [593, 415],
        [655, 490],
        [1286, 822],
        [1427, 863],
      ];
  for (const [x, y] of coast) {
    const phase = (t * 0.46 + sin(x) + 1) % 1;
    c.globalAlpha = Math.sin(phase * PI) ** 2 * 0.67;
    c.save();
    c.translate(x + (phase - 0.84) * 38, y - (phase - 0.84) * 53);
    c.rotate(0.43);
    c.lineWidth = 1 + 3 * phase;
    c.strokeStyle = "#d4ffff";
    c.beginPath();
    c.moveTo(-45, 3);
    c.quadraticCurveTo(-30, -6, 0, 1);
    c.quadraticCurveTo(23, 6, 38, 0);
    c.stroke();
    oval(c, 46, 0, 4, 2, "#d4ffff");
    oval(c, 54, -2, 2, 1, "#d4ffff");
    c.restore();
  }
  c.restore();
  c.save();
  c.strokeStyle = "#e4ffff";
  c.lineWidth = 3;
  for (const [x, y] of a.posts) {
    for (let i = 0; i < 2; i++) {
      const f = (t * 0.56 + i * 0.5 + x * 0.29) % 1;
      c.globalAlpha = 0.65 * (1 - f);
      arc(c, x, y, (tall ? 31 : 36) + f * 33, 0.28 + f * 0.51, 2.69 - f * 0.97);
    }
  }
  c.restore();
}

function mooring(c: Context, a: Art, stern: Point, t: number) {
  const [px, py] = a.rope;
  const [x, y] = stern;
  c.beginPath();
  c.moveTo(px, py);
  c.quadraticCurveTo((px + x) / 2, Math.max(py, y) + 55 + 5 * sin(t * 2.04), x, y);
  c.strokeStyle = "#86482a";
  c.lineWidth = 8;
  c.stroke();
  c.strokeStyle = "#ffe2a2";
  c.lineWidth = 5.6;
  c.stroke();
  c.setLineDash([1, 8]);
  c.strokeStyle = "#ce824d";
  c.lineWidth = 4;
  c.stroke();
  c.setLineDash([]);
}

export function sailboat(c: Context, a: Art, asset: HTMLImageElement, t: number) {
  const [bx, by, s] = a.boat;
  const swell = t * 1.79;
  const x = bx + 3.4 * sin(swell * 0.66),
    y = by + 4.6 * sin(swell) + 1.8 * cos(t * 2.9);
  mooring(c, a, [x + s * 876, y + s * 795], t);
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.translate(526, 1050);
  c.rotate(0.022 * sin(swell - 0.68) + 0.009 * sin(t * 0.89));
  c.translate(-526, -1050);
  oval(c, 537, 1161, 461, 111, "#0344628f", -0.32);
  oval(c, 512, 1145, 408, 86, "#0a315761", -0.38);
  c.strokeStyle = "#aff8ef";
  c.lineWidth = 10;
  for (let i = 0; i < 2; i++) {
    const wave = (swell * 0.23 + i * 0.5) % 1;
    c.save();
    c.translate(494, 1082);
    c.rotate(-0.39);
    c.globalAlpha = (1 - wave) * 0.81;
    arc(c, 0, 17, 399 + wave * 132, 1.12 + wave * 0.53, 1.78);
    arc(c, 0, -22, 448 + wave * 102, 0.14, 0.69);
    c.restore();
  }
  c.drawImage(asset, 0, 0);
  c.restore();
}

export function garden(c: Context, a: Art, t: number) {
  const [x, y] = a.chimney;
  c.save();
  for (let i = 0; i < 6; i++) {
    const u = (t * 0.22 + i / 6) % 1;
    c.globalAlpha = 0.52 * (1 - u);
    oval(c, x - u * 109 + sin(u * 10) * 10, y - u * 185, 13 + 20 * u, 11 + 19 * u, "#fff2cc");
  }
  c.globalAlpha = 1;
  const beds =
    a === portrait
      ? [
          [430, 620],
          [699, 662],
          [364, 433],
        ]
      : [
          [804, 224],
          [931, 420],
          [1308, 480],
        ];
  // Two wings beat around the thorax, following a lazy figure eight above the flowers.
  beds.forEach(([x, y], i) => {
    const b = t * 0.82 + i * 2.1;
    c.save();
    c.translate(x + sin(b) * 76, y + cos(2 * b) * 28 + sin(t * 4) * 6);
    c.rotate(0.53 * sin(b * 2));
    c.scale(0.26 + 0.74 * Math.abs(sin(12 * t + i)), 1);
    for (const wing of [-1, 1]) {
      oval(c, wing * 8, -3, 7, 11, i === 1 ? "#ffbc38" : "#fff3be", wing * 0.59);
      oval(c, wing * 6, 5, 5, 6, i === 1 ? "#ff8c33" : "#fffef3");
    }
    oval(c, 0, 0, 1.7, 6, "#82411c");
    c.restore();
  });
  c.restore();
}
