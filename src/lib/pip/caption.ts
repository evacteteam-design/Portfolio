/**
 * Reveals an answer word by word above Pip, in step with speech, and tells the world when each mentioned
 * building should light up. Driven by `tickCaption` from an animation frame loop.
 */
export interface CaptionItem {
  id: string;
  f: number;
}

interface CaptionState {
  phase: "idle" | "wait" | "run" | "hold";
  words: string[];
  items: CaptionItem[];
  born: number;
  start: number;
  holdAt: number;
  shown: number;
  voice: boolean;
  speaking: boolean;
  text: string;
}

const state: CaptionState = {
  phase: "idle",
  words: [],
  items: [],
  born: 0,
  start: 0,
  holdAt: 0,
  shown: 0,
  voice: false,
  speaking: false,
  text: "",
};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

export const subscribeCaption = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const getCaptionText = () => state.text;
export const isCaptionActive = () => state.phase !== "idle";

export function startCaption(text: string, items: CaptionItem[], voice: boolean) {
  state.words = text.split(/\s+/).filter(Boolean);
  state.items = items.slice();
  state.phase = "wait";
  state.born = performance.now();
  state.shown = 0;
  state.voice = voice;
  state.speaking = false;
  state.text = "";
  emit();
}

export function setCaptionSpeaking(speaking: boolean) {
  state.speaking = speaking;
}

export function hideCaption() {
  if (state.phase === "idle") return;
  state.phase = "idle";
  state.text = "";
  state.items = [];
  emit();
}

/** Advances the reveal. `onLight` fires for each building as its name is reached. Returns whether the caption is still showing. */
export function tickCaption(now: number, onLight: (id: string) => void) {
  if (state.phase === "idle") return false;
  if (state.phase === "wait" && (state.speaking || now - state.born > (state.voice ? 2800 : 0))) {
    state.phase = "run";
    state.start = now;
  }
  if (state.phase === "run" || state.phase === "hold") {
    const rate = state.voice ? 2.7 : 7;
    const count = state.phase === "hold" ? state.words.length : Math.min(state.words.length, Math.floor(((now - state.start) / 1000) * rate) + 1);
    if (count !== state.shown) {
      state.shown = count;
      state.text = state.words.slice(0, count).join(" ");
      emit();
    }
    const progress = count / Math.max(1, state.words.length);
    while (state.items.length && progress >= state.items[0].f) onLight(state.items.shift()!.id);
    if (state.phase === "run" && count >= state.words.length) {
      state.phase = "hold";
      state.holdAt = now;
    }
    if (state.phase === "hold" && now - state.holdAt > 4500 && !state.speaking) hideCaption();
  }
  return isCaptionActive();
}

/** True while the reveal is still running, so Pip's mouth keeps moving. */
export const isCaptionTalking = () => state.phase === "run" || state.speaking;
