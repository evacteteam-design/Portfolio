import type { Place } from "./trails";
export type HouseSettings = { mode: "day" | "sunset"; lights: "auto" | "on" | "off" };
type Intent = Place | HouseSettings["mode"] | "light" | "dark" | "audio" | "mute" | "portfolio";
// A small example-based intent classifier. All inference stays on the visitor's
// device, and ambiguous requests fall back to the manual controls.
const samples: Record<Intent, string[]> = {
  day: ["day", "daylight", "sunrise", "morning", "bright day", "reset the house"],
  sunset: ["sunset", "golden hour", "dusk", "evening", "watch the sun go down"],
  light: ["turn lights on", "switch on lights", "lights on", "brighter", "brighten the room"],
  dark: ["turn lights off", "dim lights", "switch off the lights", "lights off", "darken room"],
  mute: ["turn music off", "switch off music", "mute", "quiet", "stop music", "music off", "silence"],
  audio: ["music", "play music", "unmute", "turn music on", "switch on music", "sound on"],
  cottage: ["cottage","studio", "go home", "take me to the house", "front door"],
  desk: ["desk","design desk", "United", "CCS", "trade center", "pilot project"],
  garden: ["garden", "flowers", "flower garden", "outside", "backyard"],
  books: ["books", "bookshelf","reading corner", "invoice", "Axiom"],
  pier: ["pier", "boat", "dock", "beach"],
  lighthouse: ["lighthouse", "beacon", "coast", "why drift"],
  scope: ["skills", "telescope", "stars", "stargaze", "constellations"],
  portfolio: [
    "my work",
    "portfolio",
    "case studies",
    "meet Akhil",
    "about Akhil",
    "your work",
    "show me your projects",
  ],
};
function words(text: string) {
  const parts = text.toLowerCase().match(/[a-z]+/g) ?? [];
  return new Set(
    parts.filter(
      (w) =>
        ![
          "the",
          "me",
          "a",
          "at",
          "please",
          "to",
          "in",
          "you",
          "my",
          "and",
          "could",
          "can",
          "i",
          "want",
          "take",
          "show",
          "go",
          "for",
          "of",
          "is",
          "make",
          "it",
        ].includes(w),
    ),
  );
}
const examples = Object.entries(samples).flatMap(([intent, phrases]) =>
  phrases.map((phrase) => ({ intent: intent as Intent, tokens: words(phrase) })),
);
export function interpret(text: string): Intent | null {
  const request = words(text);
  if (!request.size || request.has("not") || request.has("don") || request.has("never")) return null;
  const rank = new Map<Intent, number>();
  for (const { intent, tokens } of examples) {
    let common = 0;
    for (const term of tokens) if (request.has(term)) common++;
    if (!common) continue;
    const confidence = common / Math.sqrt(tokens.size * request.size);
    rank.set(intent, Math.max(confidence, rank.get(intent) ?? 0));
  }
  const [best, other] = [...rank].sort((a, b) => b[1] - a[1]);
  if (!best || best[1] < 0.53 || (other && best[1] - other[1] < 0.04)) return null;
  return best[0];
}
