import type { PrototypeItem, WireframeBlock, WireframeScreen } from "@/types/ux-architect";

// Only this fixed set of interactions runs in a plan. Text is always rendered as text.
export type Answers = Record<string, string>;
export const fieldKey = (step: number, index: number) => step + "/" + index;

export function inputKind(block: WireframeBlock) {
  const { type, control, items = [] } = block;
  if (type === "calendar") return "date";
  if (type === "form") {
    if (control === "choice" && items.length) return "choice";
    if (control === "check" || control === "number" || control === "note") return control;
    return "text";
  }
  if (["list", "media", "map", "card-grid"].includes(type)) {
    if (!items.length) return "info";
    return control === "read" ? "read" : "pick";
  }
  if (type === "search" || type === "tabs" || type === "chat" || type === "chart" || type === "metric") return type;
  return "info";
}

export function selectedItem(block: WireframeBlock, answer: string | undefined) {
  const kind = inputKind(block);
  if ((kind === "pick" || kind === "choice") && answer) return block.items?.[Number(answer)];
}

// Keep the numeric source intact for calculations. Only hide redundant display text.
// Match complete quantities, excluding identifiers, versions, dates and numeric ranges.
export function extraAmount(item: PrototypeItem): string {
  if (item.amount == null) return "";
  const amount = String(item.amount);
  const quantities = /(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/g;
  for (const text of [item.detail, item.label]) {
    for (const match of text.matchAll(quantities)) {
      if (Number(match[0].replaceAll(",", "")) !== item.amount) continue;
      const prefix = text.slice(0, match.index);
      const suffix = text.slice(match.index + match[0].length);
      if (/[\p{L}\d.#:/+−-]$/u.test(prefix) || /^[\d:/-]/.test(suffix)) continue;
      if (/\b(?:id|version|order|model|sku|ref|reference|code|invoice|bin)\s*[:#-]?\s*$/i.test(prefix)) continue;
      if (text === item.label && prefix.trim() && !/[$€£¥₹]\s*$|\b(?:USD|EUR|GBP)\s*$/i.test(prefix)
        && !suffix.trim()) continue;
      return "";
    }
  }
  return amount;
}

export function matchesItem(item: PrototypeItem, query: string, status: string) {
  return (!status || item.status === status) && [item.label, item.detail, item.status].join(" ")
    .toLowerCase().includes(query.trim().toLowerCase());
}

export function checkStep(screens: WireframeScreen[], step: number, answers: Answers) {
  const screen = screens[step];
  for (const [index, block] of screens[step - 1]?.blocks.entries() ?? []) {
    if (block.control === "inspect") {
      const selected = selectedItem(block, answers[fieldKey(step - 1, index)]);
      if (selected?.blockedReason) return selected.blockedReason;
    }
  }
  for (const [index, block] of screen.blocks.entries()) {
    const kind = inputKind(block);
    if (!["date", "text", "note", "check", "number", "choice", "pick"].includes(kind)) continue;
    const answer = answers[fieldKey(step, index)]?.trim();
    const item = selectedItem(block, answer);
    if (item?.blockedReason && (block.control !== "inspect" || step === screens.length - 1)) return item.blockedReason;
    if (kind === "pick" || kind === "choice") {
      if (block.required && !item) return kind === "choice" ? "Select an option to continue." : "Select an item to continue.";
    } else if (!answer && block.required) {
      return kind === "check" ? "Confirm your choice to continue." : "Complete “" + block.label + "” to continue.";
    }
  }
  return "";
}

// Changing the task invalidates later decisions. Navigating back alone preserves them.
export function updateAnswer(answers: Answers, screen: WireframeScreen, step: number, index: number, value: string, keepTextFor?: WireframeScreen[]) {
  const key = fieldKey(step, index);
  if (value === answers[key]) return answers;
  const kept = Object.entries(answers).filter(([id]) => {
    const [page, position] = id.split("/").map(Number);
    if (page > step && keepTextFor && ["text", "note"].includes(inputKind(keepTextFor[page].blocks[position]))) return true;
    return page < step || (page === step && !(position > index && screen.blocks[position]?.control === "check"));
  });
  return { ...Object.fromEntries(kept), [key]: value };
}

export function recap(screens: WireframeScreen[], answers: Answers, before: number) {
  return screens.slice(0, before).flatMap((screen, step) =>
    screen.blocks.flatMap((block, index) => {
      const id = fieldKey(step, index);
      const answer = answers[id]?.trim();
      if (!answer) return [];
      const item = selectedItem(block, answer);
      const value = item ? [item.label, item.detail, extraAmount(item)].filter(Boolean).join(" · ") : answer;
      return [{ id, label: block.label, value }];
    }));
}

// New plans declare the final action. Older JSON files can still run without
// rewriting a visitor's saved plan or treating arbitrary text as executable.
export function finalAction(final: WireframeScreen) {
  const label = final.blocks.find(b => b.type === "cta")?.label.trim() ?? "";
  return final.outcome ?? (
    /^(?:return|back|go back) to\b/i.test(label) ? "return-to-list"
    : /^(?:book|reserve)\b|(?:confirm|complete|submit|make) (?:the |my |your )?(?:booking|reservation|appointment)\b/i.test(label) ? "booking" : "standard"
  );
}

export function prototypeFlow(screens: WireframeScreen[]) {
  const outcome = finalAction(screens[screens.length - 1]);
  const fields = screens.flatMap((screen, step) => screen.blocks.map((block, index) =>
    ({ block, step, index, key: fieldKey(step, index) })));
  const picks = fields.filter(f => ["pick", "choice"].includes(inputKind(f.block)));
  const list = picks.filter(f => f.step < screens.length - 1).at(-1);
  const target = outcome === "return-to-list" && screens.length > 1 ? list?.step ?? screens.length - 2 : null;
  const available = picks.filter(f => f.block.items!.some(item => !item.blockedReason));
  const slot = outcome === "booking"
    ? available.filter(f => /\b(?:times?|slots?|sessions?|availability|available hours?)\b/i.test(f.block.label)).at(-1)
      ?? available.filter(f => inputKind(f.block) === "pick").at(-1) ?? available.at(-1)
    : undefined;
  const scope = slot ? fields.filter(f => f.block.type === "calendar" ||
    (picks.includes(f) && fields.indexOf(f) < fields.indexOf(slot))).map(f => f.key) : [];
  return { target, list, slot, scope, booking: outcome === "booking" };
}

type Flow = ReturnType<typeof prototypeFlow>;
export type TakenSlot = { key: string; value: string; context: string; label: string };

function bookingContext(flow: Flow, answers: Answers) {
  return JSON.stringify(flow.scope.map(key => answers[key] ?? ""));
}

export function takeSlot(flow: Flow, answers: Answers): TakenSlot | null {
  const { slot } = flow;
  if (!slot) return null;
  const value = answers[slot.key];
  const item = selectedItem(slot.block, value);
  if (!item || item.blockedReason) return null;
  return { key: slot.key, value, context: bookingContext(flow, answers), label: item.label };
}

export function slotUnavailable(flow: Flow, answers: Answers, taken: TakenSlot | null) {
  return !!taken && flow.slot?.key === taken.key && taken.context === bookingContext(flow, answers);
}

export function withConflict(screens: WireframeScreen[], flow: Flow, answers: Answers, taken: TakenSlot | null) {
  const { slot } = flow;
  if (!slot || !taken || !slotUnavailable(flow, answers, taken)) return screens;
  const message = taken.label + " was just booked. Choose a different option.";
  return screens.map((screen, i) => i !== slot.step ? screen : {
    ...screen,
    blocks: screen.blocks.map((block, j) => {
      if (j === slot.index) return { ...block, items: block.items!.map((item, k) => {
        if (String(k) !== taken.value) return item;
        // Imported mockups sometimes repeat availability in the subtitle.
        const detail = /\b(?:available|open|free to book)\b/i.test(item.detail) ? "" : item.detail;
        return { ...item, detail, status: "Taken", blockedReason: message };
      }) };
      // A static availability chart would still count the lost slot as open.
      if (block.type === "chart" && block.items?.some(item => /^open$/i.test(item.label))
          && block.items.some(item => /^booked$/i.test(item.label))) {
        return { ...block, items: block.items.map(item => {
          const delta = /^open$/i.test(item.label) ? -1 : /^booked$/i.test(item.label) ? 1 : 0;
          return delta ? { ...item, detail: String(Math.max(0, Number(item.detail) + delta)) } : item;
        }) };
      }
      return block;
    }),
  });
}

// Preserve independent text (e.g. a group name) after losing a reservation.
// A choice or confirmation dependent on the old slot must be made again.
export function releaseSlot(screens: WireframeScreen[], answers: Answers, taken: TakenSlot) {
  const [step, index] = taken.key.split("/").map(Number);
  return updateAnswer(answers, screens[step], step, index, "", screens);
}
