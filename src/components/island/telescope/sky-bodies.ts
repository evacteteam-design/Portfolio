import { layerView, toScreen, type Offset, type View } from "@/lib/island/skills/sky";

const planets = [
  { x: 766, y: 1040, r: 95, depth: .72 },
  { x: -504, y: 1500, r: 270, depth: .93 }, { x: -1608, y: -156, r: 46, depth: 1.3 },
  { x: 1500, y: 72, r: 72, depth: .8 },
];
const rocks = [[-620,-300,24],[420,-520,17],[-430,280,21],[610,330,25],[-1050,250,18],[970,-260,20],[-300,780,23],[850,890,15],[-1150,-730,18],[150,-1100,20]];

export function drawSpaceBodies(g: CanvasRenderingContext2D, art: HTMLImageElement, w: number, h: number, v: View, t: number, offset: Offset) {
  planets.forEach((planet, i) => {
    const { x, y } = toScreen(layerView(v, planet.depth, offset), w, h, planet.x, planet.y, planet.depth);
    const r = planet.r * v.zoom * planet.depth;
    if (x + 3*r < 0 || y + 3*r < 0 || x - 3*r > w || y - 3*r > h) return;
    g.drawImage(art, (i+1)*320, 0, 320, 320, x-r, y-r, 2*r, 2*r);
  });
  rocks.forEach(([wx,wy,size], i) => {
    const depth = .82 + i % 4 * .17;
    const phase = i * 1.7;
    const p = toScreen(layerView(v, depth, offset), w, h, wx * 1.2 + Math.sin(t * .035 + phase) * 30, wy * 1.2 + Math.cos(t * .03 + phase) * 24, depth);
    const r = size * v.zoom * depth;
    if (p.x < -r || p.x > w+r || p.y < -r || p.y > h+r) return;
    g.save(); g.globalAlpha = .8; g.translate(p.x,p.y); g.rotate(phase + t * .025);
    g.drawImage(art, 820+i%3*100,320,96,96,-r,-r,r*2,r*2);
    g.restore();
  });
}
