import type { SystemComponent, SystemDesign, SystemLink } from "@/types/system-design";
import type { UXArchitectureResponse } from "@/types/ux-architect";
import { sampleBrief } from "./sample-brief";
import { bookingPlan } from "./sample-workflows";

function component(id: string, label: string, kind: SystemComponent["kind"], status: SystemComponent["status"],
  purpose: string, implementation: string, tradeoff: string): SystemComponent {
  return { id, label, kind, status, purpose, implementation, tradeoff };
}
function link(from: string, to: string, action: string, detail: string, recovery: string): SystemLink {
  return { from, to, action, detail, recovery };
}

export const recordingProblem = "We have meeting recordings in Drive, Claude and Jira. Design a system to turn decisions into Jira tickets after a person checks each draft. Avoid duplicate tickets.";

function recordingFlow(text: string): SystemDesign {
  const drive = /\bdrive\b/i.test(text);
  const claude = /\bclaude\b/i.test(text);
  const jira = /\bjira\b/i.test(text);
  const tasks = jira || /\b(?:tickets?|actions?|tasks?)\b/i.test(text);
  return {
    title: tasks ? "From meeting audio to reviewed tasks" : "From audio to reviewed notes",
    summary: "Start with a transcript. Use a short extract to draft " + (tasks ? "action items" : "notes") + " and let a reviewer check the wording against the recording before sharing.",
    assumptions: [
      "Confirm recording consent, who can view the transcript and when to delete it.",
      "Check whether the current plan permits automated processing. Start with a manual transfer if needed.",
    ],
    nodes: [
      component("audio", drive ? "Drive recordings" : "Audio files", "input", "Reuse", "Keep the audio in its original location.", "Track the file ID and revision. Only read recordings approved for this use.", "Leaving files in place avoids a second archive but depends on source access."),
      component("transcript", "Transcription", "service", "Confirm", "Turn speech into text with timestamps so a reviewer can check the source.", "Use an existing transcript if available. Otherwise test an approved speech-to-text tool on one recording.", "An extra step adds time but keeps the audio out of the drafting tool."),
      component("draft", claude ? "Claude" : "Drafting step", "external", claude ? "Reuse" : "Confirm", tasks ? "Suggest tasks with a supporting timestamp for each decision." : "Draft a brief summary with timestamps.", "Use only the approved text. Leave unclear owners and dates blank. Check access before automating.", "A draft can misread a suggestion as a commitment. Keep the source beside it."),
      component("review", "Human review", "person", "Add", "Approve, correct or reject a draft before it leaves the team.", "Compare the proposal with the source. Record the decision against the revision.", "Review adds a wait but prevents accidental assignments."),
      component("publish", "Publication check", "service", "Add", "Keep a retry from publishing the same item twice.", "Reserve one reference per approved item and revision. Check the destination before retrying a timeout.", "A manual log can work at low volume. Parallel writers need a shared uniqueness check."),
      component("output", jira ? "Jira" : tasks ? "Task list" : "Approved notes", "storage", jira ? "Reuse" : "Confirm", "Keep the approved result where people already look for it.", "Save the reference and destination ID. Restrict access to the intended audience.", "Using the existing destination limits duplicate copies but depends on its permissions."),
    ],
    links: [
      link("audio", "transcript", "Read an approved recording", "Send a file reference and revision for transcription.", "If access fails, stop and ask the owner to restore access."),
      link("transcript", "draft", "Pass the approved text", "Send the minimum relevant transcript excerpt and timestamps.", "If speech is unclear, flag the passage for review instead of guessing."),
      link("draft", "review", "Check the draft", "Pair each proposed item with its source timestamp.", "Return unsupported items for correction. Nothing is published."),
      link("review", "publish", "Release approved items", "Send the approved text, revision and stable item ID.", "Reject stale approvals when the source changes and request another review."),
      link("publish", "output", "Save once", "Write the item with its reference and record the destination ID.", "After a timeout, look up the reference before retrying. Hold ambiguous results for a person."),
    ],
  };
}

