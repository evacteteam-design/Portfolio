import type { UXArchitectureResponse } from "@/types/ux-architect";
import { example } from "./sample-brief";

// Illustrations of the same response contract used by generated and imported plans.
export const laptopPlan: UXArchitectureResponse = {
  projectTitle: "Laptops ready on day one",
  platform: "Web SaaS",
  researchNote: "Sample plan. Confirm the handoff with IT and hiring managers.",
  valueProposition: "IT can see who owes an answer before a missing detail delays a new hire’s laptop.",
  decision: {
    problem: "Requests arrive without a start date or laptop choice. A shared email checklist failed because nobody could tell who was following up.",
    objective: "Have laptops ready for new hires without placing an order before a manager approves it.",
    alternative: "Give one coordinator the incomplete requests. That could work for a small team with enough spare capacity.",
    tradeoff: "Changing the existing app costs engineering time. It keeps ownership visible when the person who took the request is away.",
  },
  quickAnswer: {
    answer: "Put the missing detail, its owner and the approval status on each request. IT can then follow up with the right person without another round of email.",
    steps: [
      { title: "Trace a late request", detail: "Ask IT and a hiring manager to reconstruct the last late order and identify where ownership became unclear." },
      { title: "Try the handoff", detail: "Give two IT staff the same incomplete request and compare who they would contact." },
      { title: "Confirm approval rules", detail: "Check which edits invalidate an approval before building the order step." },
    ],
  },
  scope: {
    now: [
      { title: "An owner for missing information", detail: "Show the unresolved detail beside the person who can supply it." },
      { title: "Manager approval", detail: "Ask the assigned manager to approve the completed request before IT records an order." },
      { title: "An order reference", detail: "Give the next IT shift a way to check whether anyone has already placed the order." },
    ],
    later: [{ title: "Automated reminders", detail: "Wait until the team knows whether requests still stall when the owner is visible." }],
    dependencies: ["Confirm who resolves an unassigned request.", "Check how the app verifies manager permissions and which changes require a new approval."],
  },
  validation: {
    assumption: "IT can identify the person responsible without opening a separate email thread.",
    experiment: "Show IT a request missing a laptop choice. Ask who needs to act, whether IT can order and how they know.",
    decision: "If two staff contact different people, revise how the owner is shown before adding reminders.",
  },
  personas: [
    { archetype: "IT coordinator", context: "Reviews equipment requests across shifts.", primaryGoal: "Order the right equipment before the new hire starts.", coreFrustration: "Missing information is scattered across email.", keyBehavior: "Checks an inbox before opening the order system.", techComfort: "Works in the request queue every day." },
    { archetype: "Hiring manager", context: "Confirms equipment and approves the order.", primaryGoal: "Get a new colleague set up on time.", coreFrustration: "Approval requests arrive without enough detail.", keyBehavior: "Checks the equipment choice against the role.", techComfort: "Uses the app occasionally." },
  ],
  journey: [
    { stageName: "Spot a gap", actor: "IT coordinator", userAction: "Reads each email to find incomplete requests.", friction: "A missing laptop choice is easy to miss at shift change.", uxOpportunity: "Filter the queue to requests missing equipment and open one.", handoff: "The queue identifies the hiring manager who owes a choice." },
    { stageName: "Confirm the device", actor: "Hiring manager", userAction: "Replies to IT with a laptop choice.", friction: "The reply can get separated from the request or mistaken for approval.", uxOpportunity: "Choose the laptop on the request and approve that exact configuration.", handoff: "IT sees the approved choice. A later change requires approval again." },
    { stageName: "Record the order", actor: "IT coordinator", userAction: "Places the order and forwards a receipt.", friction: "The next shift can’t tell if the order went through.", uxOpportunity: "Record the supplier reference against the approved request.", handoff: "The next coordinator can see that no further order is needed." },
  ],
  wireframes: [
    {
      screenName: "Find a request", purpose: "Try the request with a missing start date. Then find a request the hiring manager can approve.",
      recovery: "When the start date is unknown, identify who can confirm it and keep the order blocked.",
      confirmation: "Request selected.",
      blocks: [
        { type: "header", label: "IT equipment queue", annotation: "Keep the full queue in one place between shifts." },
        { type: "search", label: "Search requests", annotation: "Look up the request by reference, role or team." },
        { type: "tabs", label: "Filter by status", annotation: "Separate work that needs HR from work a manager can resolve." },
        { type: "list", label: "Laptop requests", annotation: "Give each gap an owner so the next shift knows who to contact.", control: "pick", required: true, items: [
          example("IT-204 · Design", "Starts June 12 · Owner is the hiring manager", "Needs device"),
          example("IT-205 · Operations", "HR to confirm start date", "Needs date", "HR must confirm the start date before the manager can approve IT-205. Pick a request with a known date."),
          example("IT-206 · Finance", "Starts June 18 · Owner is the hiring manager", "Needs device"),
        ] },
        { type: "cta", label: "Review as manager", annotation: "The demo switches roles. In the app only the assigned manager could approve." },
      ],
    },
    {
      screenName: "Manager approval", purpose: "Choose a laptop as the assigned manager. Notice when approval becomes possible.",
      recovery: "Keep the choice if approval fails. Ask for a fresh approval if the choice changes.",
      confirmation: "The manager approved the equipment.",
      blocks: [
        { type: "header", label: "Review equipment", annotation: "Keep the request visible when switching roles." },
        { type: "form", label: "Laptop", control: "choice", required: true, items: [example("Standard 14-inch"), example("Performance 16-inch")], annotation: "Limit the choice to equipment IT can order." },
        { type: "form", label: "I approve this laptop for the selected request", control: "check", required: true, annotation: "Separate choosing a laptop from authorizing the order." },
        { type: "cta", label: "Approve and return to IT", annotation: "Hand the approved request back to IT." },
      ],
    },
    {
      screenName: "Record the order", purpose: "Act as IT. Enter a fictional supplier reference such as PO-4812 and try a failed save.",
      recovery: "If recording fails, keep the reference and retry the save without placing a second order.",
      confirmation: "Order recorded. The next shift can see the supplier reference.",
      blocks: [
        { type: "header", label: "IT order record", annotation: "Show the manager’s approved configuration." },
        { type: "form", label: "Supplier reference", required: true, control: "text", annotation: "Record the existing order so another coordinator won’t duplicate it." },
        { type: "cta", label: "Record order", annotation: "This records a reference. Purchasing stays in the supplier system." },
      ],
    },
  ],
  delivery: {
    stories: [
      { story: "IT can find who owns a missing detail.", criteria: ["Show the missing field and its owner in the queue.", "An unknown start date prevents approval."] },
      { story: "Managers can approve the exact equipment IT will order.", criteria: ["Only the assigned manager can approve a complete request.", "Changing the laptop after approval requires fresh approval."] },
      { story: "IT can record an order once.", criteria: ["Require an approval and a supplier reference.", "Retrying a failed save must not duplicate the order."] },
    ],
    metrics: [{ title: "Ready on day one", detail: "Compare the share of laptops ready on the start date with the previous onboarding cycle." }, { title: "Orders without approval", detail: "Require zero orders without a recorded manager approval. Investigate every exception." }],
    risks: ["An order could be placed outside the app. Reconcile supplier references with approvals."],
  },
};

