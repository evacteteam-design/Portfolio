import { HOTSPOTS, hotspotsFor, type HotspotId } from "../house/house-layout";
import { HOTSPOT_LABELS } from "./world-places";

export interface GuideState {
  indoors: boolean;
  nearDoor: boolean;
  doorOpen: boolean;
  discovered: readonly HotspotId[];
  /** The traveller's floor position, used to suggest the closest thing not found yet. */
  position: { x: number; z: number };
}

/** The line shown in the "Next" chip: one clear, friendly next step. */
export function objectiveFor(state: GuideState): string {
  const left = HOTSPOTS.filter((hotspot) => !state.discovered.includes(hotspot.id));
  if (left.length === 0) return "You found everything on the island. Use the map to revisit a favorite.";
  const inside = hotspotsFor(true).filter((hotspot) => !state.discovered.includes(hotspot.id));
  if (inside.length === 0) {
    if (!state.discovered.includes("bottle")) return "Look for a bottle on the beach beside the dock.";
    if (!state.discovered.includes("firepit")) return "Step out onto the deck and tend the firepit between the chairs.";
    return "Find the stargazing rock at the far end of the pier.";
  }
  if (!state.indoors) {
    if (state.nearDoor) return state.doorOpen ? "Step inside the cottage." : "Open the front door.";
    return state.discovered.includes("bottle") ? "Follow the stepping stones to the cottage." : "Find my bottle beside the dock, or follow the stepping stones to the cottage.";
  }
  let closest = inside[0];
  let best = Infinity;
  for (const hotspot of inside) {
    const distance = Math.hypot(state.position.x - hotspot.position[0], state.position.z - hotspot.position[2]);
    if (distance < best) { best = distance; closest = hotspot; }
  }
  const name = HOTSPOT_LABELS[closest.id].name.toLowerCase();
  return state.discovered.length === 0 ? `Look around. Try the ${name}.` : `${inside.length} left in the cottage. Try the ${name}.`;
}
