export interface Answer {
  reply: string;
  highlight_stars: string[];
  primary_star: string | null;
  intent: string;
}

export type BuildingKind =
  | "townhall"
  | "campus"
  | "tower"
  | "lab"
  | "civic"
  | "modules"
  | "shop"
  | "lighthouse"
  | "observatory"
  | "workshop"
  | "library"
  | "warehouse"
  | "arcade"
  | "gym"
  | "cottage";

export interface Topic {
  id: string;
  label: string;
  parent: string | null;
  q: string;
  keywords: string[];
  hue: number;
  building: BuildingKind;
  /** Short line shown under the label on the building sign. */
  tagline: string;
}

export const LEGACY_IDS: Record<string, string> = {
  origin: "education",
  "generative-ui": "research",
  "priority-strip": "axiom-review",
  metrics: "stories",
  "gaming-pc": "gaming",
};

export const TOPICS: Topic[] = [
  { id: "career-hub", label: "Career Overview", parent: null, q: "Give me a brief overview of Akhil's experience.", keywords: ["career", "experience", "twelve years", "12 years"], hue: 48, building: "townhall", tagline: "12+ years" },
  { id: "systems-hub", label: "Design Systems", parent: null, q: "How does Akhil approach design systems?", keywords: ["design system", "design systems"], hue: 270, building: "modules", tagline: "Tokens + components" },
  { id: "ai-hub", label: "AI & Product Craft", parent: null, q: "How does Akhil approach AI-assisted product design?", keywords: ["ai", "llm", "llms"], hue: 190, building: "observatory", tagline: "AI-assisted design" },
  { id: "axiom-hub", label: "Axiom CI", parent: null, q: "What is Axiom CI?", keywords: ["axiom", "axiom ci"], hue: 325, building: "tower", tagline: "Contract review" },
  { id: "faang-hub", label: "How Akhil Works", parent: null, q: "How does Akhil collaborate across teams?", keywords: ["collaborate", "collaborative", "working style"], hue: 140, building: "workshop", tagline: "Across teams" },
  { id: "fun-hub", label: "Just For Fun", parent: null, q: "What does Akhil do for fun outside of design and coding?", keywords: ["for fun", "outside of work", "hobby", "hobbies"], hue: 12, building: "arcade", tagline: "Play + practice" },
  { id: "united", label: "United Airlines", parent: "career-hub", q: "What did Akhil work on at United Airlines?", keywords: ["united", "pilot", "crew", "airline"], hue: 48, building: "tower", tagline: "Flight operations" },
  { id: "quest", label: "Quest Diagnostics", parent: "career-hub", q: "What did Akhil do at Quest Diagnostics?", keywords: ["quest", "vb6", "dialer", "migration"], hue: 48, building: "lab", tagline: "Aspect Dialer" },
  { id: "ato", label: "Australian Tax Office", parent: "career-hub", q: "What public services did Akhil work on?", keywords: ["tax", "ato", "mytax", "taxpayer"], hue: 48, building: "civic", tagline: "myTax" },
  { id: "education", label: "Education & Certification", parent: "career-hub", q: "What are Akhil's education and certification?", keywords: ["education", "master", "edith", "jntu", "certified"], hue: 48, building: "campus", tagline: "University" },
  { id: "dhs-system", label: "DHS Design System", parent: "systems-hub", q: "What was Akhil's work on the DHS Design System?", keywords: ["dhs", "centrelink", "components", "agencies"], hue: 270, building: "modules", tagline: "60+ components" },
  { id: "component-libs", label: "Portfolio Design System", parent: "systems-hub", q: "What design system did Akhil build for his portfolio?", keywords: ["portfolio", "thirty", "components", "variants"], hue: 270, building: "shop", tagline: "30 components" },
  { id: "accessibility", label: "Accessibility Testing", parent: "systems-hub", q: "How does Akhil test accessibility?", keywords: ["accessibility", "wcag", "508", "keyboard", "nvda", "jaws"], hue: 270, building: "lighthouse", tagline: "WCAG 2.2 AA" },
  { id: "mcp-figma", label: "AI-assisted Workflow", parent: "ai-hub", q: "How does Akhil explore AI-assisted design workflows?", keywords: ["mcp", "figma", "structured outputs", "handoff"], hue: 190, building: "workshop", tagline: "MCP + Figma" },
  { id: "ux-architect", label: "UX Architect App", parent: "ai-hub", q: "What is the UX Architect tool Akhil built?", keywords: ["ux architect", "wireframe", "openai", "structured"], hue: 190, building: "shop", tagline: "Idea to UX brief" },
  { id: "research", label: "Research & Validation", parent: "ai-hub", q: "How does Akhil use research to validate designs?", keywords: ["research", "interviews", "usability", "co-design"], hue: 190, building: "library", tagline: "Interviews + testing" },
  { id: "borouge-ops", label: "Warehouse Operations", parent: "axiom-hub", q: "What did Akhil design for Borouge's warehouse operations?", keywords: ["borouge", "warehouse", "distribution", "latency"], hue: 325, building: "warehouse", tagline: "Borouge" },
  { id: "axiom-review", label: "Axiom Review Design", parent: "axiom-hub", q: "How did Akhil design the Axiom CI review workflow?", keywords: ["review queues", "axiom", "evidence", "ownership"], hue: 325, building: "lab", tagline: "Review queues" },
  { id: "design-code", label: "Design + Engineering", parent: "faang-hub", q: "How does Akhil bridge UX design and engineering?", keywords: ["front-end", "typescript", "angular", "engineering"], hue: 140, building: "workshop", tagline: "React + TypeScript" },
  { id: "stories", label: "Requirements & Stories", parent: "faang-hub", q: "How does Akhil prepare requirements for developers?", keywords: ["user stories", "acceptance criteria", "azure devops", "requirements"], hue: 140, building: "library", tagline: "Ready for dev" },
  { id: "gaming", label: "Gaming & Game Ideas", parent: "fun-hub", q: "What games and game ideas does Akhil enjoy?", keywords: ["aion", "ranger", "gaming", "wildkeep"], hue: 12, building: "arcade", tagline: "Aion 2 + Wildkeep" },
  { id: "game-ideas-gym", label: "Strength & Fitness", parent: "fun-hub", q: "What does Akhil enjoy about fitness?", keywords: ["pantry", "gym", "strength", "fitness"], hue: 12, building: "gym", tagline: "Home gym" },
];

