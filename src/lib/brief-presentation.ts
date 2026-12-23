import type { AdviceStep, UXArchitectureResponse } from "@/types/ux-architect";

type Entry = { heading: string; lines: string[] };
export interface PlanSection { title: string; entries: Entry[] }

// One outline keeps the human-readable exports in sync, including local edits.
export function planSections(data: UXArchitectureResponse): PlanSection[] {
  const list = (items: AdviceStep[]) => items.map(item => ({ heading: item.title, lines: [item.detail] }));
  const entry = (heading: string, ...lines: string[]) => ({ heading, lines });
  const priority = (item: AdviceStep) => item.title + " · " + item.detail;
  const { decision, scope, delivery, validation, wireframes, quickAnswer } = data;
  const system = data.system;
  const name = (id: string) => system?.nodes.find(node => node.id === id)?.label;
  const trial = data.platform === "No new software";
  return [
    { title: "Overview", entries: [
      entry("What to try first", quickAnswer.answer),
      entry("Problem", decision.problem), entry("Goal", decision.objective),
      entry("Trade-off", decision.tradeoff), entry("Another option", decision.alternative),
    ] },
    { title: "Scope", entries: [
      entry(trial ? "First trial" : "First release", ...scope.now.map(priority)),
      entry("What can wait", ...(scope.later.length
        ? scope.later.map(priority) : ["Nothing has been set aside yet."])),
      entry("Confirm before you start", ...scope.dependencies),
    ] },
    ...(data.journey.length ? [{ title: "Experience", entries: data.journey.map(stage => entry(stage.stageName,
      "Who · " + (stage.actor ?? data.personas[0].archetype), "Today · " + stage.userAction,
      "Obstacle · " + stage.friction, "Proposed change · " + stage.uxOpportunity,
      ...(stage.handoff ? ["What happens next · " + stage.handoff] : []))) },
    { title: "Who to talk to", entries: data.personas.map(p => entry(p.archetype, p.context,
      "Goal · " + p.primaryGoal, "Frustration · " + p.coreFrustration, "Behavior · " + p.keyBehavior, "Familiarity with the tools · " + p.techComfort)) }] : []),
    ...(system ? [
      { title: "System design", entries: [
        entry(system.title, system.summary),
        ...system.nodes.map(n => entry(n.label + " · " + n.status, n.purpose, n.implementation, n.tradeoff)),
        entry("Confirm before building", ...system.assumptions),
      ] },
      { title: "Data flow", entries: system.links.map((edge, i) =>
        entry((i + 1) + ". " + name(edge.from) + " → " + name(edge.to), edge.action, edge.detail, edge.recovery)) },
    ] : []),
    ...(!wireframes.length ? [] : [{ title: "Prototype", entries: wireframes.map(screen => entry(screen.screenName,
      screen.purpose,
      ...(system && screen.trace ? [
        "Data flow · Action " + screen.trace.action + " · Failure " + screen.trace.failure +
        " · Timeout " + screen.trace.timeout + " · Result " + screen.trace.result,
      ] : []),
      ...screen.blocks.flatMap((block, i) => [
        (i + 1) + ". " + block.label + " (" + block.type + (block.required ? ", required" : "") + ") · " + block.annotation,
        ...(screen.layout && screen.layout !== "flow" ? (block.items ?? []).map(item =>
          [item.label, item.amount != null ? String(item.amount) + (screen.layout === "tracker" ? "%" : "") :
            screen.layout === "compare" ? "Missing" : "", item.detail, item.status, item.dayOffset ? "In " + item.dayOffset + (item.dayOffset === 1 ? " day" : " days") : "", item.blockedReason].filter(Boolean).join(" · ")) : []),
      ]),
      ...(screen.confirmation ? ["Confirmation · " + screen.confirmation] : []),
      "Recovery · " + screen.recovery)) }]),
    { title: trial ? "Process" : "How to test the idea", entries: [
      ...list(quickAnswer.steps),
      entry("Assumption", validation.assumption), entry("Test", validation.experiment),
      entry("Decision", validation.decision),
    ] },
    { title: "Delivery", entries: delivery.stories.map(item => entry(item.story, ...item.criteria)) },
    { title: "How to measure success", entries: list(delivery.metrics) },
    { title: "Risks", entries: [entry("What to watch for and how to respond", ...delivery.risks)] },
  ];
}

export function toMarkdown(result: UXArchitectureResponse): string {
  return [
    "# " + result.projectTitle, result.valueProposition, result.platform, "> " + result.researchNote,
    ...planSections(result).flatMap(section => [
      "## " + section.title,
      ...section.entries.map(item => "### " + item.heading + "\n" +
        item.lines.map(line => (item.lines.length > 1 ? "- " : "") + line).join("\n")),
    ]),
  ].join("\n\n") + "\n";
}

export function planFilename(result: UXArchitectureResponse) {
  return result.projectTitle.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "product-plan";
}

export function briefFile(result: UXArchitectureResponse, format: "md" | "json") {
  const stem = planFilename(result);
  const markdown = format === "md";
  return {
    name: `${stem}.${format}`,
    blob: new Blob([markdown ? toMarkdown(result) : JSON.stringify(result, null, 2)], {
      type: markdown ? "text/markdown;charset=utf-8" : "application/json;charset=utf-8",
    }),
  };
}

export type BriefIssue = { title: string; detail: string };

// Only show messages meant for the person using the form, even when a host returns HTML.
export function briefIssue(status: number, retryAfter: string | null = null, now = new Date()): BriefIssue {
  const seconds = Number(retryAfter);
  if (status === 429 || (status === 503 && seconds > 0)) {
    const title = status === 429 ? "This network has reached its limit" : "The site has reached its daily limit";
    if (Number.isInteger(seconds) && seconds > 0 && seconds <= 86_400) {
      // Round up so a visitor who retries at the displayed minute doesn't get blocked again.
      const reset = new Date(Math.ceil((now.getTime() + seconds * 1000) / 60_000) * 60_000);
      const time = reset.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
      const day = now.toDateString() === reset.toDateString() ? "today" : "tomorrow";
      return { title, detail: `Try again ${day} at ${time}. You can use the built-in guide now.` };
    }
    return { title, detail: "Try again later. You can use the built-in guide now." };
  }
  switch (status) {
    case 413:
      return { title: "Too much material for one request", detail: "Your original notes are still here. Split them into smaller parts or remove a document and try again." };
    case 400:
    case 422:
      return { title: "Add a little more context", detail: "Describe who it’s for and what they need to do, or add notes from a recent example." };
    case 403:
      return { title: "Verification didn’t go through", detail: "Complete the security check again, then create your plan." };
    case 408:
    case 504:
      return { title: "The plan took too long", detail: "Your draft is still here. Try again in a moment." };
    case 503:
      return { title: "Plan generation is temporarily unavailable", detail: "Your notes are still here. Try again later or use the built-in guide." };
    case 0:
      return { title: "Connection interrupted", detail: "Check your connection and try again. Your draft is still here." };
    default:
      return { title: "We couldn’t finish your plan", detail: "Your draft is still here. Please try again." };
  }
}
