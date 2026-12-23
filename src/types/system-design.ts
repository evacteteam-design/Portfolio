export const componentKinds = ["input", "interface", "service", "queue", "storage", "external", "person"] as const;
export const resourceStates = ["Reuse", "Add", "Confirm"] as const;
export const maxComponents = 9;
export const maxLinks = 12;
export const componentLimits = { label: 42, purpose: 190, implementation: 210, tradeoff: 180 };
export const linkLimits = { action: 64, detail: 210, recovery: 210 };

export interface SystemComponent {
  id: string;
  label: string;
  kind: typeof componentKinds[number];
  status: typeof resourceStates[number];
  purpose: string;
  implementation: string;
  tradeoff: string;
}

export interface SystemLink {
  from: string;
  to: string;
  action: string;
  detail: string;
  recovery: string;
}

export interface SystemDesign {
  title: string;
  summary: string;
  assumptions: string[];
  nodes: SystemComponent[];
  links: SystemLink[];
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const short = (s: unknown, limit: number): s is string =>
  typeof s === "string" && !!s.trim() && s.length <= limit;
const fields = (val: Record<string, unknown>, limits: Record<string, number>) =>
  Object.entries(limits).every(([field, limit]) => short(val[field], limit));

// Cycles, fan-out and callbacks are valid. A disconnected or dangling component is not.
export function isSystemDesign(value: unknown): value is SystemDesign {
  if (!record(value) || !short(value.title, 90) || !short(value.summary, 300) ||
      !Array.isArray(value.assumptions) || value.assumptions.length < 1 || value.assumptions.length > 4 ||
      !value.assumptions.every(s => short(s, 200)) ||
      !Array.isArray(value.nodes) || value.nodes.length < 2 || value.nodes.length > maxComponents ||
      !Array.isArray(value.links) || !value.links.length || value.links.length > maxLinks) return false;
  const ids = new Set<string>(), labels = new Set<string>(), edges = new Set<string>();
  for (const node of value.nodes) {
    if (!record(node) || !short(node.id, 32) || !/^[a-z][a-z0-9_-]*$/i.test(node.id) ||
        ids.has(node.id) || !fields(node, componentLimits) ||
        !componentKinds.some(k => k === node.kind) || !resourceStates.some(s => s === node.status)) return false;
    ids.add(node.id);
    labels.add(String(node.label).trim().toLowerCase().replace(/\s+/g, " "));
  }
  if (labels.size !== ids.size) return false;
  for (const link of value.links) {
    if (!record(link) || !short(link.from, 32) || !short(link.to, 32) || !ids.has(link.from) ||
        !ids.has(link.to) || link.from === link.to || !fields(link, linkLimits)) return false;
    const key = [link.from, link.to, String(link.action).trim().toLowerCase()].join("|");
    if (edges.has(key)) return false;
    edges.add(key);
  }
  const connected = new Set([value.nodes[0].id]);
  for (let i = 1; i < ids.size; i++) {
    for (const { from, to } of value.links) {
      if (connected.has(from) || connected.has(to)) { connected.add(from); connected.add(to); }
    }
  }
  return connected.size === ids.size;
}
