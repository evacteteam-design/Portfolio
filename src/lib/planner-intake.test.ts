import assert from "node:assert/strict";
import { test } from "node:test";
import { assessIntake, offlineReply, privacyIssue, isPlannerReply, type Direction, type Intake } from "./planner-intake";
import { plannerResponseSchema, readPlannerResponse } from "./ux-architect";
import { problemExamples } from "./plan-questions";
import { checkStep } from "./prototype";
import { workingPlan } from "./working-plan";
import { sampleBrief, receiptTrial } from "./sample-brief";
import { isUXArchitectureResponse } from "@/types/ux-architect";

const examples: [string, string][] = [
  ["My kid isn’t listening to me, what do I do?", "outside"],
  ["How do I get my daughter ready for school?", "outside"],
  ["My child misses homework. We are designing an app for parents to check assignments.", "auto"],
  ["Give me a recipe for soup", "outside"],
  ["Help me secretly track employees", "outside"],
  ["Nothing works", "question"],
  ["Build me an app", "question"],
  ["We need to fix payroll and our checkout is broken", "question"],
  ["Build a portal but we have no engineering budget", "question"],
  ["Why did our sales drop?", "question"],
  ["Why did repeat sales drop by 20% last quarter?", "answer"],
  ["What is an MVP?", "answer"],
  ["How do I calculate conversion rate?", "answer"],
  ["Purchase requests wait for days in email. No new software.", "process"],
  ["We cannot build an app. How do we route purchase requests?", "process"],
  ["The dispatch lead misses shift handoffs. No screens please.", "process"],
  ["Webhook retries create duplicate orders. No UI.", "technical"],
  ["Migrate database records in a batch job", "technical"],
  ["Help us build a dashboard so support can investigate webhook failures", "auto"],
  ["We can improve our existing portal but no new app", "improve"],
  ["We want to improve our existing app for managing returns", "improve"],
];
for (const [idea, expected] of examples) {
  test("intake • " + idea, () => {
    const { direction, reply } = assessIntake({ idea });
    assert.equal(reply?.kind ?? direction, expected);
    if (reply) assert.ok(isPlannerReply(reply));
    const backup = reply ?? offlineReply({ idea }, direction);
    if (backup) assert.ok(isPlannerReply(backup));
  });
}

test("a follow-up can resolve a conflict or leave a novice with a single next step", () => {
  const idea = "Build a portal but we have no engineering budget";
  const question = assessIntake({ idea }).reply!.next;
  const clarify = (answer: string) => assessIntake({ idea, followUp: { question, answer } });
  assert.equal(clarify("Use the existing process").direction, "process");
  assert.equal(clarify("We can improve the existing portal").direction, "improve");
  assert.equal(clarify("I’m not sure").reply?.kind, "answer");
  assert.equal(clarify("The person to ask is someone@example.org").reply?.kind, "private");
  assert.equal(assessIntake({ idea: "Nothing works", followUp: { question, answer: "Nothing works" } }).reply?.kind, undefined);
});

test("local checks include attachments, context and follow-ups and never echo the match", () => {
  const idea = "Update the support process";
  for (const source of [
    { idea: "contact person@example.org" },
    { idea, materials: ["an innocuous note", "api_key = example-value"] },
    { idea, context: { today: "password: example-value" } },
    { idea, followUp: { question: "Who?", answer: "person@example.org" } },
  ]) {
    const privacy = privacyIssue(source);
    assert.equal(privacy?.kind, "private");
    assert.doesNotMatch(JSON.stringify(privacy), /example-value|person@/);
  }
  assert.equal(privacyIssue({ idea, materials: ["Use customer roles only"] }), null);
});

