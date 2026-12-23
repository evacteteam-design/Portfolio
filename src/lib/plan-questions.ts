import { recordingProblem } from "./system-guide";
import type { PlanContext } from "@/types/ux-architect";

export const problemExamples = [
  { label: "Refunds", idea: "Customers keep calling support because they can’t tell when their refund will arrive." },
  { label: "Approvals", idea: "Purchase requests sit in email for days and nobody knows who needs to approve them next." },
  { label: "Onboarding", idea: "New customers leave halfway through account setup and our team has to follow up by phone." },
  { label: "Operations", idea: "Our dispatchers copy delivery updates between spreadsheets and sometimes miss a late shipment." },
  { label: "System design", idea: recordingProblem },
];

// Tailor the questions locally so completing a draft costs no requests.
export function planQuestions(text: string, direction = "auto"): Record<keyof PlanContext, string> {
  if (["combined", "architecture", "technical"].includes(direction) || /architecture|system design|design a system|data flow|backend|deployment|webhook/i.test(text)) return {
    audience: "Who uses the result or runs the system?",
    today: "Which tools, data sources and limits should the design work with?",
    success: "What should happen from start to finish, even if a step fails?",
  };
  if (/refund|reimburs|chargeback/i.test(text)) return {
    audience: "Who needs an update about the refund?",
    today: "How do they check the payment today?",
    success: "What would tell you the refund process is working better?",
  };
  if (/approv|sign[- ]?off|permission/i.test(text)) return {
    audience: "Who requests approval and who can give it?",
    today: "Where do requests get held up today?",
    success: "What would a better approval process change for your team?",
  };
  if (/onboard|sign[- ]?up|account setup|registr/i.test(text)) return {
    audience: "Who is getting started?",
    today: "Where do people stop or ask for help?",
    success: "What should someone be able to do after setup?",
  };
  if (/spreadsheet|manual|handoff|dispatch/i.test(text)) return {
    audience: "Who does the work and who relies on it?",
    today: "Which step takes the most effort or causes errors?",
    success: "How would you know the work got easier?",
  };
  return {
    audience: "Who runs into this problem?",
    today: "How do they handle it today?",
    success: "What change would tell you this worked?",
  };
}
