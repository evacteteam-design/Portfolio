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
export function updateAnswer(answers: Answers, screen: WireframeScreen, step: number, index: number, value: string) {
  const key = fieldKey(step, index);
  if (value === answers[key]) return answers;
  const kept = Object.entries(answers).filter(([id]) => {
    const [page, position] = id.split("/").map(Number);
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
      const value = item ? [item.label, item.detail].filter(Boolean).join(" · ") : answer;
      return [{ id, label: block.label, value }];
    }));
}
