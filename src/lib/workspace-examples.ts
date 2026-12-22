import type { PrototypeItem, WireframeBlock, WireframeScreen } from "@/types/ux-architect";
import type { WorkspaceLayout } from "./prototype-workspace";

// These examples are available offline and use the same screen format as a generated plan.
const row = (label: string, detail: string, status = "", amount?: number, blockedReason = ""): PrototypeItem =>
  ({ label, detail, status, blockedReason, ...(amount == null ? {} : { amount }) });
function source(label: string, annotation: string, items: PrototypeItem[], type: WireframeBlock["type"] = "list"): WireframeBlock {
  return { type, label, annotation, items, control: "read" };
}
type Example = {
  layout: WorkspaceLayout; title: string; name: string; problem: string; audience: string; goal: string;
  change: string; test: string; measure: string; recovery: string; action: string;
  records: WireframeBlock[]; criteria: string[]; alternative: string;
};

export const workspaceExamples: Example[] = [
  {
    layout: "tracker", title: "Plan and track daily tasks", name: "My work",
    problem: "I want a desktop dashboard to plan daily tasks and track progress on each one.",
    audience: "Person planning their workday",
    goal: "Choose what to do next and see what’s finished without opening every task.",
    change: "Put each task’s priority and progress beside its name. Count a task as done only when it reaches 100%.",
    test: "Move one task to tomorrow, update another to 60% and finish a third. Check today’s count and the seven-day view.",
    measure: "Compare the time it takes to find unfinished work and the number of incorrect updates.",
    recovery: "Reopen a completed task or edit its progress. Clear the filters to find a hidden task.",
    action: "Add task", alternative: "A checklist takes less effort to maintain, but it hides partial progress.",
    records: [source("Tasks", "Scan priorities, update a percentage or finish a task directly in the list.", [
      row("Prepare the sprint review", "Release planning", "High", 65),
      row("Test checkout on mobile", "Storefront", "High", 30),
      row("Send the revised estimate", "Partnerships", "Normal", 0),
      row("Share interview notes", "Research", "Normal", 100),
      row("Update the onboarding checklist", "People operations", "Low", 100),
      row("Review support tickets", "Customer care", "Normal", 100),
      { ...row("Outline the next research study", "Research", "Normal", 15), dayOffset: 1 },
      { ...row("Share release notes", "Storefront", "High", 0), dayOffset: 3 },
    ])],
    criteria: ["Opening an existing task shows its current priority and percentage.", "Completing or reopening a task changes the daily total immediately.", "Scheduling a task for tomorrow moves it out of Today and into Next 7 days."],
  },
  {
    layout: "compare", title: "Check a supplier invoice", name: "Invoice INV-2048",
    problem: "Our procurement team needs to compare invoices against contract rates and flag any overcharges or missing prices.",
    audience: "Invoice reviewer", goal: "Check each charge against its source before deciding which lines need a second look.",
    change: "Keep billed and agreed amounts together. Show the source for the selected line and leave missing rates unresolved.",
    test: "Find the overcharge, flag the missing rate and verify a matching line without losing your place.",
    measure: "Compare missed differences and time per invoice with the current review process.",
    recovery: "Flag a missing rate for follow-up. Undo a decision to review the evidence again.",
    action: "Mark reviewed", alternative: "A spreadsheet works for matching totals but makes source checks slower.",
    records: [
      source("Billed (USD)", "The invoice states the amount requested for each line.", [
        row("Freight", "Invoice line 01 · Zone B, one delivery", "", 245),
        row("Packing", "Invoice line 02 · Four crates at $18 each", "", 72),
        row("Weekend pickup", "Invoice line 03 · Saturday dispatch", "", 95),
        row("Storage", "Invoice line 04 · Two days at $60 per day", "", 120),
      ]),
      source("Agreed (USD)", "Only matched rates support a decision. An absent rate is unknown.", [
        row("Freight", "Contract §4.2 · Zone B rate is $200 per shipment.", "", 200),
        row("Packing", "Schedule B · $18 per crate, four crates.", "", 72),
        row("Weekend pickup", "No weekend rate in the signed schedule."),
        row("Storage", "Contract §6 · $60 per day for two days.", "", 120),
      ]),
    ],
    criteria: ["The freight line shows a $45 difference.", "A missing price can be flagged but cannot be marked reviewed.", "Undo puts a reviewed item back in the queue."],
  },
  {
    layout: "inbox", title: "Handle support conversations", name: "Support inbox",
    problem: "Our support agents need an inbox where they can reply to customer tickets and reopen resolved conversations.",
    audience: "Support agent", goal: "Handle several conversations without mixing up replies or losing a draft.",
    change: "Keep the inbox beside the selected conversation. Save each reply draft with its own thread during the session.",
    test: "Start a reply, switch tickets, then return to finish the draft and resolve the conversation.",
    measure: "Compare lost drafts and replies sent to the wrong thread.",
    recovery: "Return to the original conversation to finish a draft. Reopen a ticket if the issue returns.",
    action: "Send reply", alternative: "Shared email is familiar, but makes a queue of unresolved work harder to scan.",
    records: [source("Customer requests", "Each ticket keeps its own messages and draft.", [
      row("Delivery address change", "I moved offices yesterday. Can I update the delivery address before my order ships?", "Shipping"),
      row("Duplicate charge", "I see two charges after retrying checkout. Can you check the second one?", "Billing"),
      row("Team invitation expired", "Our new teammate opened the invitation after it expired. How do I resend it?", "Access"),
      row("Missing receipt", "Could you help me find last month’s receipt?", "Billing"),
    ])],
    criteria: ["Switching tickets preserves the unfinished message.", "A reply appears only in the selected conversation.", "A resolved conversation can be reopened without losing its history."],
  },
  {
    layout: "store", title: "Order packing supplies", name: "Supply shop",
    problem: "I need a shopping cart to order packing supplies and check the total as I change quantities.",
    audience: "Stockroom coordinator", goal: "Choose products and check the order total before confirming.",
    change: "Keep the order beside the catalog. Update quantities and show the total after every change.",
    test: "Add two products, change the quantity of one and remove the other before placing the sample order.",
    measure: "Compare incorrect quantities and changes after submission.",
    recovery: "Remove a unit to correct the quantity. An unavailable item stays visible with a reason.",
    action: "Place demo order", alternative: "A paper order sheet works for fixed quantities but makes price changes easy to miss.",
    records: [source("Products (USD)", "Compare pack sizes and unit prices before ordering.", [
      row("Kraft cartons", "Pack of 20 · 12 × 10 in", "Boxes", 24.50),
      row("Paper tape", "Water activated · 50 m", "Supplies", 7.25),
      row("Flat mailers", "Pack of 25 · A4", "Boxes", 18),
      row("Fragile labels", "Roll of 100 labels", "Supplies", 4.50),
      row("Paper wrap", "Recycled honeycomb · 25 m", "Supplies", 16, "Out of stock"),
    ], "card-grid")],
    criteria: ["Two packs of cartons and one roll of tape total $56.25.", "Removing the last unit removes the line.", "An unavailable product cannot be added."],
  },
  {
    layout: "analytics", title: "Monitor fulfillment delays", name: "Dispatch performance",
    problem: "Design an analytics dashboard for comparing late shipments across facilities by region.",
    audience: "Operations lead", goal: "Spot where shipments are waiting and identify which site to investigate first.",
    change: "Rank facilities by late shipments and let the lead narrow the comparison by region.",
    test: "Filter to the West, find the largest backlog, then inspect its dispatch note.",
    measure: "Compare time to identify the largest delay and how often the wrong site is chosen.",
    recovery: "Clear search and region filters if the expected facility is missing.",
    action: "Inspect facility", alternative: "A daily email is easier to distribute but a regional lead cannot filter it.",
    records: [source("Late shipments by facility", "Compare sites for the same reporting period.", [
      row("Sacramento", "Most delays were recorded after the afternoon pickup.", "West", 38),
      row("Oakland", "Two outbound loads are waiting for a carrier.", "West", 26),
      row("Portland", "The morning sort is complete.", "West", 12),
      row("Boston", "A replacement truck is due before the next cutoff.", "East", 21),
      row("Newark", "The evening shift has a backlog of priority parcels.", "East", 44),
      row("Buffalo", "One transfer is waiting for a final scan.", "East", 7),
    ], "chart")],
    criteria: ["Filtering updates the chart and available facilities together.", "Changing sort order keeps the same facility selected.", "An empty result offers a way to clear filters."],
  },
  {
    layout: "trend", title: "Track checkout completion", name: "Checkout trends",
    problem: "I need a weekly trend chart showing the percentage of shoppers who finish checkout.",
    audience: "Store manager", goal: "Spot a drop in completed checkouts and decide which week to investigate.",
    change: "Plot each week in order. Keep the underlying counts beside the chart so a small sample is easy to spot.",
    test: "Inspect the lowest week and check how many shoppers started and finished checkout.",
    measure: "Check whether managers identify the same week as they do using the underlying counts.",
    recovery: "Clear the search to restore the full series. Open the data table to verify a point.",
    action: "Inspect week", alternative: "A single monthly rate is easier to share, but can hide a short drop.",
    records: [source("Completed checkouts (%)", "Only count shoppers who started checkout in the same week.", [
      row("May 4", "342 of 450 shoppers finished checkout.", "", 76),
      row("May 11", "395 of 500 shoppers finished checkout.", "", 79),
      row("May 18", "246 of 300 shoppers finished checkout.", "", 82),
      row("May 25", "256 of 400 shoppers finished checkout.", "", 64),
      row("Jun 1", "288 of 400 shoppers finished checkout.", "", 72),
      row("Jun 8", "320 of 400 shoppers finished checkout.", "", 80),
    ], "chart")],
    criteria: ["Weeks stay in chronological order.", "Choosing May 25 shows 64% and the counts behind it.", "The data table lists the same values as the chart."],
  },
];

