import type { PrototypeItem, ScreenLayout, WireframeScreen } from "@/types/ux-architect";

export type WorkspaceLayout = Exclude<ScreenLayout, "flow">;
export type Workspace = {
  layout: WorkspaceLayout;
  title: string;
  source: string;
  action: string;
  items: PrototypeItem[];
  references: PrototypeItem[];
  currency: string;
};

export function workspaceFor(screens: WireframeScreen[]): Workspace | null {
  const first = screens[0];
  if (!first) return null;
  const lists = first.blocks.filter(b => ["list", "card-grid", "media", "chart"].includes(b.type) && b.items?.length);
  const primary = lists[0];
  if (!primary || !primary.items) return null;
  const title = first.blocks.find(b => b.type === "header")?.label || first.screenName;
  const layout = first.layout;
  const items = (layout === "analytics" || layout === "trend") ? primary.items.map(item =>
    item.amount == null && /^\d+(?:\.\d+)?$/.test(item.detail.trim()) && Number(item.detail) <= 1e9
      ? { ...item, amount: Number(item.detail), detail: "" } : item
  ) : primary.items;
  const action = first.blocks.find(b => b.type === "cta")?.label || "";
  const references = lists[1]?.items ?? [];
  const unit = (primary.label + " " + title).match(/\b(USD|EUR|GBP|INR|CAD|AUD|JPY|NZD|SGD|CHF|AED)\b/i);
  const currency = unit?.[0].toUpperCase() ?? "USD";
  // Keep ordered flows and their validation intact. A specialized surface must be
  // able to represent every required control before replacing a generic screen.
  if (!layout || layout === "flow" || screens.length !== 1 ||
    first.blocks.some(b => !["header", "cta", "tabs", "search", "list", "card-grid", "media", "chart"].includes(b.type)) ||
    (first.outcome && first.outcome !== "standard") || lists.length !== (layout === "compare" ? 2 : 1)) return null;
  if (layout === "tracker" && items.some(i => i.blockedReason || i.amount == null || i.amount > 100)) return null;
  if ((layout === "analytics" || layout === "trend" || layout === "store") && items.some(i => i.amount == null)) return null;
  if (layout === "compare" && [...lists].some(l => new Set(l.items?.map(i => key(i.label))).size !== l.items?.length)) return null;
  return { title, source: primary.label, items, references, action, layout, currency };
}

const key = (s: string) => s.trim().toLowerCase();

export function compareLines({ items, references }: Workspace) {
  return items.map(item => {
    const reference = references.find(r => key(r.label) === key(item.label));
    const difference = item.amount == null || reference?.amount == null ? null
      : Math.round((item.amount - reference.amount) * 100) / 100;
    return { item, reference, difference };
  });
}

export function basketLines(items: PrototypeItem[], quantities: Record<number, number>) {
  const lines = items.flatMap((item, id) => {
    const count = quantities[id] || 0;
    if (!count || item.blockedReason || item.amount == null) return [];
    return [{ id, item, count, cents: Math.round(item.amount * 100) * count }];
  });
  return { lines, total: lines.reduce((sum, line) => sum + line.cents, 0) / 100 };
}

export type WorkItem = {
  id: number; title: string; detail: string; priority: string; progress: number; day: number; previousProgress?: number;
};

export function initialWork(items: PrototypeItem[]): WorkItem[] {
  return items.map((item, i) => ({
    id: i, title: item.label, detail: item.detail, progress: Math.round(item.amount ?? 0),
    priority: /high|urgent/i.test(item.status) ? "High" : /low/i.test(item.status) ? "Low" : "Normal",
    day: item.dayOffset ?? 0,
  }));
}

export function totals(tasks: WorkItem[]) {
  const done = tasks.filter(t => t.progress === 100).length;
  const underway = tasks.filter(t => t.progress > 0 && t.progress < 100).length;
  return { done, underway, open: tasks.length - done - underway,
    percent: tasks.length ? Math.round(100 * done / tasks.length) : 0 };
}

// Older task plans placed the same item in a picker and then an empty edit form.
// Upgrade that narrow shape only, preserving user-defined approval and booking flows.
export function upgradeTaskPlan(screens: WireframeScreen[]): WireframeScreen[] {
  if (screens.length !== 2 || screens.some(s => s.layout && s.layout !== "flow")) return screens;
  const [list, editor] = screens;
  const fields = editor.blocks.filter(b => b.type === "form");
  const rows = list.blocks.find(b => b.type === "list");
  if (!rows?.items?.length || !/task/i.test(list.screenName + " " + rows.label)
    || list.blocks.some(b => !["header", "tabs", "search", "list", "cta"].includes(b.type))
    || list.blocks.filter(b => b.type === "list").length !== 1
    || editor.blocks.some(b => !["header", "form", "cta"].includes(b.type))
    || !editor.blocks.some(b => b.type === "cta" && /save|update/i.test(b.label))
    || !fields.some(f => /status|progress/i.test(f.label))
    || fields.some(f => !/^(?:task )?(?:name|priority|status|progress|title)$/i.test(f.label))
    || screens.some(s => (s.outcome && s.outcome !== "standard") || s.blocks.some(b =>
      b.control === "check" || b.items?.some(i => i.blockedReason) || b.type === "calendar"))) return screens;
  const items = rows.items.filter(i => !/^(new|add|create)( a)? task$/i.test(i.label)).map(i => ({
    ...i, status: /high|low|urgent|normal/i.test(i.status) ? i.status : i.detail,
    detail: /priority/i.test(i.detail) ? "" : i.detail,
    amount: i.amount ?? (/^(done|completed?|finished)$/i.test(i.status.trim()) ? 100 : /^(in progress|started)$/i.test(i.status.trim()) ? 50 : 0),
  }));
  if (!items.length) return screens;
  return [{
    screenName: list.screenName, layout: "tracker",
    ...((editor.trace ?? list.trace) && { trace: editor.trace ?? list.trace }),
    purpose: "Update a task and check how the daily totals change. Partial progress is illustrative.",
    recovery: "Reopen a task to change its details or correct its progress.",
    blocks: [
      { type: "header", label: list.screenName, annotation: "See work and progress in one view." },
      { ...rows, items, annotation: "Open an existing task to adjust its progress, priority or day." },
      { type: "cta", label: "Add task", annotation: "Create a task without losing the list." },
    ],
  }];
}
