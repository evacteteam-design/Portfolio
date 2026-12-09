/** The topics that make up the portfolio's story, with the short notes the island panels and skill stars draw their words from. */
export interface Topic {
  id: string;
  label: string;
  tagline: string;
}

export const TOPICS: Topic[] = [
  { id: "career-hub", label: "Career Overview", tagline: "12+ years" },
  { id: "systems-hub", label: "Design Systems", tagline: "Tokens + components" },
  { id: "ai-hub", label: "AI & Product Craft", tagline: "AI-assisted design" },
  { id: "axiom-hub", label: "Axiom CI", tagline: "Contract review" },
  { id: "faang-hub", label: "How Akhil Works", tagline: "Across teams" },
  { id: "fun-hub", label: "Just For Fun", tagline: "Play + practice" },
  { id: "united", label: "United Airlines", tagline: "Flight operations" },
  { id: "quest", label: "Quest Diagnostics", tagline: "Aspect Dialer" },
  { id: "ato", label: "Australian Tax Office", tagline: "myTax" },
  { id: "education", label: "Education & Certification", tagline: "University" },
  { id: "dhs-system", label: "DHS Design System", tagline: "60+ components" },
  { id: "component-libs", label: "My open component library", tagline: "30 catalog entries" },
  { id: "accessibility", label: "Accessibility Testing", tagline: "WCAG 2.2 AA" },
  { id: "mcp-figma", label: "AI-assisted Workflow", tagline: "MCP + Figma" },
  { id: "ux-architect", label: "UX Architect App", tagline: "Idea to UX brief" },
  { id: "research", label: "Research & Validation", tagline: "Interviews + testing" },
  { id: "borouge-ops", label: "Warehouse Operations", tagline: "Borouge" },
  { id: "axiom-review", label: "Axiom Review Design", tagline: "Review queues" },
  { id: "design-code", label: "Design + Engineering", tagline: "React + TypeScript" },
  { id: "stories", label: "Requirements & Stories", tagline: "Ready for dev" },
  { id: "after-hours", label: "That firepit used to be scenery", tagline: "After-hours game development" },
];

export const TOPIC_BY_ID: Record<string, Topic> = Object.fromEntries(TOPICS.map((topic) => [topic.id, topic]));

export const TOPIC_NOTES: Record<string, { reply: string }> = {
  "career-hub": { reply: "I'm Akhil, a design engineer and senior product designer. In 12+ years, I've designed screens for people filing a tax return, trading a flight and running a warehouse. I like staying with a problem from the first interview to the working front end." },
  "systems-hub": { reply: "At United, four application teams needed the same controls to behave the same way. I built an Angular design system with shared tokens and component variants. Reports of inconsistent UI fell 25%." },
  "ai-hub": { reply: "I built UX Architect to turn a blank page into something a team can question. I use AI to draft a journey, not to decide who the audience is. Those are hypotheses to test with people." },
  "axiom-hub": { reply: "On Axiom CI, a full-stack developer and I are building a tool for checking invoices against contracts. I design and build the front end. A reviewer can see what the AI flagged and read the evidence before making a call." },
  "faang-hub": { reply: "At Borouge I brought 15+ stakeholders from four departments together to map the same warehouse workflow. Drawing the decisions in order gave us something concrete to disagree about, then build together." },
  "fun-hub": { reply: "When I play, I notice the tiny cues: a path that catches my eye, a companion that turns toward me, a sound that tells me a move landed. Building this island lets me try those ideas from the other side of the controller." },
  united: { reply: "At United Airlines I redesigned trip trading for 10,000+ pilots. Keeping trip details beside the schedule meant pilots could compare their options without losing their place. Pilot feedback suggested that evaluating a trip was about 65% faster; it wasn't a timed benchmark." },
  quest: { reply: "At Quest Diagnostics I led the 14-month move of the Aspect Dialer from VB6 to React and Material UI. We tested the new call flow with the people who used it on shift. Operational efficiency rose 30% and user satisfaction rose 25%." },
  ato: { reply: "I designed myTax and redesigned the Australian Taxation Office website, part of a service reaching 14+ million taxpayers. I also ran field research with 200+ people for the Centrelink Express Plus app." },
  education: { reply: "I studied computer science and engineering at JNTU, then earned my master's in computer science at Edith Cowan University in Perth. I'm also a Salesforce Certified Platform User Experience Designer." },
  "dhs-system": { reply: "I led the DHS Design System rollout across Centrelink: 60+ components, accessibility guidelines and a way for teams to agree on changes. A fix to a shared control could reach more people than a fix to a single screen." },
  "component-libs": { reply: "The controls in this portfolio come from my open React and TypeScript library. Its 30 catalog entries pair live examples with code you can copy. Try a different theme: the same tokens carry through buttons, fields and dialogs." },
  accessibility: { reply: "A passing scan doesn't tell me where focus lands when a dialog closes. I pair Axe, WAVE and Lighthouse with keyboard testing and screen readers: JAWS, NVDA and VoiceOver. I test against WCAG 2.2 AA and Section 508." },
  "mcp-figma": { reply: "At United I connected AI agents to Figma through MCP. Instead of waiting days to sync design changes with development, the team could work from the same details in hours." },
  "ux-architect": { reply: "Give UX Architect an idea and it drafts audience hypotheses, a user journey and wireframe blueprints. I built the input flow, structured output and export so you can take the draft away, edit it and test it." },
  research: { reply: "At Quest I tested prototypes with 40+ call-center agents and clinical users. Watching them work showed us where a call stalled. After we revised the flow, task completion rose 30% and user errors fell 25%." },
  "borouge-ops": { reply: "At Borouge I mapped 50+ warehouse states across three distribution centers and built React components for 12+ dashboard views. Operators could see what needed their attention next. Decision time dropped 40%." },
  "axiom-review": { reply: "In Axiom CI, a flagged invoice isn't a verdict. I put the contract evidence next to the discrepancy so a reviewer can check the source, see who owns the decision and decide what happens next." },
  "design-code": { reply: "I build the front end in React, TypeScript and Angular. Taking a design into code lets me try the things a still mockup can't show: an empty result, a live update or the path back after an error." },
  stories: { reply: "I write user stories in Azure DevOps and GitHub. I split a workflow into steps a team can test and write down what happens on success, on failure and when someone uses only a keyboard." },
  "after-hours": { reply: "In my free time, I tinker with little game interactions. The firepit on the cottage deck started as decoration. Now you can put it out and watch the warm light disappear from the chairs. I like making small things worth stopping for." },
};
