import type { ZodiacName } from "@/lib/island/assets";

type Offset = [number, number];
type Motion = (u: number, v: number, time: number) => Offset;
const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t); };
const burst = (t: number, period: number, power: number) => Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 / period)), power);
function sum(...offsets: Offset[]): Offset {
  let x = 0, y = 0;
  for (const [dx, dy] of offsets) { x += dx; y += dy; }
  return [x, y];
}

/** Original Pip joint masks in normalized artwork coordinates, corrected for each image's aspect. */
export function zodiacMotion(name: ZodiacName, aspect: number): Motion {
  const bump = (u: number, v: number, cx: number, cy: number, radius: number) => {
    const d = Math.hypot((u - cx) * aspect, v - cy) / radius;
    return d >= 1 ? 0 : (1 - d * d) ** 2;
  };
  const swing = (u: number, v: number, cx: number, cy: number, angle: number, mask: number): Offset => {
    if (mask <= 0) return [0, 0];
    const x = (u - cx) * aspect, y = v - cy, a = angle * mask, c = Math.cos(a), s = Math.sin(a);
    return [(x * c - y * s - x) / aspect, x * s + y * c - y];
  };
  const limb = (u: number, v: number, px: number, py: number, angle: number, cx: number, cy: number, r: number, len: number) =>
    swing(u, v, px, py, angle, bump(u, v, cx, cy, r) * ease(Math.hypot((u - px) * aspect, v - py) / len));
  const motions: Record<ZodiacName, Motion> = {
    aries(u,v,t) { const c = (t/6)%1, k = c<.55 ? -ease(c/.55)*.6 : c<.7 ? -.6+1.8*ease((c-.55)/.15) : 1.2*(1-ease((c-.7)/.3));
      const low = ease((v-.45)/.3);
      return sum([-k*.05*(1-ease(u))**1.3,0],swing(u,v,.35,.5,-k*.18,bump(u,v,.25,.3,.4)),
        [Math.sin(t*2.1+v*6)*.008*low,Math.sin(t*2+u*8)*.022*low],[0,Math.sin(t*2.2-u*6)*.035*ease((u-.6)/.3)*(1-ease((v-.5)/.3))]); },
    taurus(u,v,t) { const shake = Math.sin(t*16)*burst(t,5.5,3)*.15;
      return sum(swing(u,v,.3,.45,shake,bump(u,v,.2,.3,.38)),[Math.sin(t*3+v*5)*.01*bump(u,v,.15,.55,.3),0],
        [0,Math.sin(t*2.4-u*7)*.03*ease((u-.55)/.4)],[Math.sin(t*1.1)*.004,Math.sin(t*1.7)*.012]); },
    gemini(u,v,t) { const a = Math.sin(t*1.6)*.22, b = Math.sin(t*1.3+1)*.25;
      return sum(swing(u,v,.3,.35,a,bump(u,v,.08,.25,.3)),swing(u,v,.7,.35,a,bump(u,v,.92,.25,.3)),
        swing(u,v,.35,.65,b,bump(u,v,.2,.85,.22)),swing(u,v,.65,.65,-b,bump(u,v,.8,.85,.22)),
        swing(u,v,.38,.2,Math.sin(t*2)*.5,bump(u,v,.38,.17,.1)),swing(u,v,.62,.2,-Math.sin(t*2+.7)*.5,bump(u,v,.6,.18,.1)),
        [0,Math.sin(t*1.6)*.02*bump(u,v,.5,.5,.25)]); },
    cancer(u,v,t) { const l = Math.sin(t*1.1)*.2+Math.sin(t*2.7)*.05, r = Math.sin(t*1.1+2.4)*.2+Math.sin(t*2.7+1)*.05;
      return sum([0,Math.sin(t*.9)*.012],limb(u,v,.27,.28,l,.14,.55,.4,.4),limb(u,v,.72,.5,-r,.84,.68,.36,.4),
        [Math.sin(t*1.6+v*7)*.008*bump(u,v,.5,.75,.3),Math.sin(t*1.6+u*7)*.014*bump(u,v,.5,.75,.3)],
        [Math.sin(t*1.2+u*6)*.01*bump(u,v,.7,.12,.25),Math.sin(t*1.4)*.015*bump(u,v,.7,.12,.25)]); },
    leo(u,v,t) { const g = t*3.2;
      return sum([0,Math.sin(g)*.025],swing(u,v,.5,.5,Math.sin(g+.6)*.03,1),swing(u,v,.25,.55,Math.sin(g)*.35,bump(u,v,.18,.8,.28)),
        swing(u,v,.5,.5,-Math.sin(g)*.25,bump(u,v,.5,.7,.25)),[Math.sin(t*2-u*9+v*3)*.015*bump(u,v,.25,.3,.35),Math.sin(t*2.3+u*8)*.025*bump(u,v,.25,.3,.35)],
        swing(u,v,.78,.65,Math.sin(t*2.2)*.25,bump(u,v,.88,.4,.3)),swing(u,v,.2,.4,burst(t,7,5)*.3,bump(u,v,.06,.3,.2))); },
    virgo(u,v,t) { const f = Math.sin(t*2.2)*.3;
      return sum([0,Math.sin(t*1.1)*.02],swing(u,v,.5,.42,f,bump(u,v,.25,.28,.4)),swing(u,v,.58,.42,-f,bump(u,v,.8,.35,.3)),
        swing(u,v,.66,.3,Math.sin(t*1.8)*.2,bump(u,v,.75,.1,.2)),[Math.sin(t*2.5+u*6)*.02*bump(u,v,.3,.75,.3),Math.sin(t*2.5+u*6)*.03*bump(u,v,.3,.75,.3)]); },
    libra(u,v,t) { const b = Math.sin(t*1.1)*.16;
      return sum(swing(u,v,.5,.3,b,bump(u,v,.2,.35,.35)),swing(u,v,.5,.3,b,bump(u,v,.8,.35,.35)),swing(u,v,.5,.5,-Math.sin(t*1.1-.4)*.2,bump(u,v,.5,.8,.25)),
        swing(u,v,.5,.3,Math.sin(t*1.1+.5)*.06,bump(u,v,.5,.12,.25)),[0,Math.sin(t*3+Math.abs(u-.5)*10)*.01*ease(Math.abs(u-.5)/.3)]); },
    scorpio(u,v,t) { const c = (t/4.5)%1, k = c<.5 ? -ease(c/.5) : c<.62 ? -1+1.9*ease((c-.5)/.12) : .9*(1-ease((c-.62)/.38));
      return sum(swing(u,v,.62,.62,k*.24,bump(u,v,.78,.3,.38)),swing(u,v,.3,.5,Math.sin(t*3.5)*.1,bump(u,v,.12,.5,.3)),
        swing(u,v,.5,.65,Math.sin(t*3.5+2)*.12,bump(u,v,.38,.82,.25)),[Math.sin(t*2.3)*.01*bump(u,v,.3,.2,.25),Math.sin(t*2.3)*.025*bump(u,v,.3,.2,.25)],
        [0,Math.sin(t*2.5+u*6)*.018*bump(u,v,.78,.65,.25)]); },
    sagittarius(u,v,t) { const g = t*1.6;
      return sum([0,Math.sin(g)*.03],swing(u,v,.55,.5,Math.sin(g+.5)*.035,1),limb(u,v,.6,.4,Math.sin(t*2.2)*.2,.45,.28,.32,.22),
        [0,Math.sin(t*1.8-u*7)*.035*ease((.5-u)/.4)],limb(u,v,.72,.45,Math.sin(t*1.1)*.07,.9,.2,.2,.2),limb(u,v,.84,.4,Math.sin(t*1.4+1)*.1,.78,.1,.22,.15)); },
    capricorn(u,v,t) { const body = ease((.78-u)/.6);
      return sum([0,Math.sin(t*1.8-u*7)*.04*body],swing(u,v,.3,.55,Math.sin(t*1.8-1)*.18,bump(u,v,.1,.4,.3)),swing(u,v,.75,.45,Math.sin(t*.9)*.12,bump(u,v,.85,.25,.25)),
        [Math.sin(t*3)*.012*bump(u,v,.95,.45,.15),0],swing(u,v,.7,.55,Math.sin(t*2.4)*.2,bump(u,v,.78,.8,.25))); },
    aquarius(u,v,t) { const x=(u-.55)*aspect, y=v-.4, r=Math.hypot(x,y), th=Math.atan2(y,x), amp=ease(r/.5)*.03, w=Math.sin(t*1.8-r*9), m=bump(u,v,.55,.35,.2), p=Math.sin(t*2)*.05;
      return sum([-Math.sin(th)*w*amp/aspect,Math.cos(th)*w*amp],[(u-.55)*p*m,(v-.35)*p*m]); },
    pisces(u,v,t) { return sum(swing(u,v,.5,.5,Math.sin(t*.5)*.05,1),swing(u,v,.28,.3,Math.sin(t*3)*.2,bump(u,v,.1,.4,.3)),
      swing(u,v,.72,.7,-Math.sin(t*3)*.2,bump(u,v,.9,.5,.3)),[0,Math.sin(t*2.4-u*9)*.015*bump(u,v,.3,.28,.3)],
      [0,Math.sin(t*2.4+u*9)*.015*bump(u,v,.7,.7,.3)],[Math.sin(t*3.2)*.008*bump(u,v,.5,.4,.2),0]); },
  };
  return motions[name];
}