export const TOPIC_BY_ID: Record<string, Topic> = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic]));

export const TOPIC_NOTES: Record<string, { intent: string; reply: string }> = {
  "career-hub": { intent: "career", reply: "Akhil is a senior UX designer and accessibility requirements specialist with over twelve years of experience across aviation, healthcare, government and industrial software. He connects user research, interaction design, accessibility and developer-ready requirements." },
  "systems-hub": { intent: "design_systems", reply: "Akhil uses design tokens, reusable components and governance to help teams build consistent interfaces. His experience spans enterprise systems and a design system he built for this portfolio." },
  "ai-hub": { intent: "ai_mcp", reply: "Akhil explores AI-assisted product design and prototyping, including his UX Architect tool. His focus is making complex workflows useful and understandable to people." },
  "axiom-hub": { intent: "axiom_ci", reply: "Axiom CI is a design for reviewing contract and invoice discrepancies. Akhil shaped the workflow so reviewers can examine evidence and uncertainty before deciding what to do." },
  "faang-hub": { intent: "career", reply: "Akhil works across design, product, engineering and QA to clarify complex workflows before implementation. He turns those conversations into interaction details, requirements and testable stories." },
  "fun-hub": { intent: "fun", reply: "Away from work, Akhil enjoys gaming, imagining new game ideas and strength training. There is room for a little play in this village too!" },
  united: { intent: "career", reply: "At United Airlines, Akhil designed and documented flight-operations workflows for more than ten thousand pilots and crew. He also supported accessible interaction design and handoffs to Angular teams." },
  quest: { intent: "career", reply: "At Quest Diagnostics, Akhil led UX for a fourteen-month migration of the Aspect Dialer from VB6 to React and Material UI. The work contributed to a thirty percent improvement in operational efficiency and a twenty-five percent increase in user satisfaction." },
  ato: { intent: "career", reply: "Akhil worked on Australian public services including myTax and the ATO website, serving more than fourteen million taxpayers. His work also included case-management and audit tools." },
  education: { intent: "career", reply: "Akhil has a master's degree in computer science from Edith Cowan University and a bachelor's in computer science and engineering from JNTU. He is also a Salesforce Certified Platform User Experience Designer." },
  "dhs-system": { intent: "design_systems", reply: "Akhil helped govern the DHS Design System for Centrelink platforms, with more than sixty reusable components and accessibility guidelines used across agency teams." },
  "component-libs": { intent: "design_systems", reply: "For his portfolio, Akhil built a thirty-component design system connecting design tokens, variants, documentation and front-end implementation." },
  accessibility: { intent: "design_systems", reply: "Akhil pairs automated checks with manual keyboard and screen-reader testing. His toolkit includes Axe, WAVE, Lighthouse, JAWS, NVDA and VoiceOver, with WCAG 2.2 AA and Section 508 as key standards." },
  "mcp-figma": { intent: "ai_mcp", reply: "Akhil explores AI-assisted workflows using MCP, Figma and structured outputs to support prototyping and design handoff." },
  "ux-architect": { intent: "ai_mcp", reply: "UX Architect turns a product idea into audience hypotheses, a user journey and wireframe blueprints. Akhil built it as an interactive AI-assisted planning tool." },
  research: { intent: "career", reply: "Akhil uses interviews, co-design, card sorting and usability testing to understand how people work. At Quest, he researched with more than forty agents and clinical users." },
  "borouge-ops": { intent: "career", reply: "At Borouge International, Akhil mapped more than fifty warehouse system states across three distribution centers. The work contributed to a forty percent reduction in operator decision latency." },
  "axiom-review": { intent: "axiom_ci", reply: "In Axiom CI, Akhil designed separate review queues with shared evidence, status and ownership patterns. The design keeps human review and the supporting context visible." },
  "design-code": { intent: "career", reply: "Akhil bridges UX and engineering by translating wireframes and interaction states into developer-ready requirements. His front-end experience includes React, TypeScript and working knowledge of Angular." },
  stories: { intent: "career", reply: "Akhil writes and refines user stories in Azure DevOps and GitHub, splitting oversized work into independently testable pieces. He documents interaction states, acceptance criteria and accessibility needs for handoff." },
  gaming: { intent: "fun", reply: "Akhil plays Aion 2 as a Ranger and likes imagining game concepts, including a creature sanctuary called Wildkeep." },
  "game-ideas-gym": { intent: "fun", reply: "Akhil enjoys strength training at his home gym and has explored a fitness game concept called Pantry Quest." },
};

