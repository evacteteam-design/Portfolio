import type { UXArchitectureResponse } from "@/types/ux-architect";

export function example(label: string, detail = "", status = "", blockedReason = "") {
  return { label, detail, status, blockedReason };
}

export const sampleBrief: UXArchitectureResponse = {
  projectTitle: "Tracking a refund",
  platform: "Mobile app",
  valueProposition: "Help customers check refund progress and report a delay.",
  researchNote: "Sample plan. Verify with customers.",
  decision: {
    problem: "A return receipt confirms the store got the item. Customers still have to call to find out if their money is on the way.",
    objective: "Reduce routine status calls while keeping support easy to reach for late refunds.",
    alternative: "Email customers when the refund is sent. This reaches people who rarely open the app.",
    tradeoff: "The order page stays up to date, but customers have to remember to check it.",
  },
  quickAnswer: {
    answer: "Show refund progress on the original order. Customers can see the bank’s last update and decide whether to wait or ask for help.",
    steps: [
      { title: "Review recent calls", detail: "Ask support to separate routine status questions from reports of late payments." },
      { title: "Trace one refund", detail: "Have the payments team show which events and dates they can confirm." },
      { title: "Try it with one payment method", detail: "Start with card refunds and compare support contacts with similar returns." },
    ],
  },
  scope: {
    now: [
      { title: "Refund status on the order", detail: "Link to it from the receipt so customers can find it without searching their order history." },
      { title: "Last update and expected date", detail: "Show when the bank last confirmed progress. If there’s no estimate, say so." },
      { title: "A way to report delays", detail: "Send the order number and latest update to support so the customer can skip the recap." },
    ],
    later: [
      { title: "Push notifications", detail: "Consider alerts if customers keep reopening the order to check for changes." },
      { title: "Other payment methods", detail: "Start with cards. Add other methods when the team can explain their timing and exceptions." },
    ],
    dependencies: [
      "Confirm which refund events, timestamps and arrival estimates the payment provider returns.",
      "Agree with support on the overdue rule and who handles a missing update.",
      "Check that the signed-in customer owns the order before showing payment details.",
    ],
  },
  validation: {
    assumption: "Customers who see a reliable date will wait until then, but still know how to get help if it passes.",
    experiment: "Show recent shoppers a refund due tomorrow and one overdue by two days. Ask what they’d do next in each case.",
    decision: "If people call for both, ask what’s missing from the update. If they wait on an overdue refund, make the help option clearer before launch.",
  },
  personas: [
    {
      archetype: "Customer waiting for a refund",
      context: "Returned an order and needs the money for another purchase.",
      primaryGoal: "Know when the money should arrive and what to do if it doesn’t.",
      coreFrustration: "A return receipt doesn’t tell them whether the bank has the refund.",
      keyBehavior: "Checks the order and bank account before calling.",
      techComfort: "Can find past orders but may be unfamiliar with bank processing terms.",
    },
    {
      archetype: "Support specialist",
      context: "Handles refund enquiries across several payment methods.",
      primaryGoal: "Resolve late payments without asking customers to repeat details.",
      coreFrustration: "The order record and payment history can disagree.",
      keyBehavior: "Looks up the last event before promising a date.",
      techComfort: "Uses multiple support tools throughout a shift.",
    },
  ],
  journey: [
    { stageName: "Find the return", actor: "Customer", userAction: "Looks through receipts for the item they sent back.", friction: "Two orders look alike. Opening the wrong one sends them back to their inbox.", uxOpportunity: "Match the item and amount on the receipt to a return in the order list.", handoff: "The selected order follows the customer into the refund details." },
    { stageName: "Check the payment", actor: "Customer", userAction: "Checks the bank account after the store marks the return complete.", friction: "The receipt confirms the store got the item. It says nothing about the payment.", uxOpportunity: "Compare the last bank update with the expected arrival date.", handoff: "If the date has passed or is missing, the customer can ask for help." },
    { stageName: "Report a delay", actor: "Customer", userAction: "Calls support and explains the return from the beginning.", friction: "The agent has to ask for details the customer already entered.", uxOpportunity: "Review the order and last known status, add a note if needed and send them together.", handoff: "Support receives the reference and context in a single case." },
    { stageName: "Follow up", actor: "Support specialist", userAction: "Searches the order record while the caller waits.", friction: "If the customer calls back, the next agent repeats the search.", uxOpportunity: "Use the linked order to investigate and reply in the same case.", handoff: "The customer has a case number to use if the payment is still missing." },
  ],
  wireframes: [
    {
      screenName: "Find the order",
      purpose: "Check the trail shoes first. Then go back and try the overdue jacket. When can you report a delay?",
      recovery: "A refund still within the bank’s estimate stays visible. Explain when to check back before offering a delay report.",
      confirmation: "Order selected.",
      blocks: [
        { type: "header", label: "My returns", annotation: "Keep returns with the customer’s order history." },
        { type: "tabs", label: "Refund status", annotation: "Filter by what needs attention." },
        { type: "list", label: "Choose a return", control: "inspect", required: true, annotation: "Show the last verified update so customers can decide whether to wait.", items: [
          example("Canvas jacket", "Order 1048 · $84 · Bank estimate passed 2 days ago", "Overdue"),
          example("Trail shoes", "Order 1032 · $120 · Expected tomorrow", "On time", "The bank expects this refund tomorrow. Check back then or choose another return to report a delay."),
          example("Reading lamp", "Order 1017 · $46 · No bank estimate yet", "No estimate"),
        ] },
        { type: "cta", label: "Check refund", annotation: "Carry the selected return into the payment details." },
      ],
    },
    {
      screenName: "Check progress",
      purpose: "Check which events are confirmed before you contact support.",
      recovery: "If the bank has no estimate, show the last confirmed event and a contact option.",
      confirmation: "Return details attached.",
      blocks: [
        { type: "header", label: "Refund details", annotation: "Keep the order reference visible." },
        { type: "list", label: "Payment history", control: "read", annotation: "Separate the store’s actions from the bank’s confirmation.", items: [
          example("Return accepted", "May 6, 9:20 am", "Store"),
          example("Payment sent to bank", "May 7, 2:05 pm", "Store"),
          example("Deposit unconfirmed", "Last checked May 14, 8:00 am", "Bank"),
        ] },
        { type: "cta", label: "Report a delay", annotation: "Offer help without starting a new search." },
      ],
    },
    {
      screenName: "Report a delay",
      purpose: "Send the order details with a note. Turn on the simulated error to try sending again.",
      recovery: "If sending fails, keep the note and let the customer retry without creating a second case.",
      confirmation: "Support received your report. Your case number is RF-204.",
      blocks: [
        { type: "header", label: "Refund support", annotation: "Show which order the report concerns." },
        { type: "form", label: "Anything else?", control: "note", annotation: "Allow an optional note without requesting bank details." },
        { type: "cta", label: "Send to support", annotation: "Confirm receipt and show the case number." },
      ],
    },
  ],
  delivery: {
    stories: [
      {
        story: "As a customer who returned an item, I want to see when to expect the refund so I can decide whether to wait.",
        criteria: [
          "Opening a returned order shows its last confirmed refund event and update time.",
          "If the provider supplies an estimate, the page labels it as an expected date.",
          "If no estimate exists, the page explains why and offers help without inventing a date.",
        ],
      },
      {
        story: "As a customer whose refund is late, I want to contact support without explaining my order again.",
        criteria: [
          "After the expected date passes, the customer can report a delay from the refund page.",
          "A successful report includes the order reference and displays a case number.",
          "A failed submission keeps the note and allows a retry without a duplicate case.",
        ],
      },
    ],
    risks: [
      "An old update may look current. Show when the provider last confirmed it.",
      "Fewer calls might mean help is harder to find. Check whether overdue cases still reach support.",
    ],
    metrics: [
      { title: "Status inquiries per 100 refunds", detail: "Compare card refunds before and after the trial. Look for fewer status-only contacts." },
      { title: "Time to help for late refunds", detail: "Compare time from the missed date to first support response. Check that it doesn’t increase." },
    ],
  },
};

