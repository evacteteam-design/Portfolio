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
  const dx = w + 90;
  const routes = focused ? [focused] : system.links;
  const grid = new Map(components.map((node, i) => {
    const row = Math.floor(i / columns);
    return [node.id, { row, col: row % 2 ? columns - 1 - i % columns : i % columns }];
  }));
  const uses = new Map<string, number>();
  const take = (key: string) => {
    const count = uses.get(key) ?? 0;
    uses.set(key, count + 1);
    return count;
  };
  // Allocate lanes before positioning cards. Each numbered stop has its own
  // 36px slot, including reverse transfers and repeated calls between two nodes.
  const gaps = Array<number>(rows + 1).fill(0);
  const plans = routes.map(link => {
    const a = grid.get(link.from)!, b = grid.get(link.to)!;
    const x = b.col - a.col, y = b.row - a.row;
    const pair = take([link.from, link.to].sort().join(":"));
    if (!y && Math.abs(x) === 1 && pair < 3)
      return { kind: "straight" as const, offset: [0,-36,36][pair] };
    if (!x && Math.abs(y) === 1 && !pair)
      return { kind: "straight" as const, offset: 0 };
    if (narrow) {
      const gap = Math.min(a.row, b.row) + 1;
      const n = take("side:" + gap);
      const lane = Math.floor(n/2);
      gaps[gap] = Math.max(gaps[gap], lane + 1);
      return { kind: "side" as const, gap, lane, side: n % 2 ? 1 : -1 };
    }
    const gap = a.row + Number(y > 0 || (!y && a.row > 0));
    const long = Math.abs(y) > 1;
    const exit = long ? b.row + Number(y < 0) : gap;
    const lane = gaps[gap]++;
    const endLane = long ? gaps[exit]++ : lane;
    return { kind: "track" as const, gap, lane, exit, endLane, long };
  });
  const mx = narrow ? 48 : 56;
  const width = mx*2 + (columns-1)*dx+w;
  const tracks: number[] = [];
  const tops: number[] = [];
  let height = 0;
  gaps.forEach((size, gap) => {
    const outside = gap === 0 || gap === rows;
    const space = Math.max(outside ? 20 : narrow ? 56 : 80, size*36 + (outside ? 20 : 32));
    tracks.push(height + (space - Math.max(0,size-1)*36)/2);
    height += space;
    if (gap < rows) { tops.push(height); height += h; }
  });
  const nodes = components.map(node => {
    const { row, col } = grid.get(node.id)!;
    return { ...node, x: mx + col*dx, y: tops[row], w, h };
  });
  const refs = new Map(nodes.map(node => [node.id, node]));
  const links = routes.map((link,i) => {
    const a = refs.get(link.from)!, b = refs.get(link.to)!;
    const midA = at(a.x + w/2, a.y + h/2), midB = at(b.x + w/2,b.y + h/2);
    const plan = plans[i];
    const xDir = Math.sign(b.x - a.x), yDir = Math.sign(b.y - a.y);
    if (plan.kind === "straight") {
      const start = at(midA.x + xDir * (w/2+1), midA.y + plan.offset + yDir * (h/2+1));
      const end = at(midB.x - xDir * (w/2+5), midB.y + plan.offset - yDir * (h/2+5));
      return { path: path([start,end]), tag: middle(start,end) };
    }
    if (plan.kind === "side") {
      const edge = midA.x + plan.side*w/2;
      const via = edge + plan.side*(20 + (take("edge"+plan.side)%5)*3);
      const port = (id:string) => 11 * (take("y"+plan.side+id)%7 - 3);
      const y = midA.y + port(a.id), ey = midB.y + port(b.id);
      return { path: path([at(edge,y),at(via,y),at(via,ey),at(edge+plan.side*5,ey)]),
        tag: at(via,tracks[plan.gap]+plan.lane*36) };
    }
    const side = yDir || (a.y === tops[0] ? -1 : 1);
    const y = midA.y + side*h/2, ey = midB.y + (yDir ? -side : side)*(h/2+5);
    const start = tracks[plan.gap] + 36*plan.lane;
    const end = tracks[plan.exit] + 36*plan.endLane;
    // Leave the centre port open for a direct vertical neighbour.
    const port = (key:string) => 34 + take("port:"+key)*5;
    const dir = xDir || (a.x === mx ? 1 : -1);
    const x = midA.x + dir*port(a.id+":"+dir);
    const ex = midB.x - dir*port(b.id+":"+(-dir));
    if (plan.long) {
      const edge = dir > 0 ? width - 26 : 26;
      const via = edge - dir*2*take("outer"+dir);
      return { path: path([at(x,y),at(x,start),at(via,start),at(via,end),at(ex,end),at(ex,ey)]),
        tag: at((x+via)/2,start) };
    }
    // A U-turn between vertical neighbours needs the tag off the central arrow.
    const tagX = xDir ? x + dir*48 : midA.x + dir*32;
    return { path: path([at(x,y),at(x,start),at(ex,start),at(ex,ey)]), tag: at(tagX,start) };
  });
  return { nodes, links, width, height };
}
// No model-provided syntax or identifiers enter the diagram grammar.
export function mermaid(system: SystemDesign) {
  const safe = (s: string) => Array.from(s, c => /[\p{L}\p{N} _-]/u.test(c) ? c : "#" + c.codePointAt(0) + ";").join("");
  const id = (key: string) => "n" + system.nodes.findIndex(n => n.id === key);
  return ["flowchart TD", ...system.nodes.map(n => '  ' + id(n.id) + '["' + safe(n.label) + '"]'),
    ...system.links.map((l,i) => '  ' + id(l.from) + ' -->|"' + (i+1) + '. ' + safe(l.action) + '"| ' + id(l.to))].join("\n");
}