export function exampleFor(text: string) {
  if (/\b(no|without|do not need|don.t need) (?:a |any |new )*(?:app|software|screen|ui|prototype|dashboard|interface)\b/i.test(text)) return;
  let layout: WorkspaceLayout | undefined;
  if (/\b(tasks?|todos?|to-do|checklist)\b/i.test(text) && /dashboard|progress|task (manager|tracker)|daily tasks/i.test(text)) layout = "tracker";
  else if (/invoice|vendor bills?/i.test(text) && /contract|rate|overcharge|match|reconcil/i.test(text)) layout = "compare";
  else if (/support (inbox|ticket|conversation)|reply to (customers|tickets)|customer (ticket|conversation)/i.test(text)) layout = "inbox";
  else if (/packing supplies|packaging materials/i.test(text) && /cart|order|catalog|shop/i.test(text)) layout = "store";
  else if (/checkout/i.test(text) && /trend|over time|weekly (chart|graph)/i.test(text)) layout = "trend";
  else if (/shipments?|fulfillment/i.test(text) && /analytics|dashboard|chart/i.test(text)) layout = "analytics";
  return workspaceExamples.find(e => e.layout === layout);
}

export function workspaceWorkflow(example: Example) {
  const { title, name, layout, audience, goal, change, test, measure, action, records, recovery, alternative, criteria } = example;
  const screens: WireframeScreen[] = [{
    screenName: name, layout, purpose: test, recovery,
    blocks: [
      { type: "header", label: name, annotation: goal },
      ...records,
      { type: "cta", label: action, annotation: change },
    ],
  }];
  return {
    title, role: audience, change, goal, next: "Open the prototype and try the sample data. " + test,
    alternative, test, measure, criteria, screens, assumption: goal,
    tradeoff: alternative, decision: "Keep the change if people can finish the task unaided and recover from an error.",
    journey: [
      { stageName: "Find the right item", actor: audience, userAction: "Find the information needed to start the task.", friction: "Check what people need to look up in another tool.", uxOpportunity: change, handoff: goal },
      { stageName: "Check the result", actor: audience, userAction: test, friction: "Check whether someone can spot a mistake before moving on.", uxOpportunity: recovery, handoff: criteria[0] },
    ],
  };
}
