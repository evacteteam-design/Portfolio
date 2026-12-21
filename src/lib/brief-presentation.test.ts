import assert from "node:assert/strict";
import { test } from "node:test";
import { briefFile, briefIssue, planSections, toMarkdown } from "./brief-presentation";
import { isBulkPaste, readPlanMaterial } from "./plan-materials";
import { mergeDictation } from "./speech-dictation";
import { problemExamples } from "./plan-questions";
import { workingPlan } from "./working-plan";
import { planPDF } from "./plan-pdf";
import { receiptTrial, sampleBrief } from "./sample-brief";
import { isUXArchitectureResponse, UX_PLATFORMS } from "@/types/ux-architect";
import { buildUXSystemPrompt, normalizeUXArchitecture, uxArchitectureSchema } from "./ux-architect";

test("the example and generated briefs satisfy the same reader contract", () => {
  assert.ok(isUXArchitectureResponse(sampleBrief));
  const normalized = normalizeUXArchitecture({ ...sampleBrief, researchNote: "Proven by interviews" });
  assert.ok(isUXArchitectureResponse(normalized));
  assert.equal(normalized.researchNote, "AI draft. Check these assumptions with users.");
  assert.doesNotMatch(normalized.researchNote, /Proven/);
  assert.ok(uxArchitectureSchema.required.includes("validation"));
  for (const platform of UX_PLATFORMS) {
    const prompt = buildUXSystemPrompt(platform);
    assert.ok(prompt.includes(platform));
    assert.match(prompt, /first persona/);
    assert.match(prompt, /behavior to watch/);
  }
});

test("the readable exports lead with the recommendation and match the selected plan", () => {
  for (const plan of [sampleBrief, receiptTrial]) {
    const sections = planSections(plan);
    assert.deepEqual(sections[0].entries[0].lines, [plan.quickAnswer.answer]);
    const scope = sections.find(section => section.title === "Scope")!;
    assert.equal(scope.entries[0].lines.length, plan.scope.now.length);
    assert.equal(scope.entries[1].lines.length, plan.scope.later.length);
    const trial = plan.platform === "No new software";
    assert.equal(sections.some(section => section.title === "Process"), trial);
    assert.equal(sections.some(section => section.title === "Wireframes"), !trial);
    assert.ok(sections.some(section => section.entries.some(entry => entry.lines.includes(plan.validation.decision))));
  }
});

test("missing decisions and duplicate labels cannot silently produce a complete brief", () => {
  for (const mutate of [
    (b: typeof sampleBrief) => { b.validation.decision = "  "; },
    (b: typeof sampleBrief) => { b.quickAnswer.steps[1].title = b.quickAnswer.steps[0].title; },
    (b: typeof sampleBrief) => { b.personas[1].archetype = b.personas[0].archetype.toUpperCase(); },
    (b: typeof sampleBrief) => { b.journey[3].stageName = b.journey[0].stageName; },
    (b: typeof sampleBrief) => { b.wireframes[1].screenName = b.wireframes[0].screenName; },
  ]) {
    const brief = structuredClone(sampleBrief);
    mutate(brief);
    assert.equal(isUXArchitectureResponse(brief), false);
  }
});

test("both downloads contain the complete brief and the Markdown matches Copy", async () => {
  const md = briefFile(sampleBrief, "md");
  assert.equal(md.name, "tracking-a-refund.md");
  assert.match(md.blob.type, /^text\/markdown/);
  const text = await md.blob.text();
  assert.equal(text, toMarkdown(sampleBrief));
  for (const part of [
    sampleBrief.quickAnswer.answer, sampleBrief.quickAnswer.steps[2].detail, sampleBrief.researchNote,
    ...Object.values(sampleBrief.validation), ...sampleBrief.personas.map(p => p.archetype),
    ...Object.values(sampleBrief.decision), ...sampleBrief.scope.dependencies,
    ...sampleBrief.scope.now.map(x => x.detail), ...sampleBrief.scope.later.map(x => x.detail),
    ...sampleBrief.delivery.risks, ...sampleBrief.delivery.metrics.map(x => x.detail),
    ...sampleBrief.delivery.stories.flatMap(s => [s.story, ...s.criteria]),
    ...sampleBrief.wireframes.map(screen => screen.recovery),
    ...sampleBrief.journey.map(j => j.uxOpportunity),
    ...sampleBrief.wireframes.flatMap(s => s.blocks.map(b => b.annotation)),
  ]) assert.ok(text.includes(part));
  const json = briefFile(sampleBrief, "json");
  assert.equal(json.name, "tracking-a-refund.json");
  assert.match(json.blob.type, /^application\/json/);
  assert.deepEqual(JSON.parse(await json.blob.text()), sampleBrief);
  assert.equal(briefFile({ ...sampleBrief, projectTitle: "../?" }, "md").name, "product-plan.md");
});