export const bookingPlan: UXArchitectureResponse = {
  projectTitle: "Book a studio without a clash",
  platform: "Enterprise dashboard",
  valueProposition: "Front desk staff can tell which rooms are held before they promise a slot.",
  researchNote: "Sample plan. Test with staff on overlapping shifts.",
  decision: {
    problem: "Two staff members can promise the same studio because pending bookings are missing from the calendar.",
    objective: "Reduce booking conflicts while staff are helping customers at the desk.",
    alternative: "Put one staff member in charge of bookings. This works when demand is low and only one desk is open.",
    tradeoff: "A visible hold keeps a room unavailable even if the customer walks away. Staff need to know when it expires.",
  },
  quickAnswer: {
    answer: "Show pending holds alongside bookings and check availability again when staff confirm. Both desks can then work from the same schedule.",
    steps: [
      { title: "Trace a conflict", detail: "Ask the two desk staff to show when each of them thought the room was free." },
      { title: "Test one time slot", detail: "Give both desks the same booking request at once." },
      { title: "Agree on hold expiry", detail: "Review how long staff need to confirm availability with a customer." },
    ],
  },
  scope: {
    now: [{ title: "Show held rooms", detail: "Distinguish a temporary hold from an open slot." }, { title: "Recheck on confirmation", detail: "Prevent two desks from reserving the same slot." }],
    later: [{ title: "Waitlists", detail: "Revisit if staff regularly turn customers away while rooms are held." }],
    dependencies: ["Check that the booking system can reject a simultaneous confirmation."],
  },
  validation: {
    assumption: "Staff check a room’s status before promising it.",
    experiment: "Give two receptionists a request for the same studio and time. Ask each to make a reservation.",
    decision: "If both promise the room, review the hold message and the timing of the final check.",
  },
  personas: [{ archetype: "Studio receptionist", context: "Handles bookings in person and over the phone.", primaryGoal: "Offer a free room while the customer waits.", coreFrustration: "A colleague may be booking the same space.", keyBehavior: "Checks a shared calendar.", techComfort: "Uses the calendar throughout each shift." }],
  journey: [
    { stageName: "Check the time", actor: "Receptionist", userAction: "Looks at the daily calendar.", friction: "A hold at the other desk still looks like an open room.", uxOpportunity: "Compare open, held and booked rooms in one list.", handoff: "The receptionist offers a room the customer can actually use." },
    { stageName: "Reserve the room", actor: "Receptionist", userAction: "Types the booking after promising a time.", friction: "The other desk can confirm first.", uxOpportunity: "Check availability again before giving the customer a reference.", handoff: "Both desks see the reservation, or staff can offer an alternative." },
  ],
  wireframes: [
    { screenName: "Availability", purpose: "Try a studio that’s on hold. Then choose an open room for the same hour.", recovery: "Keep unavailable rooms visible and explain when the hold ends.", confirmation: "Studio selected.", blocks: [
      { type: "header", label: "Studio schedule · July 8", annotation: "Keep the day visible across shifts." },
      { type: "chart", label: "Rooms at 2 pm", annotation: "Compare the number of open and unavailable rooms.", items: [example("Open", "2"), example("Held", "1"), example("Booked", "1")] },
      { type: "list", label: "2 pm to 3 pm", control: "pick", required: true, annotation: "Show capacity with availability so a substitute room is easy to find.", items: [
        example("Studio A", "Piano · 4 seats", "Held", "The other desk is holding this room until 1:45 pm. Choose an open room or check back later."),
        example("Studio B", "Piano · 6 seats", "Open"),
        example("Studio C", "Recording booth · 2 seats", "Booked", "Studio C is booked. Select an open room instead."),
        example("Studio D", "Acoustic · 8 seats", "Open"),
      ] },
      { type: "cta", label: "Review booking", annotation: "Confirm the room with the customer before reserving." },
    ] },
    { screenName: "Reservation", purpose: "Enter a group reference, then use the simulated error to check that a failed save keeps your details.", recovery: "If the room is taken, keep the reference and offer other available rooms.", outcome: "booking", confirmation: "Reservation confirmed for July 8 at 2 pm.", blocks: [
      { type: "header", label: "Reserve a studio", annotation: "Repeat the chosen room before committing." },
      { type: "form", label: "Group reference", required: true, control: "text", annotation: "Use an existing group reference without collecting personal details." },
      { type: "cta", label: "Confirm reservation", annotation: "Recheck the room just before saving to prevent a conflict." },
    ] },
  ],
  delivery: {
    stories: [{ story: "Staff can book a free room for the selected hour.", criteria: ["Mark a hold as unavailable at both desks.", "Two simultaneous confirmations for the same room and time yield only one reservation."] }],
    metrics: [{ title: "Conflicting reservations", detail: "Check for overlapping reservations at both desks. There should be zero." }],
    risks: ["Abandoned holds could block rooms. Set an expiry and show it to both desks."],
  },
};
