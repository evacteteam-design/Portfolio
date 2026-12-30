import assert from "node:assert/strict";
import { test } from "node:test";
import { isUXArchitectureResponse, isWireframeScreen, UX_COUNTS, UX_TEXT_LIMITS } from "@/types/ux-architect";
import { extraAmount, checkStep, fieldKey, inputKind, matchesItem, recap, updateAnswer } from "./prototype";
import { normalizeUXArchitecture } from "./ux-architect";
import { bookingPlan, laptopPlan } from "./sample-workflows";
import { receiptTrial, sampleBrief } from "./sample-brief";
import { briefFile, toMarkdown } from "./brief-presentation";

test("all example plans round-trip with ownership, handoffs and editable interactions", async () => {
  for (const plan of [sampleBrief, receiptTrial, laptopPlan, bookingPlan]) {
    assert.ok(isUXArchitectureResponse(plan));
    const normalized = normalizeUXArchitecture(plan);
    assert.ok(isUXArchitectureResponse(normalized));
    assert.deepEqual(normalized.journey, plan.journey);
    assert.deepEqual(normalized.wireframes, plan.wireframes);
    const json = JSON.parse(await briefFile(plan, "json").blob.text());
    assert.deepEqual(json, plan);
    const markdown = toMarkdown(plan);
    for (const stage of plan.journey) {
      assert.ok(markdown.includes(stage.actor!));
      assert.ok(markdown.includes(stage.handoff!));
    }
  }
});

test("refund details are readable even if reporting a delay is premature", () => {
  const screens = sampleBrief.wireframes;
  const selected = fieldKey(0, 2);
  assert.ok(checkStep(screens, 0, {}));
  assert.equal(checkStep(screens, 0, { [selected]: "1" }), "");
  assert.match(checkStep(screens, 1, { [selected]: "1" }), /tomorrow/);
  assert.equal(checkStep(screens, 1, { [selected]: "0" }), "");
  assert.equal(checkStep(screens, 2, {}), "");
  assert.match(recap(screens, { [selected]: "0" }, 2)[0].value, /1048/);
});

test("a missing date blocks review and a changed laptop invalidates approval and order", () => {
  const screens = laptopPlan.wireframes;
  assert.match(checkStep(screens, 0, { "0/3": "1" }), /start date/);
  assert.ok(checkStep(screens, 1, { "1/1": "0" }));
  const done = { "0/3": "0", "1/1": "0", "1/2": "Confirmed", "2/1": "PO-22" };
  assert.equal(checkStep(screens, 1, done), "");
  assert.equal(checkStep(screens, 2, done), "");
  const revised = updateAnswer(done, screens[1], 1, 1, "1");
  assert.deepEqual(revised, { "0/3": "0", "1/1": "1" });
  assert.ok(checkStep(screens, 1, revised));
  assert.ok(checkStep(screens, 2, revised));
  assert.ok(!JSON.stringify(laptopPlan).includes("PO-22"));
});

test("held and booked studios cannot proceed, and whitespace is not a reference", () => {
  const screens = bookingPlan.wireframes;
  assert.match(checkStep(screens, 0, { "0/2": "0" }), /holding/);
  assert.match(checkStep(screens, 0, { "0/2": "2" }), /booked/);
  assert.equal(checkStep(screens, 0, { "0/2": "1" }), "");
  assert.ok(checkStep(screens, 1, { "1/1": "  " }));
  assert.equal(checkStep(screens, 1, { "1/1": "Group 2" }), "");
});

test("filters combine status and free text across details and references", () => {
  const records = laptopPlan.wireframes[0].blocks[3].items!;
  const filter = (text: string, status: string) => records.filter(item => matchesItem(item, text, status));
  assert.equal(filter("manager", "Needs device").length, 2);
  assert.equal(filter(" manager ", "Needs date").length, 0);
  assert.equal(filter("it-204", "").length, 1);
});

test("invalid controls, malformed example data and partial handoffs are rejected", () => {
  const screen = laptopPlan.wireframes[0];
  const pick = screen.blocks[3];
  for (const patch of [{ control: "script" }, { required: 1 }, { items: [{}] },
    { items: Array(UX_COUNTS.examples + 1).fill(pick.items![0]) },
    { items: [{ ...pick.items![0], blockedReason: "x".repeat(UX_TEXT_LIMITS.example.blockedReason + 1) }] }]) {
    assert.equal(isWireframeScreen({ ...screen, blocks: [...screen.blocks.slice(0, 3), { ...pick, ...patch }] }), false);
  }
  const copy = structuredClone(laptopPlan);
  delete copy.journey[0].handoff;
  assert.equal(isUXArchitectureResponse(copy), false);
});

test("legacy designs use their existing labels and do not fabricate records or owners", () => {
  const copy = structuredClone(laptopPlan);
  copy.journey = copy.journey.map(({ userAction, stageName, friction, uxOpportunity }) =>
    ({ userAction, stageName, friction, uxOpportunity, emotionalState: "Uncertain" }));
  copy.wireframes = copy.wireframes.map(({ screenName, purpose, recovery, blocks }) =>
    ({ screenName, purpose, recovery, blocks: blocks.map(({ type, label, annotation }) => ({ type, label, annotation })) }));
  assert.ok(isUXArchitectureResponse(copy));
  assert.equal(inputKind(copy.wireframes[0].blocks[3]), "info");
  assert.equal(inputKind(copy.wireframes[1].blocks[1]), "text");
  assert.ok(!toMarkdown(copy).includes("undefined"));
});

test("show a sample amount once without mistaking IDs, versions or decimal fragments for it", () => {
  const display = (amount: number, detail: string, label = "Standard") =>
    extraAmount({ amount, detail, label, status: "", blockedReason: "" });
  assert.equal(display(12, "12 recorded units"), "");
  assert.equal(display(8, "Recorded: 8 units; version 3"), "");
  assert.equal(display(1200.5, "$1,200.50 per year"), "");
  assert.equal(display(15, "15% off"), "");
  assert.equal(display(0, "0 available"), "");
  assert.equal(display(50, "", "Consultation $50"), "");
  assert.equal(display(0, ""), "0");
  assert.equal(display(12, "Version 12", "B-12"), "12");
  assert.equal(display(12, "Order 12"), "12");
  assert.equal(display(12, "112 available"), "12");
  assert.equal(display(12, "$12.50"), "12");
  assert.equal(display(12, "Available", "Room 12"), "12");
});
