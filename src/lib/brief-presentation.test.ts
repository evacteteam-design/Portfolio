import assert from "node:assert/strict";
import { test } from "node:test";
import { briefFile, briefIssue, toMarkdown } from "./brief-presentation";
import { sampleBrief } from "./sample-brief";
import { isUXArchitectureResponse, UX_PLATFORMS } from "@/types/ux-architect";
import { buildUXSystemPrompt, normalizeUXArchitecture, uxArchitectureSchema } from "./ux-architect";

test("the example and generated briefs satisfy the same reader contract", () => {
  assert.ok(isUXArchitectureResponse(sampleBrief));
  const normalized = normalizeUXArchitecture({ ...sampleBrief, researchNote: "Proven by interviews" });
  assert.ok(isUXArchitectureResponse(normalized));
  assert.match(normalized.researchNote, /AI-generated hypotheses/);
  assert.doesNotMatch(normalized.researchNote, /Proven/);
  assert.ok(uxArchitectureSchema.required.includes("validation"));
  for (const platform of UX_PLATFORMS) {
    const prompt = buildUXSystemPrompt(platform);
    assert.ok(prompt.includes(platform));
    assert.match(prompt, /first persona/);
    assert.match(prompt, /behavior to watch/);
  }
});

test("missing decisions and duplicate labels cannot silently produce a complete brief", () => {
  for (const mutate of [
    (b: typeof sampleBrief) => { b.validation.decision = "  "; },
    (b: typeof sampleBrief) => { b.quickAnswer.steps[1].title = b.quickAnswer.steps[0].title; },
    (b: typeof sampleBrief) => { b.personas[2].archetype = b.personas[0].archetype.toUpperCase(); },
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
  assert.equal(md.name, "finding-a-dog-walker.md");
  assert.match(md.blob.type, /^text\/markdown/);
  const text = await md.blob.text();
  assert.equal(text, toMarkdown(sampleBrief));
  for (const part of [
    sampleBrief.quickAnswer.answer, sampleBrief.quickAnswer.steps[2].detail, sampleBrief.researchNote,
    ...Object.values(sampleBrief.validation), ...sampleBrief.personas.map(p => p.archetype),
    ...sampleBrief.journey.map(j => j.uxOpportunity),
    ...sampleBrief.wireframes.flatMap(s => s.blocks.map(b => b.annotation)),
  ]) assert.ok(text.includes(part));
  const json = briefFile(sampleBrief, "json");
  assert.equal(json.name, "finding-a-dog-walker.json");
  assert.match(json.blob.type, /^application\/json/);
  assert.deepEqual(JSON.parse(await json.blob.text()), sampleBrief);
  assert.equal(briefFile({ ...sampleBrief, projectTitle: "../?" }, "md").name, "ux-brief.md");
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