test("quota messages use the actual retry window and separate shared from visitor limits", () => {
  const now = new Date(2026, 4, 5, 23, 30, 12);
  assert.match(briefIssue(429, "45", now).detail, /today at/);
  assert.match(briefIssue(429, "3600", now).detail, /tomorrow at/);
  assert.match(briefIssue(429, "60", now).title, /network/);
  assert.match(briefIssue(503, "60", now).title, /site/);
  assert.match(briefIssue(503).title, /temporarily unavailable/);
  assert.doesNotMatch(briefIssue(429, "abc", now).detail, /Invalid|NaN/);
});

test("other failures include recovery guidance", () => {
  assert.match(briefIssue(0).detail, /connection/);
  assert.match(briefIssue(403).detail, /security check/);
  assert.match(briefIssue(422).detail, /Describe/);
  assert.match(briefIssue(504).detail, /draft/);
  assert.match(briefIssue(502).detail, /try again/);
});

test("manual and trial plans can be reopened, including with the longest allowed inputs", () => {
  const draft = workingPlan("Purchase approvals take too long.", {}, "Recommend", "Faster approvals", "Assign one approver per team.");
  assert.equal(draft.projectTitle, "Faster approvals");
  assert.equal(draft.quickAnswer.answer, draft.scope.now[0].detail);
  assert.match(toMarkdown(draft), /Assign one approver per team/);
  assert.ok(isUXArchitectureResponse(receiptTrial));
  assert.ok(isUXArchitectureResponse(normalizeUXArchitecture(receiptTrial)));
  assert.match(toMarkdown(receiptTrial), /First trial/);
  assert.equal(isUXArchitectureResponse({ ...receiptTrial, wireframes: sampleBrief.wireframes }), false);
  assert.equal(isUXArchitectureResponse({ ...sampleBrief, wireframes: [] }), false);
  for (const platform of ["Recommend", ...UX_PLATFORMS] as const) {
    const notes = "x".repeat(240);
    const plan = workingPlan("y".repeat(500), { audience: notes, today: notes, success: notes }, platform);
    assert.equal(plan.wireframes.length, platform === "Recommend" ? 0 : 1);
    assert.ok(isUXArchitectureResponse(plan));
    assert.ok(isUXArchitectureResponse(workingPlan("We lose track of orders", {}, platform)));
  }
});

test("scope and acceptance criteria are required for imports and generated plans", () => {
  const plan = structuredClone(sampleBrief);
  plan.scope.later.push(plan.scope.now[0]);
  assert.equal(isUXArchitectureResponse(plan), false);
  plan.scope.later.pop();
  plan.delivery.stories[0].criteria = [];
  assert.equal(isUXArchitectureResponse(plan), false);
});

test("a plan produces a PDF document on demand", async () => {
  const blob = await planPDF(sampleBrief);
  assert.equal(await blob.slice(0, 5).text(), "%PDF-");
  assert.match(await blob.slice(-16).text(), /%%EOF/);
});

test("the built-in examples give a concrete first step even with no optional fields", () => {
  const starters = problemExamples.map(example => workingPlan(example.idea, {}, "Recommend"));
  for (const plan of starters) {
    assert.ok(isUXArchitectureResponse(plan));
    assert.doesNotMatch(plan.quickAnswer.steps[0].detail, /\?$/);
    assert.match(plan.researchNote, /Built-in/);
  }
  assert.equal(new Set(starters.map(p => p.projectTitle)).size, starters.length);
  assert.match(starters[0].quickAnswer.answer, /receipt/);
  assert.match(starters[1].quickAnswer.answer, /approver/);
  assert.match(starters[2].quickAnswer.answer, /step/);
  assert.match(starters[3].quickAnswer.answer, /delayed deliveries/);
});
test("dictation, bulk pastes and transcripts retain the end of long notes", async () => {
  const notes = "The customer is waiting for a refund.\n".repeat(1500) + "The account was closed.";
  assert.equal(mergeDictation("Call transcript", notes).text.endsWith("account was closed."), true);
  assert.ok(isBulkPaste(notes));
  assert.equal(isBulkPaste("One small change"), false);
  assert.equal(await readPlanMaterial(new File([notes], "support.VTT")), notes);
  await assert.rejects(readPlanMaterial(new File([""], "blank.txt")), /readable text/);
  await assert.rejects(readPlanMaterial(new File(["data"], "file.exe")), /Choose a PDF/);
  const draft = workingPlan(notes, { audience: notes, success: notes, today: notes }, "Recommend");
  assert.ok(isUXArchitectureResponse(draft));
  assert.ok(draft.delivery.metrics[0].detail.includes("refunds"));
});
