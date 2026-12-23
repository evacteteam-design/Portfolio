import type { SystemDesign } from "@/types/system-design";

type Point = { x: number; y: number };
const at = (x: number, y: number): Point => ({ x, y });
const middle = (a: Point, b: Point) => at((a.x+b.x)/2, (a.y+b.y)/2);
function path(points: Point[]) {
  const [first, ...rest] = points;
  const move = (p: Point, q: Point) => {
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    const ratio = d > 0 ? Math.min(.45, 12 / d) : 0;
    return [p.x + (q.x - p.x) * ratio, p.y + (q.y - p.y) * ratio].join(" ");
  };
  return "M " + first.x + " " + first.y + rest.map((p,i) => {
    const next = rest[i+1];
    return next ? " L " + move(p, points[i]) + " Q " + p.x + " " + p.y + " " + move(p, next) : " L " + p.x + " " + p.y;
  }).join("");
}

// Follow the first-use order. Long transfers travel through gutters outside the nodes.
export function systemLayout(system: SystemDesign, narrow: boolean, transfer?: number) {
  // A phone can't fit the endpoints of a long transfer and its explanation.
  // Show that pair in travel order during playback. The overview keeps every node.
  const focused = narrow && transfer !== undefined ? system.links[transfer] : undefined;
  const components = focused
    ? [focused.from, focused.to].map(id => system.nodes.find(n => n.id === id)!)
    : system.nodes;
  const count = components.length;
  const columns = narrow ? 1 : count < 5 && count !== 3 ? 2 : 3;
  const rows = Math.ceil(count/columns);
  const w = narrow ? 254 : 218, h = narrow ? 90 : 116;
  const dx = w + 78, dy = h + (narrow ? 56 : 92);
  const mx = narrow ? 36 : 52, my = narrow ? 18 : 55;
  const nodes = components.map((node,i) => {
    const row = Math.floor(i/columns);
    const col = row % 2 ? columns - 1 - i % columns : i % columns;
    return { ...node, x: mx + col*dx, y: my + row*dy, w, h };
  });
  const refs = new Map(nodes.map(node => [node.id, node]));
  const lanes = new Map<string, number>();
  function lane(id: string) {
    const n = lanes.get(id) ?? 0;
    lanes.set(id, n+1);
    return [0, -1, 1, -2, 2][n % 5];
  }
  const markers: Point[] = [];
  const links = (focused ? [focused] : system.links).map(link => {
    const a = refs.get(link.from)!, b = refs.get(link.to)!;
    const midA = at(a.x + w/2, a.y + h/2), midB = at(b.x + w/2,b.y + h/2);
    const key = [a.id,b.id].sort().join(":");
    const offset = lane(key);
    const xDir = Math.sign(b.x - a.x), yDir = Math.sign(b.y - a.y);
    if ((a.y === b.y && Math.abs(b.x-a.x) === dx || a.x === b.x && Math.abs(b.y-a.y) === dy) && !offset) {
      const start = at(midA.x + xDir * (w/2+1), midA.y + yDir * (h/2+1));
      const end = at(midB.x - xDir * (w/2+5), midB.y - yDir * (h/2+5));
      return { path: path([start,end]), tag: middle(midA,midB) };
    }
    if (a.x === b.x) {
      const side = narrow ? (yDir < 0 ? -1 : 1) : (offset < 0 || (!offset && a.x === mx)) ? -1 : 1;
      const x = midA.x + side*w/2;
      const via = x + side * ((narrow ? 18 : 27) + lane("v"+x)*(narrow ? 2 : 6));
      const y = midA.y + lane("out"+a.id)*16;
      const targetY = midB.y + lane("in"+b.id)*16;
      const sign = Math.sign(targetY-y);
      let tag = at(via, y+sign*32);
      if (narrow) {
        // Stagger labels in the gutter for fans of inputs and responses.
        const clear = (p:Point) => markers.every(m=>Math.hypot(p.x-m.x,p.y-m.y)>30);
        for (let pos=y+32*sign; (targetY-pos)*sign>18; pos+=32*sign) {
          tag=at(via,pos);
          if (clear(tag)) break;
        }
        markers.push(tag);
      }
      return { path: path([at(x,y),at(via,y),at(via,targetY),at(x+side*5,targetY)]), tag };
    }
    const side = yDir || (a.y === my ? -1 : 1);
    const y = midA.y + side*h/2;
    const via = y + side*(31 + lane("h"+y)*8);
    // Keep the centre port free for vertical neighbours. A response should
    // never hide the outbound arrow by entering at the same point.
    const port = (id:string) => [36, -36, 66, -66, 84][(lane("port"+id)+5)%5];
    const x = midA.x + port(a.id);
    const ex = midB.x + port(b.id);
    if (Math.abs(b.y-a.y) <= dy) {
      const ty = midB.y + (yDir ? -side : side)*(h/2+5);
      return { path: path([at(x,y),at(x,via),at(ex,via),at(ex,ty)]), tag: at(x+xDir*48,via) };
    }
    const bendX = b.x + (xDir > 0 ? -25 : w+25);
    return { path: path([at(x,y),at(x,via),at(bendX,via),at(bendX,midB.y),at(midB.x-xDir*(w/2+5),midB.y)]), tag:at(x+xDir*48,via) };
  });
  return { nodes, links, width: mx*2 + (columns-1)*dx+w, height: my*2 + (rows-1)*dy+h };
}

// No model-provided syntax or identifiers enter the diagram grammar.
export function mermaid(system: SystemDesign) {
  const safe = (s: string) => Array.from(s, c => /[\p{L}\p{N} _-]/u.test(c) ? c : "#" + c.codePointAt(0) + ";").join("");
  const id = (key: string) => "n" + system.nodes.findIndex(n => n.id === key);
  return ["flowchart TD", ...system.nodes.map(n => '  ' + id(n.id) + '["' + safe(n.label) + '"]'),
    ...system.links.map((l,i) => '  ' + id(l.from) + ' -->|"' + (i+1) + '. ' + safe(l.action) + '"| ' + id(l.to))].join("\n");
}
