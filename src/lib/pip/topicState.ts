import { LEGACY_IDS, TOPICS } from "./knowledge";

const STORAGE_KEY = "pip-seen3";

export interface TopicSnapshot {
  seen: ReadonlySet<string>;
  count: number;
  total: number;
  near: string | null;
  met: ReadonlySet<string>;
  metCount: number;
  creatureTotal: number;
}

const CREATURE_KEY = "pip-creatures";
export const CREATURE_TOTAL = 12;

let seen = new Set<string>();
let met = new Set<string>();
let near: string | null = null;
let snapshot: TopicSnapshot = { seen, count: 0, total: TOPICS.length, near, met, metCount: 0, creatureTotal: CREATURE_TOTAL };
const listeners = new Set<() => void>();

function publish() {
  snapshot = { seen, count: seen.size, total: TOPICS.length, near, met, metCount: met.size, creatureTotal: CREATURE_TOTAL };
  listeners.forEach((listener) => listener());
}

export function loadSeen() {
  const known = new Set(TOPICS.map((topic) => topic.id));
  const next = new Set<string>();
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]") as unknown;
    if (Array.isArray(stored)) {
      for (const raw of stored) {
        const id = LEGACY_IDS[String(raw)] ?? String(raw);
        if (known.has(id)) next.add(id);
      }
    }
    const creatures = JSON.parse(localStorage.getItem(CREATURE_KEY) ?? "[]") as unknown;
    met = new Set(Array.isArray(creatures) ? creatures.map(String).slice(0, CREATURE_TOTAL) : []);
  } catch {
    // Unreadable storage just means nothing is marked as visited yet.
  }
  seen = next;
  publish();
}

/** Marks a creature as met. Returns true the first time. */
export function meetCreature(id: string) {
  if (met.has(id)) return false;
  met = new Set(met).add(id);
  try {
    localStorage.setItem(CREATURE_KEY, JSON.stringify([...met]));
  } catch {
    // Progress simply won't persist without storage.
  }
  publish();
  return true;
}

/** Marks a topic as visited. Returns true the first time, so callers can celebrate. */
export function discover(id: string) {
  if (seen.has(id)) return false;
  seen = new Set(seen).add(id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...seen]));
  } catch {
    // Progress simply won't persist without storage.
  }
  publish();
  return true;
}

export function setNear(id: string | null) {
  if (near === id) return;
  near = id;
  publish();
}

export const getTopicSnapshot = () => snapshot;

export function subscribeTopics(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Frame-rate state that doesn't need React: highlighted buildings, session and the autopilot route. */
export const session = {
  started: false,
  chatOpen: false,
  /** Highlighted topic ids mapped to the time (ms) the glow ends. */
  highlights: new Map<string, number>(),
  /** Topic ids Pip should fly to, in order. Empty when the pilot is flying manually. */
  route: [] as string[],
  /** Fires when Pip or a visitor selects a topic. */
  onAsk: null as ((topicId: string) => void) | null,
  /** Fires the first time Pip reaches a topic. */
  onDiscover: null as ((topicId: string) => void) | null,
  /** Fires the first time Pip meets a constellation creature. */
  onMeet: null as ((name: string) => void) | null,
};

export function highlight(id: string, ms = 9000) {
  session.highlights.set(id, performance.now() + ms);
}