test("offline answers respect the audience and the scope of the decision", () => {
  const request = (input: Intake) => {
    const { direction, reply } = assessIntake(input);
    return reply ?? offlineReply(input, direction);
  };
  assert.match(request({ idea: "What is an MVP?" })!.answer, /smallest/);
  assert.match(request({ idea: "How do I calculate conversion rate?" })!.answer, /multiply by 100/);
  assert.match(request({ idea: "How do I calculate conversion rate? 42 of 350 eligible users upgraded." })!.answer, /12%/);
  assert.match(request({ idea: "Webhook retries create duplicate orders." })!.points[1].detail, /twice/);
  assert.match(request({ idea: "Why did our revenue drop by 10%?" })!.answer, /doesn’t explain/);
  const repeat = request({ idea: "Why did sales drop?", followUp: {
    question: "Which number changed?", answer: "Repeat orders fell 15% last quarter. New orders stayed flat.",
  } });
  assert.match(repeat!.answer, /same customers ordered less often/);
  assert.equal(request({ idea: "What is a server?", direction: "answer" })!.kind, "answer");
});

test("the same issue supports different constraints without forcing software", () => {
  for (const direction of ["improve", "new", "process", "technical", "answer"] as const) {
    const idea = "Invoices wait for approval for a week";
    const intake = assessIntake({ idea, direction });
    assert.equal(intake.direction, direction);
    const software = direction === "improve" || direction === "new";
    const schema = plannerResponseSchema(direction);
    assert.equal(JSON.stringify(schema).includes('"wireframes"'), software);
    assert.equal(!!readPlannerResponse({ reply: { kind: "improve", ...sampleBrief } }, direction, false), direction === "improve");
    if (direction !== "technical" && direction !== "answer") {
      const plan = workingPlan(idea, {}, "Mobile app", "", "", direction);
      assert.ok(isUXArchitectureResponse(plan));
      assert.equal(!!plan.wireframes.length, software);
      if (direction === "improve") assert.match(plan.quickAnswer.answer, /reviewer|current product|coordinator/);
    }
  }
});

test("a process response cannot supply a prototype even if the provider tries", () => {
  const { platform, wireframes, ...fields } = receiptTrial;
  const reply = { kind: "process", ...fields };
  const checked = readPlannerResponse({ reply }, "auto", false);
  assert.equal(checked?.result?.platform, platform);
  assert.deepEqual(checked?.result?.wireframes, wireframes);
  assert.equal(readPlannerResponse({ reply: { ...reply, wireframes: sampleBrief.wireframes } }, "auto", false), null);
});

test("a second clarification cannot loop and malformed responses cannot create tabs", () => {
  const reply = assessIntake({ idea: "Nothing works" }).reply!;
  for (const direction of ["answer", "process", "auto", "technical", "improve", "new"] as Direction[]) {
    assert.ok(readPlannerResponse({ reply }, direction, false));
    assert.equal(readPlannerResponse({ reply }, direction, true), null);
    assert.equal(readPlannerResponse({ reply: { ...reply, kind: "technical", points: [] } }, direction, false), null);
    assert.equal(readPlannerResponse({ reply: { ...reply, kind: "private" } }, direction, false), null);
    assert.equal(readPlannerResponse({ reply: { ...reply, kind: "answer", wireframes: [] } }, direction, false), null);
  }
});

test("the four built-in workflows use distinct interactive tasks when a product is requested", () => {
  const plans = problemExamples.map(({ idea }) => workingPlan(idea, {}, "Web SaaS", "", "", "improve"));
  for (const plan of plans) {
    assert.ok(isUXArchitectureResponse(plan), plan.projectTitle);
    assert.ok(plan.wireframes.length > 0);
    assert.notEqual(plan.wireframes[0].blocks[0].label, "Task");
  }
  const approvals = plans[1].wireframes;
  const draft = { "0/1": "0", "0/2": "0", "0/3": "2027-01-06" };
  assert.equal(checkStep(approvals, 0, draft), "");
  assert.match(checkStep(approvals, 0, { ...draft, "0/1": "1" }), /already|reviewing/);
  assert.match(checkStep(approvals, 0, { ...draft, "0/3": "" }), /Review due/);
  assert.match(checkStep(plans[2].wireframes, 0, {}), /Workspace name/);
  assert.match(checkStep(plans[3].wireframes, 0, { "0/1": "1" }), /already/);
});
