import { withSystem } from "./system-guide";
import { guideWorkflow } from "./guide-workflows";
import { exampleFor } from "./workspace-examples";
import { trialRules } from "./trial-rules";
import { example, sampleBrief } from "./sample-brief";
import type { Direction } from "./planner-intake";
import type { WireframeScreen, PlanContext, PlatformPreference, UXArchitectureResponse } from "@/types/ux-architect";

// Built-in exercises keep the planner useful without a model. Only match the
// specific problems these exercises address. Other notes start with discovery.
function startingPoint(problem: string) {
  if (/\b(?:recordings?|audio|transcripts?)\b/i.test(problem) && /\b(?:tickets?|jira)\b/i.test(problem)) return {
    title: "Review meeting decisions",
    prototype: {
      change: "Show the proposed ticket with its source timestamp. Let the meeting lead approve it once or flag it for clarification.",
      screens: [{
        screenName: "Check a draft", purpose: "Choose a draft supported by the recording and decide whether to publish it.",
        recovery: "If the recording is unclear, hold the draft for review.",
        confirmation: "Review recorded. Only approved drafts can be published.",
        blocks: [
          { type: "header", label: "Meeting decisions", annotation: "Keep the draft next to its source." },
          { type: "list", label: "Draft ticket", control: "pick", required: true, annotation: "An existing ticket blocks a second submission.", items: [
            example("Check delivery dates", "04:22 · Check dates before release", "Draft"),
            example("Share the rollout plan", "08:16 · Send the plan to the team", "Published", "This ticket already exists. Choose a draft."),
          ] },
          { type: "form", label: "Decision", control: "choice", required: true, annotation: "Keep uncertain decisions out of the backlog.", items: [
            example("Approve for publication"), example("Hold for clarification"),
          ] },
          { type: "cta", label: "Record decision", annotation: "Save the review against this revision." },
        ],
      }] satisfies WireframeScreen[],
    },
    action: "Check one proposed ticket against the source before publishing.",
    goal: "Turn confirmed decisions into tickets without assigning work twice.",
    next: "Choose a recording the team has permission to use. Mark each commitment by hand.",
    alternative: "Let the lead create tickets manually if meetings rarely produce action items.",
    test: "Compare one draft with its source, approve it and repeat the same request.",
    measure: "Count missed decisions and duplicate tickets per meeting.",
  };
  if (/refund/i.test(problem) && /status|arriv|track|call|updat|when|wait/i.test(problem)) return {
    title: "Refund updates",
    prototype: {
      change: "Show the last confirmed refund update on the order. Keep the support link visible if the payment is late.",
      screens: sampleBrief.wireframes,
    },
    action: "Test a clearer refund receipt first. If the bank can’t confirm when money will arrive, a tracker could show the same status for days.",
    next: "Review recent support calls. Count how many customers wanted reassurance and how many needed help with a late payment.",
    alternative: "Show progress on the order page if the bank can supply reliable updates and people need to check more than once.",
    goal: "Reduce calls about timing while keeping help easy to reach for late refunds.",
    test: "Give a shopper a draft receipt. Ask what has happened, when to check back and how they would report a delay.",
    measure: "Compare questions about timing per 100 refunds. Check whether overdue cases still reach support.",
  };
  if (/approv/i.test(problem) && /request|delay|wait|slow|stuck|email/i.test(problem)) return {
    title: "Faster approvals",
    prototype: {
      change: "Show who needs to act and when the request is due. Let a coordinator assign unclaimed requests without changing who can approve them.",
      screens: [{
        screenName: "Assign a reviewer",
        purpose: "Find a request waiting for an owner. Choose a reviewer and a due date.",
        recovery: "If a request already has an owner, keep that assignment and choose an unassigned request.",
        confirmation: "Reviewer assigned. The request still needs a decision.",
        blocks: [
          { type: "header", label: "Purchase requests", annotation: "Put the decision in the same list the coordinator checks each day." },
          { type: "list", label: "Request", control: "pick", required: true, annotation: "Show whether someone has already taken responsibility.", items: [
            example("Packing supplies", "Waiting 3 days", "Unassigned"),
            example("Warehouse scanner", "Operations lead", "In review", "The operations lead is reviewing this request. Choose an unassigned request."),
            example("Shipping labels", "Waiting 1 day", "Unassigned"),
          ] },
          { type: "form", control: "choice", required: true, label: "Reviewer", annotation: "Use the team’s list of authorized reviewers.", items: [
            example("Purchasing lead"), example("Backup reviewer"),
          ] },
          { type: "calendar", required: true, label: "Review due", annotation: "Give the next shift a date to follow up." },
          { type: "cta", label: "Assign reviewer", annotation: "Assigning the work leaves the approval decision with the reviewer." },
        ],
      }] satisfies WireframeScreen[],
    },
    action: "Give each request a named approver and a due date in the tool you already use. Test whether requests stall because nobody knows who acts next.",
    next: "Trace the last three delayed requests. Find where each one waited and whether anyone knew who owned the next decision.",
    alternative: "If the same approver has more work than they can handle, try a backup approver for overdue requests.",
    goal: "Shorten the wait for a decision without skipping required reviews.",
    test: "Have one team assign an owner and due date to each request for a week. Review any requests still waiting.",
    measure: "Compare time to decision for similar requests and check for an increase in reopened decisions.",
  };
  if (/signup|sign.up|account setup|onboard/i.test(problem) && /leave|drop|stop|stuck|quit|abandon/i.test(problem)) return {
    title: "Finishing account setup",
    prototype: {
      change: "Let people finish the required part of setup and add optional team details later. Keep their progress if they leave.",
      screens: [{
        screenName: "Set up a workspace",
        purpose: "Try finishing setup before you know the team size.",
        recovery: "If a required name is missing, keep the rest of the answers and point to that field.",
        confirmation: "Workspace created. You can update team details in settings.",
        blocks: [
          { type: "header", label: "Create your workspace", annotation: "Explain the result of this step." },
          { type: "form", control: "text", label: "Workspace name", required: true, annotation: "Ask only for the information needed to get started." },
          { type: "form", control: "choice", label: "Team size", annotation: "Allow people to skip this if they don’t know the answer.", items: [example("Just me"), example("2–10"), example("More than 10")] },
          { type: "cta", label: "Create workspace", annotation: "Open the workspace even if the optional field is blank." },
        ],
      }] satisfies WireframeScreen[],
    },
    action: "Find the first step where people stop. If it asks for information they don’t have, test letting them finish that part later.",
    next: "Watch someone set up an account. Note the first time they leave the page to look something up.",
    alternative: "If the information is required, tell people what to have ready before they begin and save their progress.",
    goal: "Help new customers finish setup and reach their first useful task.",
    test: "Try a shorter setup with a new customer. Check that they can still finish their first task without help.",
    measure: "Compare setup completion and the share of new customers who finish their first task.",
  };
  if (/dispatch|shipment|delivery|deliveries|shipping/i.test(problem) && /spreadsheet|copy|late|miss|delay|handoff|update/i.test(problem)) return {
    title: "Late delivery updates",
    prototype: {
      change: "Give dispatchers one list of late shipments. Show who owes an update and keep a record of the last customer contact.",
      screens: [{
        screenName: "Log a delivery update",
        purpose: "Find a shipment still waiting for a call. Record the outcome for the next shift.",
        recovery: "If someone already called, show the previous contact and avoid a duplicate call.",
        confirmation: "Update recorded for the next shift.",
        blocks: [
          { type: "header", label: "Delayed shipments", annotation: "Keep the current shift focused on exceptions." },
          { type: "list", control: "pick", label: "Shipment", required: true, annotation: "Show who owns the update before starting a call.", items: [
            example("Shipment 124", "East dispatch", "Needs a call"),
            example("Shipment 163", "West dispatch · Called at 2 pm", "Contacted", "Contact was already recorded for this shipment. Choose another."),
          ] },
          { type: "form", control: "choice", label: "Call outcome", required: true, annotation: "Leave a clear handoff when the customer didn’t answer.", items: [example("Reached customer"), example("Call back next shift")] },
          { type: "cta", label: "Record update", annotation: "Save the outcome against the shipment." },
        ],
      }] satisfies WireframeScreen[],
    },
    action: "For delayed deliveries, ask the shift lead to name one caller per shipment. The caller records the outcome or hands it to a named backup.",
    next: "Trace the last missed customer update. Ask where the team records a delay and who thought they were responsible for calling.",
    alternative: "If assigning individual calls slows the team down, try a rotating contact for all delays during one shift.",
    goal: "Catch late deliveries in time to notify customers.",
    test: "Give the next shift a delayed shipment with an unanswered call. Ask who will try again, when, and where the outcome will be recorded.",
    measure: "Compare missed updates per shift and check whether customers get duplicate calls.",
  };
  return {
    title: "A first test",
    action: "Walk through one recent case with the person who experienced it. Find the first step where they needed help or had to repeat work.",
    next: "Ask them to show you the last time it happened. Write down what they expected, what actually happened and how they finished.",
    alternative: "If you can’t speak to someone yet, compare a recent support request with a similar case that went smoothly.",
    goal: "Identify one point where people get stuck and test a change there.",
    test: "Change one step and ask someone to try the same task again. Observe whether they can finish without help.",
    measure: "Compare how often people need help before and after the change. Check for new mistakes.",
  };
}

