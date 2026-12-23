import type { SystemDesign } from "@/types/system-design";
import { isScreenTrace, tracePoints, type ScreenTrace, type WireframeScreen } from "@/types/ux-architect";

type Moment = keyof ScreenTrace;
const words = (s: string) => new Set(s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu)
  ?.filter(w => !/^(?:the|and|for|with|this|from|your|into|then|that|can|next|continue)$/.test(w)));

// Saved plans predate per-screen references. Prefer direct evidence in the action
// and recovery text. With no evidence let the user inspect the component map.
export function relatedTransfer(system: SystemDesign, screen: WireframeScreen, moment: Moment) {
  if (isScreenTrace(screen.trace, system.links.length)) return screen.trace[moment] - 1;
  if (system.links.length === 1) return 0;
  const cta = words(screen.blocks.find(b => b.type === "cta")?.label ?? "");
  const terms = words(screen.screenName + " " + screen.purpose);
  const interfaces = new Set(system.nodes.filter(n => n.kind === "interface").map(n => n.id));
  const candidates = system.links.map((link, index) => {
    const action = words(link.action);
    const text = words(link.detail);
    let score = 0;
    for (const word of cta) score += action.has(word) ? 6 : text.has(word) ? 2 : 0;
    for (const word of terms) score += action.has(word) ? 2 : text.has(word) ? 1 : 0;
    if (moment === "action" && interfaces.has(link.from)) score += 1;
    if (moment === "result" && interfaces.has(link.to)) score += 8;
    if (moment === "timeout" && /timed? ?out|missing response|uncertain|no reply|lost response|before retry/i.test(link.recovery)) score += 12;
    if (moment === "failure" && /reject|conflict|invalid|no longer|already|unavailable/i.test(link.recovery)) score += 9;
    return { index, score };
  }).sort((a,b) => b.score - a.score || (moment === "result" ? b.index - a.index : a.index - b.index));
  return candidates[0].score > 1 ? candidates[0].index : undefined;
}

// The diagram editor can remove a transfer, shifting every later step number.
export function remapScreens(screens: WireframeScreen[], before: SystemDesign, after: SystemDesign) {
  return screens.map(screen => {
    if (!screen.trace) return screen;
    const trace = { ...screen.trace };
    for (const point of tracePoints) {
      const old = before.links[trace[point] - 1];
      const index = after.links.findIndex(l => l.from === old?.from && l.to === old.to && l.action === old.action);
      if (index < 0) return { ...screen, trace: undefined };
      trace[point] = index + 1;
    }
    return { ...screen, trace };
  });
}
