import type { Tone } from "@akhil-vanga/design-system";

export interface LoadingCrewMember {
  id: "persona" | "journey" | "wireframe";
  name: string;
  /** The artboard this crew member sketches while the brief is generated. */
  board: string;
  tone: Extract<Tone, "brand" | "success" | "warning">;
  quips: readonly string[];
}

// One artboard is "active" per slot; the crew takes turns in this order.
export const LOADING_CREW: readonly LoadingCrewMember[] = [
  {
    id: "persona",
    name: "People",
    board: "People",
    tone: "brand",
    quips: [
      "Who has to deal with this problem most often?",
      "Who finds a workaround when the process breaks?",
      "Whose experience might be missing from the plan?",
      "Who could show you a recent example?",
    ],
  },
  {
    id: "journey",
    name: "Process",
    board: "Journey",
    tone: "success",
    quips: [
      "Where do people get stuck today?",
      "Where does the work pass to someone else?",
      "Which step could you remove?",
      "When does someone have to ask for help?",
    ],
  },
  {
    id: "wireframe",
    name: "Scope",
    board: "First release",
    tone: "warning",
    quips: [
      "What can you try with the tools you already have?",
      "What would you leave out of the first release?",
      "What result would make you change course?",
      "How could someone recover from a mistake?",
      "What needs to be true before the team can start?",
    ],
  },
];

// Long enough to read one question, short enough that the scene keeps moving.
export const LOADING_SLOT_MS = 3600;
export const LONG_WAIT_MS = 30_000;

/** Who is working on which question at a given tick. `run` varies the questions between generations. */
export function getLoadingMoment(tick: number, run = 0) {
  const crewIndex = tick % LOADING_CREW.length;
  const crew = LOADING_CREW[crewIndex];
  const round = Math.floor(tick / LOADING_CREW.length);
  return { crewIndex, crew, quip: crew.quips[(round + run) % crew.quips.length] };
}

/**
 * How many times the crew has picked up a board by this tick (0 = not started).
 * The scene re-keys a board with this count so its build animation replays on every turn.
 */
export function getBoardPlays(tick: number, boardIndex: number) {
  if (tick < boardIndex) return 0;
  return Math.floor((tick - boardIndex) / LOADING_CREW.length) + 1;
}

export function isLongWait(tick: number) {
  return tick * LOADING_SLOT_MS >= LONG_WAIT_MS;
}