const refundSystem: SystemDesign = {
  title: "How a refund reaches the order screen",
  summary: "Keep the bank’s last confirmed update with the return. Customers can check the order even if the bank is temporarily unavailable.",
  assumptions: ["Confirm that the provider supplies a stable event ID, timestamp and usable payment reference.", "Agree on when to offer support if no arrival estimate is available."],
  nodes: [
    component("bank", "Payment provider", "external", "Confirm", "Provide the last confirmed payment event.", "Confirm which states and dates the provider actually sends.", "An estimated date does not prove the deposit arrived."),
    component("events", "Update handler", "service", "Add", "Check incoming events before changing an order.", "Match the payment reference and ignore duplicate IDs and older updates.", "A delayed event can leave a gap. Reconcile against the provider’s records."),
    component("history", "Refund history", "storage", "Add", "Keep verified updates in order.", "Store order ID, event ID, state and provider time together.", "History makes disagreements easier to resolve but requires a retention rule."),
    component("orders", "Order service", "service", "Reuse", "Return the latest verified update for the customer’s order.", "Check order ownership and return the last update time with the status.", "A stored answer is fast but can be stale."),
    component("screen", "My returns", "interface", "Add", "Show the expected date, current status and help option.", "Use the order reference to carry the selected item into a support request.", "Too much payment detail can obscure the next action."),
    component("help", "Support queue", "queue", "Reuse", "Give the support team the order and the last known status.", "Return an existing case when the customer retries the same delay report.", "Retain a manual route for urgent cases."),
  ],
  links: [
    link("bank", "events", "Receive a payment event", "The provider sends a payment reference, event ID, timestamp and status.", "If the event never arrives, reconcile with the provider. Do not infer a deposit."),
    link("events", "history", "Record the verified status", "Save the event ID and status together.", "Ignore duplicates. Keep the newer status if events arrive out of order."),
    link("history", "orders", "Read the latest update", "Look up verified events for the selected order.", "If no estimate exists, show the last confirmed event."),
    link("orders", "screen", "Show refund progress", "Send the status, estimate and last check time to the order owner.", "If data is stale, label it with the last confirmed time."),
    link("screen", "help", "Report a delay", "Attach the selected order and customer note to the report.", "Keep the note and check for an existing case before resending."),
    link("help", "orders", "Return a case number", "Link the support case to the order for future visits.", "If linking fails, reconcile by order reference before opening another case."),
  ],
};

function template(text: string, combined: boolean): SystemDesign {
  // The local guide has no provider inference. Only attribute tools explicitly listed as available.
  const tools = text.match(/(?:we have|we use|i have|our stack is|available tools:|using) ([^.!?\n]{2,180})/i)?.[1] ?? "";
  const seen = new Set(["source input", "user interface", "verified output"]);
  const labels = tools.split(/\s*(?:,|\band\b|\bplus\b)\s*/i).map(s => s.trim()).filter(s => {
    const name = s.toLowerCase().replace(/\s+/g, " ");
    if (!name || s.length > 32 || seen.has(name)) return false;
    seen.add(name);
    return true;
  }).slice(0, 4);
  const nodes = [
    component("start", combined ? "User interface" : "Source input", combined ? "interface" : "input", "Confirm", "Identify what starts the work.", "Capture one example and a reference for it.", "More required input can slow the first step."),
    ...labels.map((name, i) => component("tool"+i, name, "service", "Confirm", "Confirm this resource’s role before connecting it.", "Check the supported inputs and permissions with its owner.", "Remove this step if an existing tool already does the job.")),
    component("result", "Verified output", "storage", "Confirm", "Record the expected result once.", "Check one real example against the source.", "Storing a result requires an owner and retention rule."),
  ];
  return {
    title: "Map your existing tools",
    summary: "This is an editable starting order. Verify what each tool can accept, remove unnecessary steps and check the connections before building.",
    assumptions: ["The order is illustrative. Confirm which tool owns the final result and which can exchange data."],
    nodes, links: nodes.slice(1).map((n,i) => link(nodes[i].id, n.id, "Check the handoff", "Agree on the format and reference for this transfer.", "On failure, keep the input and check for a saved result before retrying.")),
  };
}