const escapeRegExp = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export const keywordRegExp = (list: string[]) =>
  new RegExp("(?:^|[^a-z0-9])(?:" + list.map(escapeRegExp).join("|") + ")(?![a-z0-9])", "i");

interface Rule {
  k: string[];
  id: string;
  reply?: string;
  re: RegExp;
}

const rule = (k: string[], id: string, reply?: string): Rule => ({ k, id, reply, re: keywordRegExp(k) });

const FB: Rule[] = [
  rule(["united", "airline", "pilot", "crew"], "united"),
  rule(["quest", "vb6", "dialer", "migration"], "quest"),
  rule(["systech"], "career-hub", "At Systech, Akhil collaborated with engineering and QA on component behavior, accessibility basics and release readiness. The redesign contributed to lower churn and higher satisfaction."),
  rule(["orange digital", "optus", "telstra", "ebay"], "career-hub", "At Orange Digital, Akhil built reusable design systems and style guides for agency teams while delivering product design across enterprise clients."),
  rule(["mytax", "tax office", "ato", "taxpayer"], "ato"),
  rule(["education", "degree", "university", "master", "masters", "bachelor", "certification", "salesforce certified", "did he study", "does he study", "studied", "school", "college", "graduate", "alma mater"], "education"),
  rule(["dhs", "centrelink", "sixty components"], "dhs-system"),
  rule(["portfolio design system", "portfolio components", "component library", "thirty components"], "component-libs"),
  rule(["accessibility", "wcag", "section 508", "screen reader", "keyboard", "nvda", "jaws", "voiceover", "ada"], "accessibility"),
  rule(["mcp", "figma", "design handoff", "structured outputs"], "mcp-figma"),
  rule(["ux architect", "wireframe blueprints", "product planning"], "ux-architect"),
  rule(["user research", "research", "interviews", "usability testing", "co-design", "card sorting"], "research"),
  rule(["borouge", "warehouse", "distribution", "operator", "fifty states"], "borouge-ops"),
  rule(["axiom review", "review queues", "priority strip", "evidence", "uncertainty"], "axiom-review"),
  rule(["axiom", "contract review", "invoice review"], "axiom-hub"),
  rule(["design and code", "design engineering", "frontend", "front end", "front-end", "angular", "react", "typescript"], "design-code"),
  rule(["user stories", "user story", "acceptance criteria", "azure devops", "backlog", "ticket", "requirements"], "stories"),
  rule(["design system", "design systems", "design tokens", "governance", "components"], "systems-hub"),
  rule(["ai", "artificial intelligence", "llm", "prototype", "prototyping"], "ai-hub"),
  rule(["collaboration", "collaborate", "working style", "stakeholders", "teamwork"], "faang-hub"),
  rule(["aion", "ranger", "gaming", "game", "games", "wildkeep"], "gaming"),
  rule(["gym", "strength training", "workout", "fitness", "pantry quest"], "game-ideas-gym"),
  rule(["hobbies", "hobby", "fun", "outside work", "outside of work", "interests"], "fun-hub"),
  rule(["who", "introduce", "background", "summary", "career", "experience", "skills", "big tech"], "career-hub"),
];

