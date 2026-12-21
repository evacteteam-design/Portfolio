import type { UXArchitectureResponse } from "@/types/ux-architect";

export const sampleBrief: UXArchitectureResponse = {
  projectTitle: "Tracking a refund",
  platform: "Mobile app",
  valueProposition: "Let customers check where their money is and when to ask for help.",
  researchNote: "Illustrative plan. Check these assumptions with customers and support staff.",
  decision: {
    problem: "Customers get a return receipt, then hear nothing. They call support to find out whether their refund has even started.",
    objective: "Reduce avoidable calls while making it easy to reach a person when a payment is overdue.",
    alternative: "Send an email at each milestone. That reaches people who rarely open the app and could be quicker to try.",
    tradeoff: "An order page gives customers one current answer even if they lose an email. If the payments team can’t supply reliable updates, start with clearer receipts instead.",
  },
  quickAnswer: {
    answer: "Add refund progress to the order customers already know. Show the last confirmed update, an expected date when available and a way to report a delay.",
    steps: [
      { title: "Check the reason for the calls", detail: "Ask support to separate status questions from reports of genuinely late payments." },
      { title: "Trace one refund", detail: "Have the payments team show which events and dates they can confirm." },
      { title: "Try it with one payment method", detail: "Start with card refunds and compare support contacts with similar returns." },
    ],
  },
  scope: {
    now: [
      { title: "Refund status on the order", detail: "Customers can start with their existing receipt or order history." },
      { title: "Last update and expected date", detail: "Show the source and time of the latest confirmed event. Explain when an estimate is unavailable." },
      { title: "Help with a delay", detail: "Pass the order reference and last known status to support so customers don’t have to repeat themselves." },
    ],
    later: [
      { title: "Push notifications", detail: "Wait until we know how often customers come back just to check for changes." },
      { title: "Other payment methods", detail: "Add them once the team can explain the timing and exceptions for each one." },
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
    { stageName: "Find the return", userAction: "Opens the order from a receipt.", emotionalState: "Unsure", friction: "Several purchases look alike.", uxOpportunity: "Show the returned item and date together." },
    { stageName: "Read the update", userAction: "Checks whether the money has been sent.", emotionalState: "Cautious", friction: "A completed return can look like a completed payment.", uxOpportunity: "Separate the return date from the date the refund was sent." },
    { stageName: "Decide whether to wait", userAction: "Compares the expected date with today.", emotionalState: "Concerned", friction: "A missing estimate leaves the customer guessing.", uxOpportunity: "Explain what’s known and when to check again." },
    { stageName: "Report a delay", userAction: "Requests help with an overdue refund.", emotionalState: "Looking for reassurance", friction: "Repeating the order history wastes time.", uxOpportunity: "Include the order reference and confirm receipt." },
  ],
  wireframes: [
    {
      screenName: "Find the order",
      purpose: "Recognize the right purchase and open its refund.",
      recovery: "If the receipt link has expired, offer sign-in and show recent returns.",
      blocks: [
        { type: "header", label: "My orders", annotation: "Keep returns with the customer’s order history." },
        { type: "tabs", label: "All orders · Returns", annotation: "Narrow the list to recent returns." },
        { type: "list", label: "Returned items", annotation: "Show item, order reference and date together." },
        { type: "cta", label: "Track refund", annotation: "Open the refund for the selected order." },
      ],
    },
    {
      screenName: "Check progress",
      purpose: "See the latest confirmed status and decide whether to wait.",
      recovery: "If the bank has no estimate, show the last confirmed event and a contact option.",
      blocks: [
        { type: "header", label: "Refund details", annotation: "Keep the order reference visible." },
        { type: "hero", label: "Refund sent to your bank", annotation: "Explain where the money is and show the estimated date when known." },
        { type: "list", label: "Refund history", annotation: "Show each confirmed milestone with its timestamp." },
        { type: "cta", label: "Report a delay", annotation: "Offer help when the expected date has passed." },
      ],
    },
    {
      screenName: "Report a delay",
      purpose: "Get help without re-entering the order details.",
      recovery: "If sending fails, keep the note and let the customer retry without creating a second case.",
      blocks: [
        { type: "header", label: "Refund support", annotation: "Show which order the report concerns." },
        { type: "list", label: "Details we’ll send", annotation: "Review the latest status and reference." },
        { type: "form", label: "Anything else?", annotation: "Allow an optional note without requesting bank details." },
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
  projectTitle: "A clearer refund receipt",
  valueProposition: "Tell customers what happens next without promising a date the bank hasn’t confirmed.",
  platform: "No new software",
  researchNote: sampleBrief.researchNote,
  decision: {
    problem: sampleBrief.decision.problem,
    objective: sampleBrief.decision.objective,
    alternative: "Build a live refund tracker. It would help customers check progress whenever they want, if we had a reliable payment feed.",
    tradeoff: "A receipt can explain the process today, but it can’t show live progress. Revisit tracking when the payments team can verify each update.",
  },
  quickAnswer: {
    answer: "Test a clearer receipt before building a tracker. With no reliable updates from the bank, a live status could give customers false reassurance.",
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
    { stageName: "Read the receipt", userAction: "Checks what the store confirmed.", emotionalState: "Uncertain", friction: "A return can sound like a completed payment.", uxOpportunity: "Name the exact event in the first line." },
    { stageName: "Know when to act", userAction: "Looks for the next step.", emotionalState: "Cautious", friction: "There’s no verified bank date.", uxOpportunity: "Give a point to check back without promising payment." },
    { stageName: "Ask for help", userAction: "Replies to the receipt if the refund is still missing.", emotionalState: "Concerned", friction: "Starting over slows the inquiry.", uxOpportunity: "Keep the order reference in the reply." },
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
