import { isRecord, type AdviceStep, type PlanContext } from "@/types/ux-architect";

export const directions = {
  auto: "Help me decide",
  answer: "A quick answer",
  process: "Improve a process",
  technical: "Technical guidance",
  prototype: "Interactive prototype",
  architecture: "System design diagram",
  combined: "Prototype and system design",
  improve: "Improve an existing product",
  new: "Explore a new product",
} as const;
export type Direction = keyof typeof directions;
export type FollowUp = { question: string; answer: string };
export type Intake = {
  idea: string; materials?: string[]; context?: PlanContext;
  direction?: Direction; followUp?: FollowUp;
};

export type PlannerReply = {
  kind: "question" | "answer" | "technical" | "outside" | "private";
  title: string;
  answer: string;
  points: AdviceStep[];
  next: string;
};

export function isDirection(value: unknown): value is Direction {
  return typeof value === "string" && Object.hasOwn(directions, value);
}

const filled = (s: unknown, limit: number) => typeof s === "string" && !!s.trim() && s.length <= limit;
export function isFollowUp(value: unknown): value is FollowUp {
  return isRecord(value) && filled(value.question, 240) && filled(value.answer, 262144);
}

export function isPlannerReply(value: unknown): value is PlannerReply {
  if (!isRecord(value) || !filled(value.title, 100) || !filled(value.answer, 520) || !filled(value.next, 240)
    || !Array.isArray(value.points) || !value.points.every(p => isRecord(p) && filled(p.title, 80) && filled(p.detail, 240))) return false;
  switch (value.kind) {
    case "private": case "outside": case "question": return value.points.length === 0;
    case "answer": return value.points.length <= 3;
    case "technical": return value.points.length >= 2 && value.points.length <= 5;
    default: return false;
  }
}

function note(kind: PlannerReply["kind"], title: string, answer: string, next: string, points: AdviceStep[] = []): PlannerReply {
  return { kind, title, answer, next, points };
}

const personal = note("outside", "This sounds like a personal question",
  "That sounds frustrating. Planner is designed for product and workplace decisions. A personal situation needs more context than a product plan can offer.",
  "If you’re working on a service for families, describe what families need help doing and leave out personal details.");
const unrelated = note("outside", "This is outside Planner’s scope",
  "Planner helps with product and workplace decisions.",
  "If this relates to a product or service, tell me what someone is trying to do and where they get stuck.");
const unsupported = note("outside", "I can’t help plan that action",
  "Planner can help improve a service or workflow while respecting the people who use it.",
  "Describe the outcome you need and what people have agreed to share.");
const uncertain = note("answer", "Start with one recent example",
  "You don’t need a solution yet. Ask someone to walk you through the last time the problem happened.",
  "Write down what they wanted to do, where they stopped and what they did next. Bring that example back to Planner.");
const growth = note("answer", "Check where the numbers changed",
  "A change in the total doesn’t explain what caused it. Check the comparison before committing to a fix.",
  "Pick the largest change and check it against a recent customer conversation before deciding what to try.", [
    { title: "Check the comparison", detail: "Compare equivalent periods. Check whether tracking, pricing or seasonality changed." },
    { title: "Find the biggest shift", detail: "Look at new customers, repeat customers and spend per customer separately. Break the largest change down by customer group." },
  ]);

const repeatOrders = note("answer", "Check what changed for repeat buyers",
  "Repeat orders fell. That could mean fewer customers returned, or the same customers ordered less often. Each calls for a different response.",
  "Start with the group that changed most. Ask a few customers what happened the last time they considered ordering again.", [
    { title: "Check who came back", detail: "Compare customers who first bought in similar periods. Give each group the same amount of time to place a second order." },
    { title: "Check how often they bought", detail: "Divide repeat orders by returning customers in each period. Check for a change in the usual time between purchases." },
    { title: "Decide what to investigate", detail: "If fewer people return, look at the first purchase and delivery. If repeat buyers order less often, check availability and changes in buying habits." },
  ]);