const ans = (reply: string, intent: string, stars?: string[]): Answer => ({
  reply,
  highlight_stars: stars ?? [],
  primary_star: stars ? stars[0] : null,
  intent,
});

const FB_NONE = ans("That one is not in my notes. I can tell you about Akhil's experience, accessibility work, design systems, AI projects or hobbies, or you can contact him through the portfolio.", "unknown");
const detailsAnswer = ans("You can email Akhil at akhil.vang@gmail.com or call him at +1 (341) 345-7337. He is also on LinkedIn at linkedin.com/in/akvanga, and the Contact Akhil link opens the contact section of this site.", "hiring_fit");
const contactAnswer = ans("Akhil is open to full-time and contract opportunities. The best way to start a conversation is to email him at akhil.vang@gmail.com or call +1 (341) 345-7337.", "hiring_fit");
const locationAnswer = ans("Akhil is based near Sacramento, California, and is open to full-time and contract opportunities. For remote, hybrid or relocation details, email him at akhil.vang@gmail.com.", "hiring_fit");
const privateAnswer = ans("I cannot share Akhil's home address or other private details. For anything else, please contact him directly.", "off_limits");
const salaryAnswer = ans("I cannot speak for Akhil about salary or compensation. Please contact him directly at akhil.vang@gmail.com to discuss it.", "off_limits");
const resumeAnswer = ans("I do not have a resume file to share, but Akhil can send one. Email him at akhil.vang@gmail.com or find him on LinkedIn at linkedin.com/in/akvanga.", "hiring_fit");
const overviewAnswer = ans("Akhil is a senior UX designer and accessibility requirements specialist with over twelve years of experience across aviation, healthcare, government and industrial software. He connects research, interaction design, accessibility and developer-ready requirements.", "career", ["career-hub"]);
const skillsAnswer = ans("Akhil's strengths are accessibility, design systems, interaction design, UX research and developer-ready requirements, plus AI-assisted prototyping. He designs in Figma and works with React, TypeScript and Angular.", "career", ["career-hub", "accessibility", "systems-hub"]);
const projectsAnswer = ans("Highlights include flight-operations workflows at United Airlines, the Aspect Dialer migration at Quest Diagnostics, Australian tax services, the DHS Design System, warehouse operations at Borouge, and his own UX Architect and Axiom CI projects. Ask about any of them for more.", "career", ["united", "quest", "ato"]);
const employersAnswer = ans("Akhil has worked with United Airlines, Quest Diagnostics, Borouge International, Systech, Orange Digital and Australian government services including the ATO and Centrelink. Ask about any of them for details.", "career", ["united", "quest", "ato"]);
const fullFormAnswer = ans("Pip stands for Personal Intelligence Probe. I am a small space probe who guides visitors through Akhil's portfolio.", "unknown");
const toolsAnswer = ans("Akhil designs in Figma and works with React, TypeScript and Angular on the front end. For accessibility he uses Axe, WAVE, Lighthouse, JAWS, NVDA and VoiceOver, and he writes requirements in Azure DevOps and GitHub.", "career", ["design-code", "accessibility"]);
const pipAnswer = ans("I am Pip, short for Personal Intelligence Probe, a small space probe who guides visitors through Akhil's portfolio. Ask me about his work, experience or interests, or fly to a labeled building and I will tell you more.", "unknown");
const pipAiAnswer = ans("I am Pip, a scripted portfolio guide. I match your questions to built-in notes rather than generating answers with an AI model.", "unknown");
const pipCreatorAnswer = ans("Pip was created for Akhil Vanga's portfolio. I don't have details about everyone involved in making it.", "unknown");
const worldAnswer = ans("This is Pip's interactive 3D world, a playful way to explore Akhil's portfolio. Fly low over the painted planet to visit labeled buildings for each topic, meet the constellation creatures and ask me questions about Akhil in the chat.", "unknown");
const flightAnswer = ans("On mobile, press and hold the sky to fly and pinch to zoom. On desktop, use WASD or the arrow keys, or hold the sky; hold Shift to boost and scroll to zoom. Tap or click a building label to explore its topic.", "unknown");
const zoomAnswer = ans("Pinch to zoom on mobile, or scroll on desktop. You can also use the zoom buttons; on a keyboard, use +, - or 0 to reset.", "unknown");
const buildingsAnswer = ans("Each labeled building is a topic about Akhil. Tap or click its label to ask about it, or fly close and press E to discover it. The star above each building lights up once you have visited.", "unknown");
const creaturesAnswer = ans("The glowing constellation creatures are inspired by the twelve zodiac signs. They drift above the planet, so look around to find all twelve.", "unknown");
const questAccessibilityAnswer = ans(TOPIC_NOTES.quest.reply + " For accessibility in general, " + TOPIC_NOTES.accessibility.reply + " My notes do not specify which methods Akhil used at Quest.", "career", ["quest", "accessibility"]);
const siteAnswer = ans("This is Akhil Vanga's UX design portfolio. Use the navigation for his work, design system and UX Architect, or explore the village here with me.", "unknown");
export const GREET = ans("Hi there! I am Pip. Ask me about Akhil's work, accessibility, design systems or hobbies, or fly to any labeled building.", "unknown");
const THANKS = ans("You are welcome! Ask me anything else about Akhil whenever you like.", "unknown");
const BYE = ans("Safe travels, and thanks for visiting. You can reach Akhil through the Contact Akhil link any time.", "unknown");
const HOWARE = ans("I am doing great, flying over the village. What would you like to know about Akhil?", "unknown");

