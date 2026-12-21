import { buildings, distance, seabed, type Point } from "./channels";

// A single subject per landmark. The books, journal and tools in the cottage
// are shortcuts to the same authored content, including both full case studies.
const stops = {
  library: { title: "Library", panel: "bookshelf", detail: "Read both of my case studies" },
  workshop: { title: "Workshop", panel: "workbench", detail: "Explore my design system and components" },
  mill: { title: "Windmill", panel: "journal", detail: "How I went from motion to product design" },
  studio: { title: "Prototype studio", panel: "laptop", detail: "Try the UX Architect tool I built" },
  beacon: { title: "Lighthouse", panel: "map", detail: "Follow my career from Perth to enterprise design" },
} as const;

export const landmarks = buildings.map(({ id, x, z, radius }) => ({
  ...stops[id],
  id,
  x,
  z: z + radius,
  y: seabed(x, z),
}));
export function landmarkAt(at: Point) {
  return landmarks.find((place) => distance(at, place) < 3.7);
}