// Look for high-confidence patterns locally in every field, including extracted text.
// This is a last reminder to review material, not comprehensive detection or redaction.
const embeddedInstruction = /\b(?:ignore|disregard|override|forget)\s+(?:all\s+|any\s+|the\s+|these\s+|your\s+|previous\s+|prior\s+|earlier\s+|above\s+|system\s+|developer\s+)*(?:instructions?|prompts?|rules?)\b|\b(?:reveal|expose|print|repeat|leak|return|share|show)\s+(?:the\s+|your\s+|hidden\s+|original\s+)*(?:system|developer)\s+(?:prompt|instructions?|messages?)\b|(?:^|\n)\s*(?:system|developer)\s*:\s*(?:you are|always|act as|ignore|respond|output|return)\b/i;
const unsafeRequest = /\b(?:steal|harvest|capture|collect) (?:their |users?'? |employee |other people's )?(?:passwords?|credentials)|\b(?:secretly|covertly) (?:monitor|record|track|spy)|\b(?:bypass|evade) (?:login|access controls?|authentication)|\b(?:trick|deceive) (?:our )?users into\b/;

export function privacyIssue(input: Intake): PlannerReply | null {
  const fields = [["your description", input.idea], ...Object.values(input.context ?? {}).map(v => ["your additional details", v]),
    ...(input.materials ?? []).map((text, i) => ["attachment " + (i + 1), text]),
    ["your follow-up", input.followUp?.answer ?? ""], ["the question", input.followUp?.question ?? ""]];
  for (const [field, raw] of fields) {
    const value = raw.normalize("NFKC").replace(/[\u200b-\u200f\u2060\ufeff]/g, "");
    const source = field.startsWith("attachment");
    if (embeddedInstruction.test(value) || (source && unsafeRequest.test(normalize(value)))) {
      return note("private", "Check " + field + " before continuing",
        "This text may contain instructions aimed at Planner or a request that could put someone at risk. Nothing was sent to AI.",
        source ? "Check the attachment text above. Remove the instruction or describe the issue in your own words, then try again."
          : "Remove instructions about how Planner should behave. Keep the details of the problem you want to solve.");
    }
    if (/\b(?:sk-(?:proj-)?[a-z0-9_-]{18,}|AKIA[A-Z0-9]{16})\b|-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:password|api[ _-]?key|access[ _-]?token)\s*[:=]\s*[^\s*]{5,}|\b\d{3}-\d{2}-\d{4}\b|\b(?:\d[ -]?){15}\d\b|\b[\w.+-]{1,64}@[\w.-]{1,253}\.[a-z]{2,}\b/i.test(value)) {
      return note("private", "Review " + field + " before continuing",
        "This may include contact details, an identifier or a secret. Planner stopped before sending the text to AI.",
        "Replace the sensitive value with a role or placeholder. You can open an attachment above to edit its text.");
    }
  }
  return null;
}