type Pair = [RegExp, Answer];
const pairs = (list: [string[], Answer][]): Pair[] => list.map(([k, a]) => [keywordRegExp(k), a]);

/* Checked in order, before the topic notes. */
const STRONG = pairs([
  [["resume", "cv", "curriculum vitae"], resumeAnswer],
  [["email", "e-mail", "phone", "call him", "mobile", "linkedin", "social media", "contact", "reach him", "reach out", "reach akhil", "get in touch"], detailsAnswer],
  [["where is he", "where does he live", "where is akhil", "where does akhil live", "where are you based", "located", "location", "based in", "based near", "sacramento", "california", "time zone", "timezone", "remote", "remotely", "hybrid", "relocate", "relocation", "relocating", "on-site", "onsite", "work from home"], locationAnswer],
  [["available", "availability", "hire", "hiring", "full-time", "full time", "contract work", "open to work", "looking for work", "freelance"], contactAnswer],
  [["what tools", "which tools", "tools does", "tech stack", "toolkit", "software does"], toolsAnswer],
  [["stand for", "full form", "short for", "pip mean", "meaning of pip", "pip stands"], fullFormAnswer],
  [["who made pip", "who created pip", "who built pip", "who made this game", "who created this game", "who built this game"], pipCreatorAnswer],
  [["are you ai", "are you an ai", "are you a bot", "are you human", "are you real"], pipAiAnswer],
  [["how do i zoom", "how to zoom", "how can i zoom", "zoom in", "zoom out"], zoomAnswer],
  [["how do i play", "how to play", "how can i play", "how do i fly", "how to fly", "how can i fly", "how do i move", "how to move"], flightAnswer],
  [["what are the buildings", "what are these buildings", "what are the labels", "how do i discover topics", "how to discover topics", "how do i find topics", "how to find topics", "what are the stars", "what are these stars"], buildingsAnswer],
  [["what are the creatures", "what are these creatures", "zodiac creatures", "constellation creatures"], creaturesAnswer],
  [["this game", "the game", "this world", "the world", "this universe", "the universe", "pip world", "pip universe", "pip's universe", "pip’s universe", "pip's world", "pip’s world", "pip game", "pip's game", "pip’s game"], worldAnswer],
  [["what is pip", "who is pip", "what does pip do", "who are you", "what are you", "about yourself", "about you", "your name", "what can you do", "what can i ask you", "how do you work"], pipAnswer],
  [["this site", "this page", "this website", "this portfolio", "what is this", "portfolio about"], siteAnswer],
]);

