import type { Choice, Visit } from "./journey";

type Feedback = { title: string; body: string };
type Scenario = {
  project: string;
  slug: string;
  question: string;
  context: string;
  options: readonly [string, string];
  pick: Choice;
  prompt: Feedback;
  reveal: Feedback;
  match: Feedback;
  alternative: Feedback;
};

const trips: Scenario = {
  project: "United Airlines · CCS+ Trade Center",
  slug: "ccs-trade-center",
  question: "Where should trip details open?",
  context: "You’re a pilot comparing layovers and return times for two trips to Denver.",
  options: ["Separate page", "In the list"],
  pick: 1,
  prompt: {
    title: "You’ve checked Trip A. Now you need Trip B.",
    body: "A full page gives each trip more room. An expanded row keeps the list in view. Which would you choose?",
  },
  reveal: {
    title: "I kept the details in the list.",
    body: "Pilots lost their place after leaving the list. I let them expand one trip and keep the others in view.",
  },
  match: {
    title: "The next trip was one tap away.",
    body: "The old board took pilots away from the list. I let them check the layover and return time without losing their place.",
  },
  alternative: {
    title: "A full page made comparison harder.",
    body: "It gave the schedule more room, but pilots had to find their place again. I let them expand each trip right in the list.",
  },
};

const invoice: Scenario = {
  project: "Axiom CI · Borouge International",
  slug: "axiom-ci",
  question: "Which view should open first?",
  context:
    "Axiom CI turns PDF invoices into a table so finance teams can check each charge against the contract.",
  options: ["Side by side", "Full width"],
  pick: 0,
  prompt: {
    title: "Scan the list, then check the $200 charge.",
    body: "On a laptop, full width shows each item’s status. Side by side keeps the original invoice in view.",
  },
  reveal: {
    title: "I opened the bill beside the table.",
    body: "I wanted reviewers to catch a misread charge at a glance. They can expand the table to see more columns.",
  },
  match: {
    title: "Both amounts stay in sight.",
    body: "Reviewers can verify the $200 without switching screens. When they need more columns, they can expand the table.",
  },
  alternative: {
    title: "Full width makes status easier to scan.",
    body: "That’s why I made the table expandable. I chose side by side first so reviewers could catch a misread amount right away.",
  },
};

export function decisionFor({ shot, selected, revealed }: Pick<Visit, "shot" | "selected" | "revealed">) {
  const project = shot === 1 ? trips : invoice;
  const feedback = !revealed
    ? project.prompt
    : selected === null
      ? project.reveal
      : selected === project.pick
        ? project.match
        : project.alternative;
  return { project, feedback };
}
