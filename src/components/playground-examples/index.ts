import type { ComponentName } from "../../lib/component-policy";
import Flights from "./Flights";
import Invoice from "./Invoice";
import Appointments from "./Appointments";
import Workload from "./Workload";
import Access from "./Access";

function choice(component: ComponentName, label: string, reason: string) {
  return {component, label, reason};
}

export const patterns = [
  { name: "Flights", file: "Flights.tsx", Screen: Flights,
    prompt: "Compare one-way fares from Seattle to San Diego. Show how the price changes with the date and group size.",
    choices: [
      choice("AvailabilityCalendar","Flexible dates","Show the fare on each available day so travelers can scan a whole month without repeating their search."),
      choice("SegmentedControl","Comparison range","Switch between a full month and five days without losing the selected departure or passenger count."),
      choice("BarChart","Nearby dates","Put five prices on one scale so the difference between dates is easy to see."),
      choice("QuantityStepper","Passengers","Limit the group to nine and update both the total and potential savings as the group changes."),
      choice("Button","Review flight","Check the date and total together before booking."),
    ] },
  { name:"Invoice review", file:"Invoice.tsx", Screen:Invoice,
    prompt:"Compare a supplier invoice with the contract. Flag overcharges and let me question, hold or approve payment.",
    choices: [
      choice("Badge","Price difference","Show the amount above contract first. Four fixed rows put the two prices side by side without search or pagination."),
      choice("RadioGroup","Payment decision","Keep all three outcomes visible. Holding a payment and contacting the supplier have different consequences."),
      choice("TextArea","Reason","Ask for the question or justification that goes with the decision."),
      choice("Checkbox","Confirmation","Require a fresh confirmation if the decision or note changes."),
    ] },
  { name:"Appointments",file:"Appointments.tsx",Screen:Appointments,
    prompt:"Book a 30-minute consultation. Show which dates and times are available for each visit type.",
    choices:[
      choice("RadioGroup","Visit type","Show all visit types together. Switching type clears the time because availability may differ."),
      choice("AvailabilityCalendar","Open dates","Show how many times are left each day. Closed days can’t be selected."),
      choice("Button","Time slots","Offer available times in a named time zone so people can’t enter a time outside the schedule."),
      choice("TextArea","Notes","Keep extra details optional so they never prevent a booking."),
    ] },
  { name:"Team workload",file:"Workload.tsx",Screen:Workload,
    prompt:"Show unassigned support tickets by day. Help me distribute tickets without overloading a teammate.",
    choices:[
      choice("LineChart","Daily queue","Select the day with the largest backlog, then see how the assignment changes it."),
      choice("SelectField","Team capacity","Show each person’s remaining capacity in the menu. Keep unavailable teammates visible so people know why they can’t select them."),
      choice("QuantityStepper","Ticket count","Stop at the smaller of the queue size and the available capacity."),
      choice("Progress","Coverage","Show how many tickets will still need an owner before assigning work."),
    ] },
  { name:"Access",file:"Access.tsx",Screen:Access,
    prompt:"Help me review access requests, check what each role allows and approve or decline a request.",
    choices:[
      choice("SelectField","Pending requests","Pair each person with the resource they need. Switching requests clears the previous confirmation."),
      choice("RadioGroup","Access level","Start with the requested role. Explain what it allows and block permissions beyond the request."),
      choice("Checkbox","Review","Ask for confirmation again after a role change."),
      choice("Button","Decision","Keep decline available even if the selected role can’t be approved."),
    ] },
];