/* Broad overview questions: used only when no specific topic matched, so "what did he work on at Quest" still goes to Quest. */
const SOFT = pairs([
  [["what does akhil do", "what does he do", "what do you do for work", "what is his job", "his job", "his profession", "what is his role", "tell me about akhil", "tell me about him", "about akhil", "about him"], overviewAnswer],
  [["his skills", "skills does", "key skills", "top skills", "strengths", "expertise", "good at", "specialty", "specialties"], skillsAnswer],
  [["what projects", "which projects", "his projects", "projects has", "projects have", "projects did", "case studies", "case study", "past work", "previous work", "recent work", "what has he worked on", "what has akhil worked on", "portfolio projects"], projectsAnswer],
  [["where has he worked", "where did he work", "where does he work", "where has akhil worked", "where did akhil work", "where does akhil work", "employers", "companies", "previous roles", "work history", "work experience", "employment", "career history"], employersAnswer],
]);

/* Only used when no topic matches, and only for short messages. */
const WEAK = pairs([
  [["hi", "hello", "hey", "hiya", "howdy", "greetings", "good morning", "good afternoon", "good evening", "hola", "yo", "sup"], GREET],
  [["how are you", "how is it going", "how are things"], HOWARE],
  [["thanks", "thank you", "thx", "cheers", "appreciate"], THANKS],
  [["bye", "goodbye", "see you", "good night", "later"], BYE],
  [["joke", "funny"], ans("Why did the designer bring a ladder? To reach the high-fidelity prototype. I am better with questions about Akhil, so ask away.", "unknown")],
  [["favorite color", "favourite color", "weather"], ans("I like the pink of a good sunset, and the weather up here is mostly puffy clouds. Ask me about Akhil's work and I will fly you to the right building.", "unknown")],
]);

