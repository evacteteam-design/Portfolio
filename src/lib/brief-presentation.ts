import type { AdviceStep, UXArchitectureResponse } from "@/types/ux-architect";

type Entry = { heading: string; lines: string[] };
export interface PlanSection { title: string; entries: Entry[] }

// One outline keeps the human-readable exports in sync, including local edits.
export function planSections(data: UXArchitectureResponse): PlanSection[] {
  const list = (items: AdviceStep[]) => items.map(item => ({ heading: item.title, lines: [item.detail] }));
  const entry = (heading: string, ...lines: string[]) => ({ heading, lines });
  const { decision, scope, delivery, validation } = data;
  return [
    { title: "Overview", entries: [
      entry("Problem", decision.problem), entry("Business goal", decision.objective),
      entry("Recommendation", data.quickAnswer.answer), entry("Alternative", decision.alternative),
      entry("Trade-off", decision.tradeoff),
    ] },
    { title: "Next steps", entries: list(data.quickAnswer.steps) },
    { title: "What to test first", entries: [
      entry("Assumption", validation.assumption), entry("How to test it", validation.experiment),
      entry("What would change the plan", validation.decision),
    ] },
    { title: data.platform === "No new software" ? "First trial" : "First release", entries: list(scope.now) },
    { title: "Later", entries: scope.later.length ? list(scope.later) : [entry("No further work proposed", "Review the trial before expanding.")] },
    { title: "Dependencies", entries: [entry("Check before starting", ...scope.dependencies)] },
    { title: "Possible users", entries: data.personas.map(p => entry(p.archetype, p.context,
      "Goal · " + p.primaryGoal, "Frustration · " + p.coreFrustration, "Behavior · " + p.keyBehavior, "Tech comfort · " + p.techComfort)) },
    { title: "Journey · " + data.personas[0].archetype, entries: data.journey.map(stage => entry(stage.stageName,
      stage.userAction, "Feeling · " + stage.emotionalState, "Friction · " + stage.friction, "Opportunity · " + stage.uxOpportunity)) },
    { title: data.wireframes.length ? "Wireframes" : "Process", entries: data.wireframes.length ? data.wireframes.map(screen => entry(screen.screenName,
      screen.purpose, ...screen.blocks.map((block, i) => (i + 1) + ". " + block.label + " (" + block.type + ") — " + block.annotation),
      "Recovery · " + screen.recovery)) : [entry("No new software", "Use the journey to rehearse the process with the team.")] },
    { title: "User stories and acceptance criteria", entries: delivery.stories.map(item => entry(item.story, ...item.criteria)) },
    { title: "Delivery risks", entries: [entry("Risks and responses", ...delivery.risks)] },
    { title: "How to measure success", entries: list(delivery.metrics) },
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
