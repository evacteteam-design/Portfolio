import { example } from "./sample-brief";
import { exampleFor, workspaceWorkflow } from "./workspace-examples";
import type { WireframeScreen } from "@/types/ux-architect";

// Hand-authored examples for the local guide. Only use these when the input
// describes the matching task. The interactive renderer also accepts AI plans.
const requestScreens: WireframeScreen[] = [
  {
    screenName: "Purchase requests", purpose: "Filter the list to Equipment. Open the request and check who reviews it.",
    recovery: "Clear the filter if the request is missing. Opening a request does not change its approval.",
    blocks: [
      { type: "header", label: "Purchase requests", annotation: "Keep the existing task list." },
      { type: "search", label: "Find a request", annotation: "The current query stays in place while a buyer reads details." },
      { type: "list", label: "Requests", control: "inspect", required: true, annotation: "Read the request without approving it.", items: [
        example("Request A", "Office supplies", "In review"),
        example("Request B", "Equipment", "In review"),
        example("Request C", "Shipping labels", "In review"),
      ] },
      { type: "cta", label: "Open request", annotation: "Keep the selected row and filters." },
    ],
  },
  {
    screenName: "Request details", purpose: "Check the reviewer and return to the same filtered row.",
    recovery: "If you can’t see the reviewer, ask the request coordinator. Keep restricted details private.",
    outcome: "return-to-list",
    blocks: [
      { type: "header", label: "Request details", annotation: "Keep the request identifier in sight." },
      { type: "list", label: "Approval details", control: "read", annotation: "Only show information permitted for this buyer.", items: [
        example("Next reviewer", "Purchasing team"),
        example("Access", "View only"),
      ] },
      { type: "cta", label: "Return to list", annotation: "Restore the filter, selection and keyboard focus." },
    ],
  },
];

const studioScreens: WireframeScreen[] = [
  {
    screenName: "Choose a studio", purpose: "Select the room you want to book.",
    recovery: "If the preferred studio is unavailable, offer another room.",
    blocks: [
      { type: "header", label: "Recording studios", annotation: "Start with the space the member needs." },
      { type: "list", label: "Studio", control: "pick", required: true, annotation: "Choose one room for this reservation.",
        items: [example("Studio A", "Vocals"), example("Studio B", "Instruments"), example("Studio C", "Full band")] },
      { type: "cta", label: "Choose a time", annotation: "Carry the selected room forward." },
    ],
  },
  {
    screenName: "Choose a time", purpose: "Pick a date and time. Try the booking conflict to see how a second choice works.",
    recovery: "If someone else takes the slot, keep the studio and date and show the remaining times.",
    outcome: "booking", confirmation: "Booking confirmed.",
    blocks: [
      { type: "header", label: "Choose a time", annotation: "Keep the studio visible during checkout." },
      { type: "calendar", label: "Date", required: true, annotation: "Pick the date first." },
      { type: "list", label: "Available times", control: "pick", required: true, annotation: "Only one member can reserve a slot.",
        items: [example("10:00", "One hour", "Available"), example("14:00", "One hour", "Available"), example("16:00", "One hour", "Available")] },
      { type: "cta", label: "Confirm booking", annotation: "Check availability before showing a booking reference." },
    ],
  },
];

export function guideWorkflow(problem: string, secondReview: boolean) {
  const exampleMatch = exampleFor(problem);
  if (exampleMatch && !secondReview) return workspaceWorkflow(exampleMatch);
  if (/\b(?:buyers?|purchas\w*|procurement)\b/i.test(problem) && /\b(?:list|row|filter\w*|lose (?:my|their) place)\b/i.test(problem)
    && /\b(?:owner|approv\w*|reviewer)\b/i.test(problem)) return {
    title: "Keep the buyer’s place", role: "Buyer",
    change: "Keep the filters and selected row while a buyer checks the approval owner. Returning to the list should put focus back on that request.",
    goal: "Check who needs to approve a request and continue from the same row.",
    next: "Watch one buyer open a request and come back. Note which filters or selections they have to reapply.",
    alternative: "Show the next reviewer in a column if buyers need to compare several owners at once.",
    test: "Filter the list, open a request and return. Verify the search, selection and keyboard focus are intact.",
    measure: "Compare how often buyers have to search twice. Check that no viewing or approval permissions changed.",
    criteria: ["Returning restores the same filters and selected row, including keyboard focus.", "Viewing an owner never grants approval rights. A restricted owner stays hidden."],
    assumption: "Buyers have to repeat a search because opening a request clears the list.",
    tradeoff: "Keeping the list state saves a second search. Permissions and reviewer names can change, so check them again when a request opens.",
    decision: "Proceed if buyers return to the right request without repeating the search and can only see reviewers they’re allowed to see.",
    journey: [
      { stageName: "Find a request", actor: "Buyer", userAction: "Filter the requests and open one to see who needs to act.", friction: "The buyer may have already narrowed a long list to a handful of requests.", uxOpportunity: "Remember the filters, selected request and scroll position.", handoff: "Check access before showing the current reviewer." },
      { stageName: "Check the reviewer", actor: "Buyer", userAction: "Read who reviews the request next, then return to the list.", friction: "A reset sends the buyer back to the beginning.", uxOpportunity: "Return focus to the same row. If it moved, keep the filters and explain what changed.", handoff: "The buyer can open the next request. The approval stays with the reviewer." },
    ],
    screens: secondReview ? requestScreens.map(screen => ({
      ...screen, blocks: screen.blocks.map(block => block.control === "read"
        ? { ...block, items: [...block.items!, example("Review requirement", "Two-person review")] } : block),
    })) : requestScreens,
  };
  if (/\bstudios?\b/i.test(problem) && /book|reserv/i.test(problem) && /time|slot|double|availability|conflict/i.test(problem)) return {
    title: "Reserve a studio", role: "Studio member",
    change: "Keep one shared schedule. Check availability again at confirmation so two people can’t book the same room and time.",
    goal: "Reserve a room and time with a clear confirmation or an available alternative.",
    next: "Ask members and staff to walk through the last booking conflict and identify where availability went out of date.",
    alternative: "Try a staff-managed calendar first if customers are comfortable waiting for confirmation.",
    test: "Have two members select the same room and time. Only one should get a reference. The other should be able to choose an alternative.",
    measure: "Count conflicting confirmations and unfinished bookings after a slot is lost. Stop if two confirmations share a slot.",
    criteria: ["One room and time can receive only one booking. Successful bookings show a reference.", "If another member takes the time, keep the studio and date and offer the remaining slots."],
    assumption: "Members and staff can see the same time as open while a booking is in progress.",
    tradeoff: "Checking again at confirmation avoids locking a room while someone decides. A member may still lose the time and need another choice.",
    decision: "Stop if a slot gets two references. Otherwise, check that a member who loses the time can finish without starting over.",
    journey: [
      { stageName: "Pick a room and time", actor: "Studio member", userAction: "Choose the studio, date and an open time.", friction: "Another person could be choosing the same time.", uxOpportunity: "Show which times are free for this studio on the selected date.", handoff: "Keep the studio and date while the member checks the time." },
      { stageName: "Confirm the reservation", actor: "Studio member", userAction: "Confirm the booking and look for a reference.", friction: "The last available time may have been taken.", uxOpportunity: "Reserve the slot in one step. If it is taken, show alternatives for the same date.", handoff: "Staff can look up a successful reservation by its reference." },
    ],
    screens: studioScreens,
  };
}
