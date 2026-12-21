import { Clay, cream, cedar, teal, ink, honey } from "../world/clay";
import { doorway, gable, porthole, tileRoof, vines } from "../world/architecture";
const { PI, sin, cos } = Math;

export function cabinRoof() {
  const g = new Clay(),
    lights = new Clay(),
    front = new Clay(),
    leaf = new Clay();
  // Overlapping barrel tiles and an attic rose window above the front door.
  g.box(cream, 0, 4.16, 0, 17.8, 0.43, 10.88);
  g.at(0, 0, 0, PI / 2, () => {
    gable(g, 5.4, 4.2, 2.65, 8.92);
    tileRoof(g, 6.02, 9.68, 4.11, 2.71);
  });
  g.box(cream, 0, 5.04, 3.69, 6.5, 2.08, 4.68);
  g.at(0, 0, 3.63, 0, () => {
    gable(g, 3.24, 6.06, 2.78, 2.4);
    tileRoof(g, 3.86, 3.07, 5.92, 3.15);
  });
  porthole(g, lights, 0, 6.04, 6.08, 1.685);
  g.soft("#f8bd75", -5.7, 6, -0.56, 1.21, 4.6, 1.23);
  g.soft(cream, -5.7, 8.21, -0.56, 1.47, 0.46, 1.45);
  for (const dx of [-0.29, 0.29]) g.drum(cedar, -5.7 + dx, 8.68, -0.56, 0.237, 0.213, 0.53);
  // Copper observatory with ribs, dome rivets and an angled brass finder.
  g.at(5.65, 0, -0.18, 0, () =>
    lights.at(5.65, 0, -0.18, 0, () => {
      g.drum(cream, 0, 6.52, 0, 2.62, 2.77, 4.34, 36);
      for (let k = 0; k < 14; k++) {
        const a = (2 * PI * k) / 14;
        g.at(2.69 * sin(a), 7.52, 2.69 * cos(a), a, () => {
          g.soft(cedar, 0, 0, 0, 0.7, 1.55, 0.12);
          g.bead(cedar, 0, 0.71, 0, 0.35, 0.3, 0.071);
        });
        lights.at(2.69 * sin(a), 7.52, 2.69 * cos(a), a, () =>
          lights.soft("#8de1ee", 0, 0.072, 0.079, 0.48, 1.37, 0.067),
        );
      }
      g.drum(teal, 0, 8.61, 0, 2.84, 2.89, 0.38, 40);
      g.ring(honey, 0, 8.74, 0, 2.85, 0.066, PI / 2);
      g.bead("#079991", 0, 8.53, 0, 2.79, 2.82, 2.79);
      for (let k = 0; k < 12; k++) {
        const a = (k * PI) / 6;
        g.at(0, 8.59, 0, a, () => {
          for (let j = 0; j < 10; j++) {
            const b = (j * PI) / 20,
              c = b + PI / 20;
            g.line("#c88338", 0.047, [0, 2.79 * sin(b), 2.8 * cos(b)], [0, 2.79 * sin(c), 2.8 * cos(c)]);
          }
          g.bead(honey, 0, 0.01, 2.875, 0.095);
        });
      }
      g.bead(honey, 0, 11.41, 0, 0.28);
      const scope = (r: number): [number, number, number] => [r * 0.85, 8.85 + r * 0.48, r * 0.28];
      g.line(cedar, 0.55, scope(2.13), scope(3.32), 24);
      g.line("#e99829", 0.52, scope(3.31), scope(5.1), 24);
      for (const n of [2.9, 3.49, 4.82, 5.11]) g.line(honey, 0.63, scope(n), scope(n + 0.143), 24);
      g.line(ink, 0.51, scope(5.235), scope(5.27), 24);
      g.line("#114675", 0.39, scope(5.26), scope(5.3), 24);
    }),
  );
  doorway(front, 5.62, true);
  for (let i = 0; i < 8; i++)
    leaf.soft(i % 2 ? "#af5427" : "#c06331", 0.118 + 0.222 * i, 1.27, 0.108, 0.22, 2.51, 0.147);
  leaf.box(cedar, 0.9, 0.33, 0.21, 1.81, 0.164, 0.12);
  leaf.box(cedar, 0.9, 2.29, 0.21, 1.81, 0.154, 0.12);
  leaf.ring(honey, 1.46, 1.22, 0.275, 0.131, 0.03);
  leaf.bead(honey, 1.46, 1.34, 0.245, 0.089);
  for (const s of [-1, 1]) {
    const x = s < 0 ? -5.42 : 5;
    const width = s < 0 ? 5.18 : 5.91;
    for (let j = 0; j < 6; j++)
      front.soft(cedar, x + (j / 5 - 0.5) * width, 2.13, 5.62, j === 0 || j === 5 ? 0.164 : 0.089, 2.89, 0.154);
    for (const y of [0.69, 2.58, 3.56]) front.soft(cedar, x, y, 5.61, width + 0.27, 0.142, 0.184);
    front.soft(cedar, x, 0.66, 5.64, width + 0.35, 0.21, 0.46);
    front.drum(cedar, 1.64 * s, 0.39, 5.98, 0.4, 0.29, 0.73);
    front.ring("#ec8447", 1.64 * s, 0.73, 5.98, 0.4, 0.072, PI / 2);
    vines(front, s * 1.49, 0.77, 6.02, s * 0.32, 0.21, 8);
    for (let k = 0; k < 6; k++) front.soft("#ffdda0", s * 8.69, k * 0.68 + 0.33, 5.47, 0.78, 0.66, 0.53);
    vines(g, s * 7.6, 4.13, 6.15, s * 1.08, 2.56, 25);
    vines(g, s * 5.8, 4.13, 6.16, -s * 3.59, 0.89, 34);
    vines(g, s * 3.41, 5.79, 6.4, -s * 1.12, 1.75, 18);
  }
  return { roof: g.geometry(), attic: lights.geometry(), facade: front.geometry(), doorFinish: leaf.geometry() };
}
