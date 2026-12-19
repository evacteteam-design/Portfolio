/** The topics that make up the portfolio's story, with the short notes the island panels and skill stars draw their words from. */
export interface Topic {
  id: string;
  label: string;
  tagline: string;
}

export const TOPICS: Topic[] = [
  { id: "career-hub", label: "What I design", tagline: "12+ years in enterprise UX" },
  { id: "systems-hub", label: "Design Systems", tagline: "Tokens + components" },
  { id: "ai-hub", label: "AI & Product Craft", tagline: "AI-assisted design" },
  { id: "axiom-hub", label: "Axiom CI", tagline: "Contract review" },
  { id: "faang-hub", label: "How Akhil Works", tagline: "Across teams" },
  { id: "fun-hub", label: "Just For Fun", tagline: "Play + practice" },
  { id: "united", label: "United Airlines", tagline: "Flight operations" },
  { id: "quest", label: "Quest Diagnostics", tagline: "Aspect Dialer" },
  { id: "ato", label: "Australian Tax Office", tagline: "myTax" },
  { id: "education", label: "My background", tagline: "Computer science and UX" },
  { id: "dhs-system", label: "DHS Design System", tagline: "60+ components" },
  { id: "component-libs", label: "One library, many themes", tagline: "React and TypeScript" },
  { id: "accessibility", label: "Accessibility Testing", tagline: "WCAG 2.2 AA" },
  { id: "mcp-figma", label: "Connecting design and engineering", tagline: "Figma and MCP" },
  { id: "ux-architect", label: "What I built", tagline: "UX Architect" },
  { id: "research", label: "Research & Validation", tagline: "Interviews + testing" },
  { id: "borouge-ops", label: "Warehouse Operations", tagline: "Borouge" },
  { id: "axiom-review", label: "Axiom Review Design", tagline: "Review queues" },
  { id: "design-code", label: "Design + Engineering", tagline: "React + TypeScript" },
  { id: "stories", label: "Requirements & Stories", tagline: "Ready for dev" },
  { id: "after-hours", label: "That firepit used to be scenery", tagline: "After-hours game development" },
];

export const TOPIC_BY_ID: Record<string, Topic> = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic]));

export const TOPIC_NOTES: Record<string, { reply: string }> = {
  "career-hub": { reply: "I’m a senior product designer who also builds interfaces. I’ve worked on everything from tax returns to flight schedules. I like to follow a problem from the first interview through to the moment someone uses the finished product." },
  "systems-hub": { reply: "At United, four application teams needed the same controls to behave the same way. I built an Angular design system with shared tokens and component variants. Reports of inconsistent UI fell 25%." },
  "ai-hub": { reply: "I built UX Architect to turn a blank page into something a team can question. I use AI to draft a journey, not to decide who the audience is. Those are hypotheses to test with people." },
  "axiom-hub": { reply: "On Axiom CI, a full-stack developer and I are building a tool for checking invoices against contracts. I design and build the front end. A reviewer can see what the AI flagged and read the evidence before making a call." },
  "faang-hub": { reply: "At Borouge I brought 15+ stakeholders from four departments together to map the same warehouse workflow. Drawing the decisions in order gave us something concrete to disagree about, then build together." },
  "fun-hub": { reply: "I wanted you to discover my work at your own pace. The bookshelf holds my case studies, the wall map traces my career, and each star in the telescope tells a small story about how I design." },
  united: { reply: "At United, opening a trip took pilots away from the list. I kept the details on the board. Pilot feedback suggested about 65% less time to evaluate a trip. We didn’t time the task in a controlled study." },
  quest: { reply: "I led the 14-month redesign of the Aspect Dialer as we moved from VB6 to React and Material UI. We tested the call flow with the people who used it on shift." },
  ato: { reply: "I designed myTax and redesigned the Australian Taxation Office website for a service reaching over 14 million taxpayers. At Centrelink, I conducted field research with more than 200 people for Express Plus." },
  education: { reply: "I studied computer science and engineering at JNTU, then earned my master's in computer science at Edith Cowan University in Perth. I'm also a Salesforce Certified Platform User Experience Designer." },
  "dhs-system": { reply: "I led the rollout of more than 60 components across Centrelink. I paired accessibility guidelines with a process for reviewing changes so teams could share fixes across services." },
  "component-libs": { reply: "I built the component library behind this portfolio. Try sorting the table or opening a dialog with your keyboard. Each example includes the code I used to build it." },
  accessibility: { reply: "I check focus order and listen to what JAWS, NVDA and VoiceOver announce. I pair those checks with automated scans to catch problems like a dialog that leaves keyboard users stranded when it closes." },
  "mcp-figma": { reply: "At United, I connected AI agents to Figma through the Model Context Protocol. Design changes that took days to communicate to developers could reach them in hours." },
  "ux-architect": { reply: "I built the brief form, the structure of the plan and the export. Enter an idea to get a proposed audience, a user journey and wireframe outlines you can edit and test." },
  research: { reply: "At Quest, I tested prototypes with more than 40 call center agents and clinical users. Watching where they paused helped us revise the call flow. Task completion rose 30% and errors fell 25%." },
  "borouge-ops": { reply: "Across three Borouge distribution centers, I mapped more than 50 warehouse states. I designed dashboard views to show which changes needed attention. Operators’ decision time fell 40%." },
  "axiom-review": { reply: "In Axiom CI, a flagged invoice isn't a verdict. I put the contract evidence next to the discrepancy so a reviewer can check the source, see who owns the decision and decide what happens next." },
  "design-code": { reply: "I build the front end in React, TypeScript and Angular. Taking a design into code lets me try the things a still mockup can't show: an empty result, a live update or the path back after an error." },
  stories: { reply: "I write user stories in Azure DevOps and GitHub. I split a workflow into steps a team can test and write down what happens on success, on failure and when someone uses only a keyboard." },
  "after-hours": { reply: "Try putting out the fire on the cottage deck. The chairs lose their warm glow along with the flames. That little change tells you what your action did without putting another message on the screen." },
};
