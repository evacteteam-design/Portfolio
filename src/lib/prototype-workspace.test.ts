import assert from "node:assert/strict";
import { test } from "node:test";
import { isUXArchitectureResponse, type WireframeScreen } from "@/types/ux-architect";
import { workingPlan } from "./working-plan";
import { workspaceExamples, workspaceWorkflow } from "./workspace-examples";
import { basketLines, compareLines, initialWork, totals, upgradeTaskPlan, workspaceFor } from "./prototype-workspace";
import { toMarkdown } from "./brief-presentation";
import { readPlannerResponse } from "./ux-architect";
import { bookingPlan, laptopPlan } from "./sample-workflows";

for (const example of workspaceExamples) {
  test("built-in and model screen formats agree for " + example.layout, () => {
    const plan = workingPlan(example.problem, {}, "Recommend");
    assert.ok(isUXArchitectureResponse(plan));
    assert.equal(workspaceFor(plan.wireframes)?.layout, example.layout);
    const parsed = readPlannerResponse({ reply: { ...plan, kind: "new" } }, "auto", false);
    assert.deepEqual(parsed?.result?.wireframes, plan.wireframes);
    assert.deepEqual(workingPlan(example.problem, {}, "Recommend", "", "", "process").wireframes, []);
  });
}

function sample(name: string) {
  return structuredClone(workspaceWorkflow(workspaceExamples.find(e => e.layout === name)!).screens);
}

test("progress comes from the current tasks, independent of the title or industry", () => {
  const plan = workingPlan("A dashboard to see my daily tasks and progress", {}, "Recommend");
  const work = initialWork(workspaceFor(plan.wireframes)!.items);
  const today = work.filter(t => !t.day);
  assert.equal(work.length, 8);
  assert.deepEqual(totals(today), { done: 3, underway: 2, open: 1, percent: 50 });
  today[0].progress = 100;
  assert.equal(totals(today).percent, 67);
  assert.equal(totals([]).percent, 0);
  assert.match(toMarkdown(plan), /Prepare the sprint review.*65%/);
  const example = sample("tracker");
  example[0].blocks[1].items = [{ label: "Calibrate station B", detail: "Assembly line", status: "High", amount: 44, blockedReason: "" }];
  assert.equal(initialWork(workspaceFor(example)!.items)[0].title, "Calibrate station B");
  example[0].blocks[1].items[0].amount = 101;
  assert.equal(workspaceFor(example), null);
});

test("never treat missing rates as zero or match charges by position", () => {
  const data = workspaceFor(sample("compare"))!;
  data.references.reverse();
  assert.deepEqual(compareLines(data).map(r => r.difference), [45, 0, null, 0]);
  data.references.find(i => i.label === "Weekend pickup")!.amount = 0;
  assert.equal(compareLines(data)[2].difference, 95);
});

test("cart excludes blocked products and totals cents", () => {
  const { items } = workspaceFor(sample("store"))!;
  assert.equal(basketLines(items, {0: 2, 1: 1, 4: 7}).total, 56.25);
  items[0].amount = 0.1;
  assert.equal(basketLines(items, {0: 3}).total, 0.3);
});

test("new layouts preserve existing approvals, dates, and custom multi-screen flows", () => {
  for (const plan of [bookingPlan, laptopPlan]) {
    assert.equal(upgradeTaskPlan(plan.wireframes), plan.wireframes);
    assert.equal(workspaceFor(plan.wireframes), null);
  }
  const items = ["Draft outline", "New task"].map(label => ({label, detail: "High priority", status: "Not started", blockedReason: ""}));
  const screens: WireframeScreen[] = [
    { ...sample("tracker")[0], layout: "flow", blocks: [{type: "list", label: "Tasks", annotation: "Pick a task", items}] },
    { ...sample("tracker")[0], layout: "flow", blocks: [
      {type: "form", label: "Task name", annotation: "Edit the task"},
      {type: "form", label: "Status", annotation: "Update the status"},
      {type: "cta", label: "Save", annotation: "Confirm the update"},
    ] },
  ];
  const upgraded = workspaceFor(upgradeTaskPlan(screens));
  assert.equal(upgraded?.items.length, 1);
  assert.equal(upgraded?.items[0].amount, 0);
  screens[1].blocks.push({type: "form", label: "Approval", annotation: "Check permissions", control: "check"});
  assert.equal(upgradeTaskPlan(screens), screens);
});

test("invalid model values cannot reach a control, and advice does not trigger a dashboard", () => {
  const plan = workingPlan(workspaceExamples[0].problem, {}, "Recommend");
  const item = plan.wireframes[0].blocks[1].items![0];
  for (const value of [{ amount: -10 }, { amount: "bad" }, { dayOffset: 10 }, { dayOffset: 0.1 }]) {
    assert.equal(readPlannerResponse({ reply: { ...plan, kind: "new", wireframes: [{...plan.wireframes[0], blocks: plan.wireframes[0].blocks.map((b,i) =>
      i === 1 ? { ...b, items: [{...item, ...value}] } : b)}] } }, "auto", false), null);
  }
  assert.equal(workingPlan("No software. How can we discuss daily tasks?", {}, "Recommend").wireframes.length, 0);
});
