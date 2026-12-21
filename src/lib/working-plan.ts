import type { WireframeScreen, PlanContext, PlatformPreference, UXArchitectureResponse } from "@/types/ux-architect";

// Built-in exercises keep the planner useful without a model. Only match the
// specific problems these exercises address. Other notes start with discovery.
function startingPoint(problem: string) {
  if (/refund/i.test(problem) && /status|arriv|track|call|updat|when|wait/i.test(problem)) return {
    title: "Refund updates",
    action: "Test a clearer refund receipt first. If the bank can’t confirm when money will arrive, a tracker could show the same status for days.",
    next: "Review recent support calls. Count how many customers wanted reassurance and how many needed help with a late payment.",
    alternative: "Show progress on the order page if the bank can supply reliable updates and people need to check more than once.",
    goal: "Reduce calls about timing while keeping help easy to reach for late refunds.",
    test: "Give a shopper a draft receipt. Ask what has happened, when to check back and how they would report a delay.",
    measure: "Compare questions about timing per 100 refunds. Check whether overdue cases still reach support.",
  };
  if (/approv/i.test(problem) && /request|delay|wait|slow|stuck|email/i.test(problem)) return {
    title: "Faster approvals",
    action: "Give each request a named approver and a due date in the tool you already use. Test whether requests stall because nobody knows who acts next.",
    next: "Trace the last three delayed requests. Find where each one waited and whether anyone knew who owned the next decision.",
    alternative: "If the same approver has more work than they can handle, try a backup approver for overdue requests.",
    goal: "Shorten the wait for a decision without skipping required reviews.",
    test: "Have one team assign an owner and due date to each request for a week. Review any requests still waiting.",
    measure: "Compare time to decision for similar requests and check for an increase in reopened decisions.",
  };
  if (/signup|sign.up|account setup|onboard/i.test(problem) && /leave|drop|stop|stuck|quit|abandon/i.test(problem)) return {
    title: "Finishing account setup",
    action: "Find the first step where people stop. If it asks for information they don’t have, test letting them finish that part later.",
    next: "Watch someone set up an account. Note the first time they leave the page to look something up.",
    alternative: "If the information is required, tell people what to have ready before they begin and save their progress.",
    goal: "Help new customers finish setup and reach their first useful task.",
    test: "Try a shorter setup with a new customer. Check that they can still finish their first task without help.",
    measure: "Compare setup completion and the share of new customers who finish their first task.",
  };
  if (/dispatch|shipment|delivery/i.test(problem) && /spreadsheet|copy|late|miss/i.test(problem)) return {
    title: "Late delivery updates",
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

export function workingPlan(problem: string, context: PlanContext, preference: PlatformPreference, title = "", change = ""): UXArchitectureResponse {
  const fit = (text: string, limit: number) => text.length > limit ? text.slice(0, limit - 1).trimEnd() + "…" : text;
  const start = startingPoint(problem);
  const goal = fit(context.success || start.goal, 200);
  const who = context.audience || "People who run into this problem";
  const process = preference === "Recommend";
  const action = context.today || "Ask someone to show how they handle the task today.";
  const trial = change || start.action;
  return {
    projectTitle: title || start.title,
    platform: process ? "No new software" : preference,
    valueProposition: goal,
    researchNote: problem.length > 500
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
      now: [{ title: "Test with one group", detail: trial }],
      later: [{ title: "Expand to other groups", detail: "Wait until the first group can finish the task without extra help." }],
      dependencies: ["Agree who can change the current process and who will review the results."],
    },
    personas: [{
      archetype: fit(who, 80), context: fit(who, 240), primaryGoal: goal,
      coreFrustration: fit(problem, 200), keyBehavior: fit(action, 200),
      techComfort: "Check which tools they already use.",
    }],
    journey: [
      { stageName: "Start the task", userAction: fit(action, 200), emotionalState: "Check expectations", friction: fit(problem, 200), uxOpportunity: fit(trial, 200) },
      { stageName: "Check the outcome", userAction: "Checks whether the task is complete.", emotionalState: "Check confidence", friction: "Someone may still need to step in.", uxOpportunity: goal },
    ],
    wireframes: process ? [] : [starterScreen("Main task", goal)],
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