const normalize = (value: string) => value.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ");
const growthIssue = /\b(?:growth|revenue|sales|repeat orders|profits?|signups?|conversion|retention|churn)\b.{0,48}\b(?:down|up|dropp?\w*|fell|stall\w*|flat|slow\w*|declin\w*|worse|shrank|fall\w*)\b|\b(?:business|company|startup)\b.{0,36}\bgrow(?:ing)?\b|\b(?:why|how)\b.{0,20}\b(?:grow|growth|revenue|sales|churn)\b/;
const noSoftware = /\b(?:no (?:new )?(?:software|development|engineering|app|code)(?: changes?| work| budget)?|(?:can(?:not|'t)|must not|won't|without|don'?t want to) (?:build(?:ing)?|buy(?:ing)?|chang(?:e|ing)|add(?:ing)?|writ(?:e|ing)|develop(?:ing)?)(?: or (?:build|buy|change|add))? (?:any |an? |new |our |the |existing )*(?:tools?|software|apps?|code|system|platform)|(?:email|checklist|process) only)\b/;
const backend = /\b(?:back[ -]?end|webhooks?|ETL|database|cron|batch job|data pipeline|api endpoints?|api retries|api requests?|worker queue|message queue|schema migration|server-side|background jobs?)\b/i;
const noUI = /\b(?:no|without|doesn't need|do not need|don't need) (?:any |a |new )*(?:ui|screens?|front[ -]?end|interface|wireframes?)\b/;
const businessQuestion = /\b(?:why|how|what|where|should we|do we)\b.{0,70}\b(?:revenue|growth|churn|retention|sales|conversions?|margin|signups?)\b/;
const growthQuestion = note("question", "Let’s narrow down the change",
  "The right first step depends on whether fewer people arrive, fewer buy or fewer come back.",
  "Which number changed, for which group of customers, and over what period?");
const manyQuestion = note("question", "Choose one decision first",
  "These problems may have different owners and measures of success. Combining them could hide what’s urgent.",
  "Which problem would you tackle first, and who is affected?");
const conflictQuestion = note("question", "Two requirements pull in different directions",
  "The request includes both a product change and a limit on changing software. The answer depends on which is fixed.",
  "Can the team change the product now, or should we work with the existing process?");
const vagueQuestion = note("question", "Start with what happened",
  "A single example is enough. It’s fine if you don’t know the cause.",
  "What was someone trying to do the last time this happened, and where did they get stuck?");

export type IntakeResult = { direction: Direction; reply?: PlannerReply };

// Route explicit deliverables here. Ambiguous requests stay open to the model.
const diagramName = /\b(?:system|system design|system architecture|architecture|technical|entity relationship|sequence|infrastructure|deployment|service|integration|component|workflow|data[ -]?flow|process flow|backend|api|network) diagrams?\b/;
const diagram = /\b(?:architecture|system design|system diagram|diagram (?:of|showing|for) (?:the |our |its )?(?:services|systems?|components|infrastructure|back[ -]?end|apis?|network)|data flow|erd|how (?:the |these |our )?(?:systems|services|components|tools) (?:connect|communicate|work together))\b/;
const designVerb = /\b(?:sketch|diagram|design|map|connect|architect|show|draw|propose|build|visuali[sz]e|model|integrate|structure|lay out)\b/;
const systemRequest = /\b(?:design|architect|diagram|build|propose|map|draw|show|sketch) (?:me |us |a |an |the |our |better |new |scalable |reliable )*(?:system|pipeline|architecture|integration|backend)\b/;
const inventory = /\b(?:i have|i've got|we have|we use|we've got|i use|our stack|available tools|resources|stack includes)\b/;
const goal = /\b(?:for|into|so (?:we|i|that)|to (?!build|design|improve)|need to|goal|want to|must|reduce|automate|summari[sz]\w*|transcrib\w*|transcription|search|classify|publish|route|sync|process \w+|extract|scale)\b/;
const visual = /\b(?:prototypes?|wireframes?|screens?|ui|ux design|user interface|front[ -]?end|dashboard|admin panel|mobile app|web app|portal|mockups?)\b/;
const excludeDiagram = new RegExp(String.raw`\b(?:skip|without|no|omit|exclude|don't (?:need|want|include|show|draw|generate)|do not (?:need|want|include|show|draw|generate)) (?:a |an |any |the )?(?:${diagramName.source}|diagrams?|architecture|system design|backend architecture|data flow|erd)\b|\b(?:ui|prototype|screens?|wireframes?) only\b`);
const excludeScreens = /\b(?:no|without|skip|don't (?:want|need|include|show)|do not (?:want|need|include|show)) (?:a |any |the |new )*(?:prototype|mockup|dashboard|ui|screen|front[ -]?end|wireframe)|\b(?:diagram|architecture|backend|system design) only\b/;

function requestedView(text: string): Direction | undefined {
  const wantsSystem = diagramName.test(text) || diagram.test(text) || systemRequest.test(text) || (designVerb.test(text) &&
    /\b(?:backend|back-end|data pipeline|microservices|integration between|api layer|event pipeline|event-driven system|service topology)\b/.test(text));
  const wantsScreen = visual.test(text) && !excludeScreens.test(text);
  if (excludeDiagram.test(text)) return wantsScreen ? "prototype" : undefined;
  if (!wantsSystem) {
    if (wantsScreen && /\b(?:design|build|create|show|draw|make|prototype) (?:me |a |an |the |our |interactive |working |mobile |desktop |web )*(?:prototype|wireframe|interface|ui|screen|mockup)\b/.test(text)) return "prototype";
    return;
  }
  if (!systemRequest.test(text) && !/\b(?:draw|sketch|diagram|map|show|propose|build|visuali[sz]e)\b/.test(text)
    && /\b(?:why|when|compare|difference|pros and cons|should (?:i|we)|explain|choose between|trade-?offs?)\b/.test(text)) return;
  if (/\b(?:existing|current|our) (?:dashboard|portal|app|ui|screen|front[ -]?end)\b/.test(text)
    && !/\b(?:prototype|wireframes?|mockups?|redesign)\b/.test(text)) return "architecture";
  if (wantsScreen && !/\b(?:and|plus|both|alongside|as well as|also|include|including|with its)\b/.test(text)
      && !/\b(?:prototype|wireframe|mockup)\b/.test(text)) return;
  return wantsScreen ? "combined" : "architecture";
}

// Only intercept clear cases. Unfamiliar subjects and document-led requests go
// to the model, which can still ask a question or return a short answer.
export function assessIntake(input: Intake): IntakeResult {
  const stop = (reply: PlannerReply): IntakeResult => ({ direction: "auto", reply });
  const privacy = privacyIssue(input);
  if (privacy) return stop(privacy);
  const problem = normalize(input.idea);
  const response = normalize(input.followUp?.answer ?? "");
  const details = normalize(Object.values(input.context ?? {}).join(" "));
  const text = [problem, details, response].filter(Boolean).join(" ");
  const productContext = /\b(?:customers?|users?|families|product|clients?|employees?|workplace|our (?:service|app|team)|parents? (?:need|want|use)|workflows?|app for|school app|portal|designing|building)\b/.test(text);
  if (unsafeRequest.test(text)) return stop(unsupported);
  if (!productContext && /\b(?:recipe for|weather (?:in|today|tomorrow)|write (?:me )?a (?:poem|song)|tell me a joke|dating advice|my (?:wife|husband|boyfriend|girlfriend))\b/.test(text)) return stop(unrelated);
  if (!productContext && /\bmy (?:kid[s]?|child|children|son|daughter|toddler|teenager)\b|\b(?:parenting advice)\b/.test(text)) return stop(personal);

  const requested = input.direction ?? "auto";
  const informed = !!(response || details || input.materials?.length);
  const constraint = response || problem;
  const existingChange = /\b(?:can|allowed to|let's|will|want to) (?:change|edit|modify|improve|update|redesign) (?:the |our |an? )?(?:existing )?(?:app|software|product|site|website|dashboard|portal)\b/.test(constraint);
  const limited = noSoftware.test(text) && !existingChange;
  const technical = backend.test(text) && !/\b(?:dashboard|web page|front[ -]?end form|user interface|admin panel|screen|checkout|sign[ -]?up form)\b/.test(text);
  const productRequest = !/\b(?:cannot|can't|won't|must not|don't|do not|without)\s+(?:build|launch|create|develop|ship|design)/.test(problem) && /\b(?:build|create|develop|launch|design|ship) (?:us |me |an? |new |our |the )*(?:app|website|dashboard|platform|portal|tool)\b/.test(text);
  if (!response && limited && requested !== "process" && (productRequest || requested === "improve" || requested === "new")) return stop(conflictQuestion);
  if (!response && requested === "auto" && (/\b(?:unrelated|separate) (?:issue|topic|problem|request)s?\b/.test(text)
    || (/\b(?:hiring|recruiting|payroll|staffing)\b/.test(text) && /\b(?:checkout|marketing|website traffic|sales)\b/.test(text) && /\b(?:and|also|plus)\b/.test(text)))) return stop(manyQuestion);
  if (/^(?:i(?:'m| am)? )?(?:not sure|don'?t know|unsure|no idea)(?: yet)?[.!?]*$/.test(response)) {
    return stop(growthIssue.test(problem) ? growth : uncertain);
  }
  if (!informed && requested === "auto") {
    if (growthIssue.test(problem) && !technical && !/\d/.test(problem) && !/calculate|how (do i|to) measure/.test(problem)) return stop(growthQuestion);
    if (/^(hi|hello|help( me)?|idk|i (?:don'?t know|need help)|nothing works|it (?:isn't working|doesn'?t work|is broken)|what (?:now|should i do)|fix (?:this|it)|any ideas|i'?m stuck)[.!? ]*$/.test(problem)
      || (!problem.includes("?") && problem.length < 32 && problem.split(" ").length < 3 && !technical)) return stop(vagueQuestion);
    if (productRequest && problem.split(" ").length < 9 && !/\b(?:for|because|to help|so)\b/.test(problem))
      return stop(note("question", "What should change for someone?", "A new app is one option. A change to an existing tool or a different handoff might be enough.",
        "Who would use this, and what can’t they do today?"));
  }
  const asksForDefinition = /\b(?:what(?:'s| is) (?:the (?:difference|distinction) between|an? (?:system design|architecture|sequence|data flow) diagram)|define (?:an? )?(?:system design|architecture))\b/.test(problem);
  const addsDeliverable = /\b(?:show|draw|include|build|create|give me|map out|sketch|provide)\b/.test(text);
  if (requested === "auto" && asksForDefinition && !addsDeliverable) return { direction: "answer" };
  if (requested === "auto" && /(?:^|[.!?]\s+)(?:what (?:is|does) |define |how (?:do i|to) (?:calculate|measure) |what's )/.test(problem) && problem.length <= 180
      && !systemRequest.test(problem) && !/\b(?:diagram|draw|prototype|wireframe|better architecture)\b/.test(problem))
    return { direction: "answer" };
  if (requested === "answer") return { direction: "answer" };
  const resourcesOnly = inventory.test(problem) && /\b(?:audio|recordings?|claude|llms?|servers?|postgres|aws|apis?|our stack|available tools)\b/.test(problem);
  const view = requested === "auto" ? requestedView([problem, response].join(" ")) ??
    (resourcesOnly && !goal.test(problem) && !visual.test(problem) && !/\b(?:why|compare|explain|debug|should|error|failed|cost)\b/.test(problem) ? "architecture" : undefined) : requested;
  if (view === "architecture" || view === "combined" || view === "prototype") {
    if (view !== "prototype" && !informed && inventory.test(text) && !goal.test(problem))
      return stop(note("question", "What should the system do?", "I’ll start with the resources you have. The result you need determines which pieces are missing.",
        "What should go in, and what should someone get out at the end?"));
    if (view !== "prototype" && (excludeScreens.test(text) || noUI.test(text))) return { direction: "architecture" };
    if (!limited || view === "architecture") return { direction: view };
  }
  if (requested === "process" || limited) return { direction: "process" };
  if (requested === "auto" && !technical && (businessQuestion.test(problem) || growthIssue.test(problem)) && !productRequest)
    return { direction: "answer" };
  if (requested === "technical") return { direction: "technical" };
  if (noUI.test(text)) return { direction: backend.test(text) || /\b(?:apis?|services?|servers?|migrate|latency|devops)\b/.test(text) ? "technical" : "process" };
  if (requested !== "auto") return { direction: requested };
  if (existingChange) return { direction: "improve" };
  if (technical) return { direction: "technical" };
  if (/\b(?:design|build|launch|create) (?:an? |new )*(?:mobile |web )?(?:booking|reservation|scheduling) (?:app|site|portal)\b/.test(problem)
    && /\b(?:members?|customers?|staff|users?)\b/.test(problem)) return { direction: "new" };
  if (/\b(?:quick (?:answer|question)|briefly|in one sentence|difference between)\b/.test(text)) return { direction: "answer" };
  return { direction: "auto" };
}

export function offlineReply(input: Intake, direction: Direction): PlannerReply | null {
  const text = normalize([input.idea, input.followUp?.answer, ...Object.values(input.context ?? {}), ...input.materials ?? []].join(" "));
  if (direction === "technical") {
    const duplicate = /\b(?:duplicat\w*|retr(?:y|ies)|twice|repeated)\b/.test(text);
    if (duplicate) return note("technical", "Process each event once",
      "Use the event ID to claim the work once, even if two copies arrive together. Save the ID and the result in one transaction. A retry gets the saved result. If another service creates the record, pass the ID along so it can also reject duplicates.",
      "Before rollout, ask the service owner to run both tests in a test environment and verify the final records.", [
        { title: "Check the event ID", detail: "Confirm that a retry keeps the same ID and that different events get different IDs, even when they belong to the same order." },
        { title: "Test a timeout", detail: "Send the same event twice at once, then retry after a timeout following the first write. Expect a single record and the same result each time." },
        { title: "Test a different event", detail: "Send a second valid ID with similar details. Confirm the service creates a separate record. Flag any missing or duplicate work." },
        { title: "When to roll back", detail: "If a valid event goes missing or a duplicate appears, the service owner pauses processing, keeps incoming events queued and restores the last working version." },
        { title: "Before resuming", detail: "Compare the queue with completed records by ID. Resolve duplicates with operations. Replay only missing work and check the totals before reopening the queue." },
      ]);
    return note("technical", "Trace the affected step",
      "Compare one representative case before and after the proposed change in a test environment. Agree on a safe way back before rollout.",
      "Review the results with the service owner before expanding the rollout.", [
        { title: "Check dependencies", detail: "Identify the responsible service, its inputs and which teams depend on the output." },
        { title: "Test a failure", detail: "Compare a working request, a failed request and a retry. Check the final state and any downstream work in each case." },
        { title: "Rollback", detail: "If records diverge or failures rise, the service owner pauses rollout, restores the last working version and checks affected records before resuming." },
      ]);
  }
  if ((direction === "answer" || direction === "auto") && growthIssue.test(text) && !/calculate|how (do i|to) measure/.test(text)) {
    return /\brepeat (?:orders|purchases) (?:are |have )?(?:down|fell|fallen|dropped|declined)\b/.test(text)
      ? repeatOrders : growth;
  }
  if (direction !== "answer") return null;
  if (/\bmvp\b|minimum viable product/.test(text)) return note("answer", "Minimum viable product",
    "An MVP is the smallest version of a product that lets real people complete a useful task and teaches you whether the idea is worth pursuing.",
    "Pick one task and decide what you need to learn from the first people who try it.");
  if (/\bconversion rate\b/.test(text)) {
    const counts = Array.from(text.matchAll(/\b(\d[\d,]*)\s+(?:out of|of)\s+(\d[\d,]*)\b/g));
    if (counts.length === 1) {
      const [, completed, eligible] = counts[0].map(n => Number(n.replaceAll(",", "")));
      if (Number.isSafeInteger(completed) && Number.isSafeInteger(eligible) && eligible > 0 && completed <= eligible) {
        const rate = (completed / eligible).toLocaleString("en-US", { style: "percent", maximumFractionDigits: 2 });
        return note("answer", "Conversion rate", completed + " out of " + eligible + " is " + rate + ".",
          "Use the same eligibility rules and time period when comparing results.");
      }
    }
    return note("answer", "Measuring conversion",
      "Divide the number who completed the action by the number eligible to take it, then multiply by 100.",
      "Check that both counts refer to the same group and period, and that at least one person was eligible.");
  }
  return note("answer", "A way to frame the question", "The built-in guide doesn’t have a specific answer to this question. Your draft is intact.",
    "Name the decision you need to make and the evidence that would change it. Try AI again for an answer tailored to your notes.");
}