export function workingPlan(problem: string, context: PlanContext, preference: PlatformPreference, title = "", change = "", direction: Direction = "auto"): UXArchitectureResponse {
  const fit = (text: string, limit: number) => text.length > limit ? text.slice(0, limit - 1).trimEnd() + "…" : text;
  const evidence = [problem, context.today, context.audience, context.success].filter(Boolean).join("\n");
  const matched = exampleFor(evidence);
  const design = direction === "architecture" || direction === "combined";
  const process = direction === "process" || (!design && direction !== "prototype" && preference === "Recommend" && !matched);
  const { critical, other } = trialRules(evidence);
  const workflow = process || change ? undefined : guideWorkflow(evidence, Boolean(critical));
  const start = workflow ? { ...workflow, prototype: workflow, action: workflow.change } : startingPoint(evidence);
  const shipping = start.title === "Late delivery updates";
  const approvals = start.title === "Faster approvals";
  const goal = fit(context.success || start.goal, 200);
  const who = context.audience || workflow?.role || (shipping ? "Shipping team" : approvals ? "Request coordinator" : "People who run into this problem");
  const improve = !process && direction === "improve";
  const action = context.today || (shipping ? "Check when the team finds out about a delay and who gets the update." : approvals ? "Trace how a request reaches the person who can approve it." : "Ask someone to show how they handle the task today.");
  const demo = process || change ? undefined : start.prototype;
  const suggestion = change || demo?.change || (improve
    ? "Watch someone try the task in the current product. Change the first step where they get stuck and leave the rest of the flow alone."
    : !process ? "Sketch the shortest way to finish one task. Compare it with doing the same thing using the tools people have today." : start.action);
  const trial = critical && !change ? suggestion + " " + (workflow ? "Checking the reviewer must leave both approvals in place." : critical.detail) : suggestion;
  const experiment = critical && !workflow ? "Try a request that requires two reviews. Have the first reviewer approve it, then make the second unavailable. Check who can act next and whether the request stays pending." : start.test;
  const story = workflow ? "As a " + workflow.role.toLowerCase() + ", I need to " + workflow.goal[0].toLowerCase() + workflow.goal.slice(1)
    : shipping ? "As a shift lead, I need one caller to own each delayed shipment so customers receive one clear update."
    : approvals ? "As a coordinator, I need to see which reviewer owns the next decision and when it is due."
    : "As someone trying to finish this task, I want to know what happens next and how to get help if I get stuck.";
  const criteria = workflow?.criteria ?? (shipping ? [
    "Each delayed shipment has one named caller and a time to call back.",
    "If nobody answers, the next shift can identify the owner and the next call without contacting the customer twice.",
  ] : approvals ? [
    "A teammate can identify the next approver and the due date for a pending request.",
    "An overdue request goes to an authorized backup without bypassing a required review.",
  ] : [
    "The person can explain the next step without coaching.",
    "If the task stalls, the person can reach someone who can help without starting over.",
  ]);
  const plan: UXArchitectureResponse = {
    projectTitle: title || start.title,
    platform: process ? "No new software" : preference === "Recommend" ? "Web SaaS" : preference,
    valueProposition: goal,
    researchNote: !process && !demo ? "Built-in starter template. Edit the example screen to match your task before testing." : problem.length > 500
      ? "Built-in guide. This plan shows a short excerpt. Return to the problem for your full notes."
      : "Built-in starting point. Check these suggestions with your team.",
    decision: {
      problem: fit(problem, 500), objective: goal, alternative: start.alternative,
      tradeoff: workflow?.tradeoff ?? (shipping ? "Naming a caller makes missed updates easier to spot. At shift change, the next caller needs to know what the customer has already heard."
        : approvals ? "Naming the next reviewer makes ownership clear. If the real issue is workload, even a clear assignment can sit unanswered."
        : "A small trial is quick to change. Check that it also works for less common cases before asking everyone to use it."),
    },
    quickAnswer: {
      answer: trial,
      steps: [
        { title: "Check a recent case", detail: start.next },
        { title: "Try the change", detail: start.test },
        { title: "Compare the results", detail: start.measure },
      ],
    },
    validation: {
      assumption: workflow?.assumption ?? (shipping ? "The team misses calls because responsibility changes at shift handoff."
        : approvals ? "Requests wait because nobody can tell who should make the next decision."
        : "The same obstacle affects more than one person and a small change could remove it."),
      experiment,
      decision: workflow?.decision ?? critical?.measure ?? (shipping ? "Expand the trial only if fewer updates are missed and duplicate calls do not increase."
        : "If the same problem comes up again, find out what blocked the person before expanding the trial."),
    },
    scope: {
      now: [{ title: improve ? "Fix one step" : process ? "Test with one group" : "Test the core task", detail: suggestion },
        ...(critical ? [{ title: critical.title, detail: critical.detail }] : []),
        ...(improve ? [{ title: "Keep what works", detail: "Keep existing shortcuts and saved data. Check an experienced user can still finish a familiar task." }] : [])],
      later: [{ title: "Expand to other groups", detail: "Wait until the first group can finish the task without extra help." }],
      dependencies: [...other.map(rule => "Confirm this requirement — " + rule), process ? "Ask the team lead to name one person to run the trial and a backup for exceptions. Agree when to review the results." : "Confirm who owns the current task, what data is available and which permissions are required."],
    },
    personas: [{
      archetype: fit(who, 80), context: fit(who, 240), primaryGoal: goal,
      coreFrustration: fit(problem, 200), keyBehavior: fit(action, 200),
      techComfort: "Check which tools they already use.",
    }],
    journey: workflow?.journey ?? (shipping && process ? [
      { stageName: "Assign the update", actor: "Shift lead", userAction: fit(action, 200), friction: "An unclear handoff can leave a customer waiting.", uxOpportunity: "Name one caller and a deadline when a delay is reported.", handoff: "The assigned caller confirms they have the shipment details." },
      { stageName: "Call the customer", actor: "Assigned caller", userAction: "Check how the team contacts the customer today.", friction: "An unanswered call can be missed at the end of a shift.", uxOpportunity: "Record the outcome. If there’s no answer, agree on a follow-up time and name the next caller.", handoff: "The next shift confirms outstanding calls. Completed calls stay closed." },
    ] : [
      { stageName: "Start the task", actor: fit(who, 80), userAction: fit(action, 200), handoff: "Agree who follows up if the task stalls.", friction: fit(problem, 200), uxOpportunity: fit(suggestion, 200) },
      ...(critical ? [{ stageName: "Second review", actor: "Second reviewer", userAction: "Checks the request after the first approval.", friction: "A missing reviewer can stall the decision.", uxOpportunity: critical.exception, handoff: "Record both approvals before releasing the request." }] : []),
      { stageName: "Check the outcome", actor: fit(who, 80), userAction: "Checks whether the task is complete.", handoff: "Ask how they know the task is finished.", friction: "Someone may still need to step in.", uxOpportunity: goal },
    ]),
    wireframes: process ? [] : demo ? structuredClone(demo.screens) : [starterScreen(improve ? "Revised step" : "Main task", goal)],
    delivery: {
      stories: [
        { story, criteria: [...criteria, ...(critical ? [critical.criterion, critical.exception] : [])] },
        ...(other.length ? [{
          story: "As the trial owner, I need to check the stated constraints before expanding the change.",
          criteria: [...other.map(rule => "Verify the stated rule — " + rule), "Stop the trial and review any exception with the owner."],
        }] : []),
      ],
      risks: [critical?.exception ?? (shipping ? "Two people could call the same customer. Check the last contact before making a call." : "The trial could shift extra work to someone else. Check with everyone involved before expanding.")],
      metrics: [{ title: "Outcome to track", detail: start.measure },
        ...(critical ? [{ title: "Review compliance", detail: critical.measure }] : [])],
    },
  };
  return design ? withSystem(plan, evidence, direction === "combined") : plan;
}

export function starterScreen(screenName: string, purpose = "Describe what someone needs to do on this screen."): WireframeScreen {
  return {
    screenName, purpose,
    recovery: "If the action fails, keep the input and explain how to retry.",
    blocks: [
      { type: "header", label: "Task", annotation: "Name the task in the user’s words." },
      { type: "form", label: "Details", annotation: "Ask only for information needed to continue." },
      { type: "cta", label: "Continue", annotation: "Explain what happens next." },
    ],
  };
}