// A side-by-side planning exercise. Change a single constraint and follow its
// effects through the proposed release, handoff and measures.
export const receiptTrial: UXArchitectureResponse = {
  projectTitle: "Clearer refund emails",
  valueProposition: "Help customers know when to wait and when to contact support.",
  platform: "No new software",
  researchNote: sampleBrief.researchNote,
  decision: {
    problem: sampleBrief.decision.problem,
    objective: sampleBrief.decision.objective,
    alternative: "Send a second email when the store hands the refund to the bank, if that event can be verified.",
    tradeoff: "Support can change the receipt today, but it can’t tell customers where their money is later.",
  },
  quickAnswer: {
    answer: "Rewrite the return email first. Without reliable bank updates, a tracker could show a refund as complete before the money arrives.",
    steps: [
      { title: "Review recent calls", detail: "Separate customers asking what happens next from people who need help with an overdue payment." },
      { title: "Rewrite the receipt", detail: "Use the existing return email. State what the store has confirmed, who handles the next step and when to contact support." },
      { title: "Pilot the wording", detail: "Have one support team use the revised template for card returns and compare similar cases." },
    ],
  },
  scope: {
    now: [
      { title: "Rewrite the existing email", detail: "Describe the return and the refund as two separate events so customers know what has been confirmed." },
      { title: "Agree on a help route", detail: "Tell customers when to reply and give agents a shared rule for escalating unresolved cases." },
    ],
    later: [
      { title: "Live tracking", detail: "Wait until the bank can provide verified payment events and the trial shows demand for updates." },
    ],
    dependencies: [
      "Ask operations to confirm what the return email actually proves.",
      "Agree on a review point and a monitored reply address with support.",
    ],
  },
  validation: {
    assumption: "Clear instructions will answer routine questions even without a payment date.",
    experiment: "Show recent shoppers the revised receipt and ask them to explain where their money is and when they would reply.",
    decision: "If shoppers think the money has arrived, change the first sentence. If they still need a live update, investigate payment data before investing in a tracker.",
  },
  personas: sampleBrief.personas,
  journey: [
    { stageName: "Read the receipt", actor: "Customer", userAction: "Checks the confirmation email for a payment date.", friction: "A return can sound like a completed payment.", uxOpportunity: "Read exactly what the store has confirmed in the first line.", handoff: "The customer can tell whether the store has received the item." },
    { stageName: "Know when to act", actor: "Customer", userAction: "Looks at the bank balance and wonders when to call.", friction: "Nobody can confirm the bank’s deposit date.", uxOpportunity: "Use the email’s review date to decide when to reply.", handoff: "A reply carries the order number back to support." },
    { stageName: "Resolve a delay", actor: "Support specialist", userAction: "Asks the caller to repeat the purchase details.", friction: "Missing order references delay the investigation.", uxOpportunity: "Check the reference in the reply and escalate if the review date has passed.", handoff: "The customer receives a case reference and a time for the next update." },
  ],
  wireframes: [],
  delivery: {
    stories: [{
      story: "As a customer with a return receipt, I want to know what has happened and when I should contact the store.",
      criteria: [
        "The receipt states what the store confirmed and who handles the payment next.",
        "If the bank provides no date, the receipt makes no arrival promise.",
        "Replies reach the support queue with the return reference attached.",
      ],
    }],
    risks: ["Replies could go unanswered. Test the address with a sample return and confirm who owns the queue."],
    metrics: [
      { title: "Status inquiries per 100 returns", detail: "Compare similar returns that received the old and revised emails. Count questions about timing separately from overdue refunds." },
      { title: "Time to first reply", detail: "Compare how long people wait for an agent after replying to the receipt. Investigate any increase." },
    ],
  },
};
