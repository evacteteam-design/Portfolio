import { example, sampleBrief } from "./sample-brief";
import type { Direction } from "./planner-intake";
import type { WireframeScreen, PlanContext, PlatformPreference, UXArchitectureResponse } from "@/types/ux-architect";

// Built-in exercises keep the planner useful without a model. Only match the
// specific problems these exercises address. Other notes start with discovery.
function startingPoint(problem: string) {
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
  if (/dispatch|shipment|delivery/i.test(problem) && /spreadsheet|copy|late|miss/i.test(problem)) return {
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
    action: "Try a shared list of delayed deliveries with one owner for each update. See if this removes the need to copy changes between sheets.",
    next: "Follow one missed delivery update from dispatch to the customer. Mark each place where someone retyped the same information.",
    alternative: "If updates already live in one place but arrive too late, test an alert for overdue shipments.",
    goal: "Catch late deliveries in time to notify customers.",
    test: "Use one shared list for a shift. Ask the next dispatcher to identify every late delivery and who will contact the customer.",
    measure: "Compare missed updates per shift and time spent copying delivery details.",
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
  const start = startingPoint(problem);
  const goal = fit(context.success || start.goal, 200);
  const who = context.audience || "People who run into this problem";
  const process = preference === "Recommend" || direction === "process";
  const improve = !process && direction === "improve";
  const action = context.today || "Ask someone to show how they handle the task today.";
  const demo = process || change ? undefined : start.prototype;
  const trial = change || demo?.change || (improve
    ? "Watch someone try the task in the current product. Change the first step where they get stuck and leave the rest of the flow alone."
    : !process ? "Sketch the shortest way to finish one task. Compare it with doing the same thing using the tools people have today." : start.action);
  return {
    projectTitle: title || start.title,
    platform: process ? "No new software" : preference,
    valueProposition: goal,
    researchNote: !process && !demo ? "Built-in starter template. Edit the example screen to match your task before testing." : problem.length > 500
      ? "Built-in guide. This plan shows a short excerpt. Return to the problem for your full notes."
      : "Built-in starting point. Check these suggestions with your team.",
    decision: {
      problem: fit(problem, 500), objective: goal, alternative: start.alternative,
      tradeoff: "A small trial is quick to change. Check that it also works for less common cases before asking everyone to use it.",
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
      assumption: "The same obstacle affects more than one person and a small change could remove it.",
      experiment: start.test,
      decision: "If the same problem comes up again, find out what blocked the person before expanding the trial.",
    },
    scope: {
      now: [{ title: improve ? "Fix one step" : process ? "Test with one group" : "Test the core task", detail: trial },
        ...(improve ? [{ title: "Keep what works", detail: "Keep existing shortcuts and saved data. Check an experienced user can still finish a familiar task." }] : [])],
      later: [{ title: "Expand to other groups", detail: "Wait until the first group can finish the task without extra help." }],
      dependencies: [process ? "Ask the team lead to name one person to run the trial and a backup for exceptions. Agree when to review the results." : "Confirm who owns the current task, what data is available and which permissions are required."],
    },
    personas: [{
      archetype: fit(who, 80), context: fit(who, 240), primaryGoal: goal,
      coreFrustration: fit(problem, 200), keyBehavior: fit(action, 200),
      techComfort: "Check which tools they already use.",
    }],
    journey: [
      { stageName: "Start the task", actor: fit(who, 80), userAction: fit(action, 200), handoff: "Agree who follows up if the task stalls.", friction: fit(problem, 200), uxOpportunity: fit(trial, 200) },
      { stageName: "Check the outcome", actor: fit(who, 80), userAction: "Checks whether the task is complete.", handoff: "Ask how they know the task is finished.", friction: "Someone may still need to step in.", uxOpportunity: goal },
    ],
    wireframes: process ? [] : demo ? structuredClone(demo.screens) : [starterScreen(improve ? "Revised step" : "Main task", goal)],
    delivery: {
      stories: [{
        story: "As someone trying to finish this task, I want to know what happens next and how to get help if I get stuck.",
        criteria: ["The person can explain the next step without coaching.", "If the task stalls, the person can reach someone who can help without starting over."],
      }],
      risks: ["The trial could shift extra work to someone else. Check with everyone involved before expanding."],
      metrics: [{ title: "Outcome to track", detail: start.measure }],
    },
  };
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