export function withSystem(base: UXArchitectureResponse, text: string, combined: boolean): UXArchitectureResponse {
  const audio = /\b(audio|recording|recordings|transcripts?)\b/i.test(text) && /\b(?:notes?|summar\w*|tickets?|actions?|tasks?|jira)\b/i.test(text);
  const system = /refund/i.test(text) ? refundSystem : audio ? recordingFlow(text) : template(text, combined);
  const guide = "Built-in guide. Verify the proposed connections with your team.";
  if (combined) return { ...base, system, researchNote: guide };
  const check = system.links[system.links.length - 1];
  return {
    platform: "System design", personas: [], wireframes: [], journey: [], system,
    projectTitle: audio ? "Review meeting decisions" : /refund/i.test(text) ? "Refund tracking" : "Plan the handoffs",
    researchNote: guide, valueProposition: audio
      ? "Check each draft against the recording and publish the approved result once."
      : "Trace the work from its source to the final record, including what happens if a step fails.",
    decision: {
      problem: text.slice(0, 500), objective: system.nodes.at(-1)!.purpose,
      alternative: "Run one example manually and keep a shared record of each handoff before automating.",
      tradeoff: "Manual checks are easy to change at first. As volume grows, a shared reference makes missing or repeated work easier to catch.",
    },
    quickAnswer: { answer: system.summary, steps: [
      { title: "Confirm access", detail: system.assumptions[0] },
      { title: "Trace a single item", detail: system.links[0].detail },
      { title: "Repeat the final step", detail: check.recovery },
    ] },
    scope: {
      now: system.nodes.slice(1,5).map(n => ({ title: n.label, detail: n.purpose })),
      later: [{ title: "Expand to more teams", detail: "Wait until the owner can reconcile a failed run." }],
      dependencies: system.assumptions,
    },
    validation: { assumption: "Every input can be traced to a single outcome.", experiment: "Interrupt the final transfer and retry it.", decision: "Pause the rollout if an item goes missing or appears twice." },
    delivery: {
      stories: [{ story: "The operator can trace an item from its source to its destination.", criteria: [check.detail, check.recovery] }],
      risks: ["If results diverge, the operator pauses new work, returns to the manual process and reconciles outstanding references."],
      metrics: [{ title: "Missed or repeated items", detail: "Compare source and destination references for the same period before and after the trial." }],
    },
  };
}

// Use the same screen-to-transfer references as a generated combined plan.
export const studioExample: UXArchitectureResponse = {
  ...bookingPlan,
  wireframes: bookingPlan.wireframes.map((screen, index) => ({
    ...screen,
    trace: index === 0
      ? { action: 4, failure: 2, timeout: 1, result: 4 }
      : { action: 5, failure: 6, timeout: 7, result: 8 },
  })),
  system: {
    title: "How two desks share one studio schedule",
    summary: "Both desks can see the same opening. Only the first reservation can claim it. If the reply is lost, staff can check the original request.",
    assumptions: [
      "Confirm how long a desk can hold a studio and who can release the hold.",
      "Check that every desk uses the same reservation service, including during a shift change.",
    ],
    nodes: [
      component("desk", "Front desk", "interface", "Add", "Show rooms, holds and confirmed bookings for the selected hour.", "Keep the staff member’s group reference if the room is taken.", "A displayed opening can change before staff confirm it."),
      component("service", "Reservation service", "service", "Add", "Handle availability checks and booking requests for both desks.", "Give each attempt a unique ID. Look up that ID if the reply is lost.", "An extra status check takes time but avoids a second booking."),
      component("calendar", "Shared schedule", "storage", "Confirm", "Keep one record of every hold and reservation.", "Check the hold and claim the room in one transaction. Enforce one reservation per room and hour.", "A busy desk may need to wait for the other desk’s update."),
    ],
    links: [
      link("desk", "service", "Request the schedule", "Send the date and hour chosen at the desk.", "If the request times out, refresh availability before promising a room."),
      link("service", "calendar", "Check rooms and holds", "Read current reservations and holds for that hour.", "If the schedule is unavailable, mark availability as unknown."),
      link("calendar", "service", "Return the latest openings", "Include the expiry time for each active hold.", "If a hold has just expired, verify that the room is still free."),
      link("service", "desk", "Show available studios", "Staff can review an open room before reserving it.", "Keep the last update time visible if the list is stale."),
      link("desk", "service", "Request a reservation", "Send the room, hour, group reference and a unique request ID.", "Keep the request ID if the response times out."),
      link("service", "calendar", "Claim the room", "Save the reservation only if the room is still free for the selected hour.", "If the other desk got there first, keep the group reference and offer another room."),
      link("calendar", "service", "Check the original request", "Look up the request ID to see if the reservation went through.", "If there’s no answer yet, keep the request pending. Check again before making a new reservation."),
      link("service", "desk", "Return the booking reference", "Show the confirmed studio, hour and reference so staff can tell the customer.", "If the reply is lost, retrieve the existing reference using the request ID."),
    ],
  },
};

export const systemExamples = [
  { name: "Audio to Jira", hash: "#system-design", plan: withSystem(sampleBrief, recordingProblem, false) },
  { name: "Refund app and system", hash: "#refund-system", plan: withSystem({
    ...sampleBrief,
    wireframes: sampleBrief.wireframes.map((screen,i) => ({ ...screen, trace: [
      { action: 3, failure: 3, timeout: 4, result: 4 },
      { action: 4, failure: 4, timeout: 4, result: 4 },
      { action: 5, failure: 5, timeout: 5, result: 6 },
    ][i] })),
  }, "Refund tracking", true) },
];