const PAD = .14, COLS = 20, ROWS = 12, STRIDE = COLS + 1;

/** Cache deformed artwork at 15 fps while the telescope pans more smoothly. */
export function animatedZodiac(image: HTMLImageElement, name: ZodiacName, stagger: number) {
  const frame = document.createElement("canvas");
  const w = Math.min(640, image.naturalWidth), h = Math.round(w * image.naturalHeight / image.naturalWidth);
  frame.width = Math.ceil(w * (1 + 2 * PAD)); frame.height = Math.ceil(h * (1 + 2 * PAD));
  const ctx = frame.getContext("2d");
  if (!ctx) throw new Error(`Cannot animate the ${name} artwork.`);
  const motion = zodiacMotion(name, image.naturalWidth / image.naturalHeight);
  const nodes = new Float32Array(2 * STRIDE * (ROWS + 1));
  const cw = w / COLS, ch = h / ROWS, sw = image.naturalWidth / COLS, sh = image.naturalHeight / ROWS;
  let lastFrame = -1;
  return (g: CanvasRenderingContext2D, x: number, y: number, width: number, time: number) => {
    const sample = Math.floor(time * 15 + stagger);
    if (sample !== lastFrame) {
      lastFrame = sample;
      for (let j = 0; j <= ROWS; j++) for (let i = 0; i <= COLS; i++) {
        const u = i / COLS, v = j / ROWS, [dx, dy] = motion(u, v, (sample - stagger) / 15), n = 2 * (j * STRIDE + i);
        nodes[n] = (PAD + u + dx) * w; nodes[n + 1] = (PAD + v + dy) * h;
      }
      ctx.resetTransform(); ctx.clearRect(0, 0, frame.width, frame.height);
      for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) {
        const a = 2 * (j * STRIDE + i), b = a + 2, c = a + STRIDE * 2;
        ctx.setTransform((nodes[b] - nodes[a]) / cw, (nodes[b+1] - nodes[a+1]) / cw,
          (nodes[c] - nodes[a]) / ch, (nodes[c+1] - nodes[a+1]) / ch, nodes[a], nodes[a+1]);
        ctx.drawImage(image, i * sw, j * sh, sw, sh, -.5, -.5, cw + 1, ch + 1);
      }
    }
    const scale = width / w;
    g.drawImage(frame, x - (.5 + PAD) * width, y - (.5 + PAD) * h * scale, frame.width * scale, frame.height * scale);
  };
}