const SELF = /\b(akhil|he|him|his|you|pip)\b/i;
const AION = keywordRegExp(["aion", "wildkeep", "pantry quest"]);

export function localAnswer(input: string): Answer {
  const q = input
    .replace(/\bwhat['’]?s\b/gi, "what is")
    .replace(/\bwho['’]?s\b/gi, "who is")
    .replace(/\baccesibility\b/gi, "accessibility");
  if (keywordRegExp(["salary", "pay rate", "compensation"]).test(q)) return salaryAnswer;
  if (keywordRegExp(["home address", "street address"]).test(q)) return privateAnswer;
  const exact = TOPICS.find((topic) => topic.q.toLowerCase() === q.trim().toLowerCase());
  if (!exact && keywordRegExp(["quest"]).test(q) && keywordRegExp(["accessibility", "accessible", "wcag"]).test(q)) return questAccessibilityAnswer;
  if (!exact) {
    for (const [re, a] of STRONG) {
      if (re.test(q) && !((a === worldAnswer || a === flightAnswer || a === pipCreatorAnswer) && AION.test(q))) return a;
    }
  }
  let id: string | null = exact ? exact.id : null;
  let reply: string | undefined;
  if (!id) {
    // The broad overview rules only apply when nothing more specific matches.
    const generic = (r: Rule) => r.id === "fun-hub" || (r.id === "career-hub" && !r.reply);
    for (const pass of [false, true]) {
      let score = 0;
      if (pass) {
        const soft = SOFT.find(([re]) => re.test(q));
        if (soft) return soft[1];
      }
      for (const r of FB) {
        if (generic(r) !== pass) continue;
        let s = 0;
        for (const w of r.k) {
          if (w === "who" && !SELF.test(q)) continue;
          if (keywordRegExp([w]).test(q)) s += w.length;
        }
        if (s > score) {
          score = s;
          id = r.id;
          reply = r.reply;
        }
      }
      if (id) break;
    }
  }
  if (!id) {
    if (q.trim().split(/\s+/).length <= 6) for (const [re, a] of WEAK) if (re.test(q)) return a;
    return FB_NONE;
  }
  const note = TOPIC_NOTES[id];
  return { reply: reply ?? note.reply, highlight_stars: [id], primary_star: id, intent: note.intent };
}

/** Topic ids that a reply mentions, used to light the matching buildings when the answer is not topic-specific. */
export function topicsMentionedIn(text: string, question: string): string[] {
  return topicFractions(text, question).map((item) => item.id);
}

/** Where in the reply (0..1) each mentioned topic first appears, so buildings can light as Pip says their name. */
export function topicFractions(text: string, question: string): { id: string; f: number }[] {
  const hits: { id: string; f: number }[] = [];
  for (const topic of TOPICS) {
    const at = text.search(keywordRegExp(topic.keywords));
    if (at >= 0) hits.push({ id: topic.id, f: at / Math.max(1, text.length) });
  }
  if (!hits.length) {
    const match = TOPICS.find((topic) => keywordRegExp(topic.keywords).test(question));
    if (match) hits.push({ id: match.id, f: 0 });
  }
  return hits.sort((a, b) => a.f - b.f);
}

/** The buildings Pip should visit and light up for an answer, in order. Small talk and refusals visit nothing. */
export function routeForAnswer(answer: Answer, text: string, question: string): { id: string; f: number }[] {
  if (answer.intent === "off_limits") return [];
  if (answer.highlight_stars.length) {
    const ids = [...new Set([answer.primary_star, ...answer.highlight_stars].filter((id): id is string => !!id))];
    return ids.slice(0, 5).map((id, i) => ({ id, f: ids.length > 1 ? (i / ids.length) * 0.6 : 0 }));
  }
  if (answer.intent === "unknown") return [];
  return topicFractions(text, question).slice(0, 5);
}
