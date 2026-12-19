import type { UXArchitectureResponse } from "@/types/ux-architect";

export function toMarkdown(result: UXArchitectureResponse): string {
  const steps = result.quickAnswer.steps
    .map((step, index) => `${index + 1}. **${step.title}**: ${step.detail}`)
    .join("\n");
  const personas = result.personas
    .map(
      (persona, index) =>
        `### Persona ${index + 1}: ${persona.archetype}\n- Context: ${persona.context}\n- Goal: ${persona.primaryGoal}\n- Frustration: ${persona.coreFrustration}\n- Behavior: ${persona.keyBehavior}\n- Tech comfort: ${persona.techComfort}`,
    )
    .join("\n\n");
  const journey = result.journey
    .map(
      (stage, index) =>
        `${index + 1}. **${stage.stageName}** (${stage.emotionalState})\n   - Action: ${stage.userAction}\n   - Friction: ${stage.friction}\n   - Opportunity: ${stage.uxOpportunity}`,
    )
    .join("\n");
  const wireframes = result.wireframes
    .map(
      (screen) =>
        `### ${screen.screenName}\n${screen.purpose}\n${screen.blocks.map((block) => `- **${block.label}** (${block.type}): ${block.annotation}`).join("\n")}`,
    )
    .join("\n\n");

  return `# ${result.projectTitle}\n\n${result.valueProposition}\n\n> ${result.researchNote}\n\n## Quick answer\n\n${result.quickAnswer.answer}\n\n${steps}\n\n## What to test\n\n**Assumption**\n${result.validation.assumption}\n\n**Test**\n${result.validation.experiment}\n\n**Decision**\n${result.validation.decision}\n\n## User personas\n\n${personas}\n\n## User journey\n\n${result.personas[0].archetype} · ${result.personas[0].primaryGoal}\n\n${journey}\n\n## Wireframe blueprint\n\n${wireframes}\n`;
}

export function briefFile(result: UXArchitectureResponse, format: "md" | "json") {
  const stem = result.projectTitle.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "ux-brief";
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
      return { title, detail: `Try again ${day} at ${time}. You can still explore the sample brief.` };
    }
    return { title, detail: "Try again later. You can still explore the sample brief." };
  }
  switch (status) {
    case 400:
    case 413:
    case 422:
      return { title: "Try a more specific idea", detail: "Describe who it’s for and what they need to do in 10–500 characters." };
    case 403:
      return { title: "Verification didn’t go through", detail: "Complete the security check again, then create your brief." };
    case 408:
    case 504:
      return { title: "The brief took too long", detail: "Your draft is still here. Try again in a moment." };
    case 503:
      return { title: "Brief generation is temporarily unavailable", detail: "Try again later or explore the sample brief." };
    case 0:
      return { title: "Connection interrupted", detail: "Check your connection and try again. Your draft is still here." };
    default:
      return { title: "We couldn’t finish your brief", detail: "Your draft is still here. Please try again." };
  }
}
