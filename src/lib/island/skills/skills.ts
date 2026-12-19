export interface Skill { id: string; name: string; note: string }
export interface SkillGroup {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  skills: Skill[];
  link?: { label: string; href: string };
}

function stars(entries: [string, string][]): Skill[] {
  return entries.map(([name, note]) => ({ id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""), name, note }));
}

export const SKILL_GROUPS: SkillGroup[] = [
  { id: "research", name: "Product & UX Design", shortName: "UX", tagline: "From the first interview to a working prototype", skills: stars([
    ["Product Design", "I start with the decision someone needs to make. At United, that meant seeing whether a trip fit a pilot's schedule before making a trade."],
    ["UI/UX Design", "On the trade board I kept the schedule and trip details together, so opening a detail didn't cost the pilot their place."],
    ["User Research", "For the Centrelink Express Plus redesign, I ran field research with more than 200 people."],
    ["Contextual Interviews", "I ask someone to walk me through their last real task. Where did they pause, open a second tool or ask a colleague for help?"],
    ["Co-Design", "When I map a workflow with the people who use it, I ask them to move the steps around and show me where the proposed sequence breaks down."],
    ["Card Sorting", "I ask people to group related tasks and name each group. If their labels differ from ours, that’s a good place to test the navigation."],
    ["Usability Testing", "At Quest I tested prototypes with more than 40 call-center agents and clinical users before the new dialer went into use."],
    ["Wireframing", "For an invoice review, I start by placing the charge, the source clause and the decision on one wireframe. I check what the reviewer can see without scrolling."],
    ["Mockups", "I use realistic rows and long labels to test visual hierarchy. Can a reviewer spot the one unmatched charge in a page of invoices?"],
    ["Prototyping", "A prototype lets an agent try a call or a pilot compare trips. Watching that attempt tells me more than asking if the screen looks right."],
    ["Interaction Design", "When a pilot expands a trip on the Trade Board, the surrounding rows stay in view. Closing it returns them to the same comparison."],
    ["Information Architecture", "In Axiom CI, I separated supplier issues from invoice exceptions. Each queue has its own tasks, with the same labels for status, evidence and ownership."],
    ["Personas", "I use a persona to ask what changes under real constraints. A pilot with minutes to claim a trip has different priorities from someone planning next month’s schedule."],
    ["Human-Centered Design (HCD)", "At United, pilots had to set up the same filters again during a short trading window. I designed the board to open with their saved preferences."],
  ]) },
  { id: "systems", name: "Design Systems", shortName: "Systems", tagline: "Shared decisions that survive handoff", link: { label: "Try the component catalog", href: "/design-system" }, skills: stars([
    ["Design System Governance", "At Centrelink, I led the rollout of 60+ components and set up a process for teams to review changes and agree on accessibility requirements."],
    ["Design Tokens", "The buttons and fields in my library share values for color, spacing and type. I can update those values in one place when a product needs a different theme."],
    ["Component Libraries", "I built an Angular system for four United application teams and an open React library for this portfolio."],
    ["Reusable Design Patterns", "I reuse behavior as well as appearance. Two dialogs should return focus just as consistently as they share a corner radius."],
    ["Style Guides", "For a status label, I document the wording, when it applies and what the person should do next. Color is only one part of that guidance."],
    ["USWDS", "The U.S. Web Design System is part of my toolkit for designing consistent, accessible public-service interfaces."],
    ["SLDS", "I used the Salesforce Lightning Design System for dashboards in Australian government services."],
    ["Material UI", "Material UI was the component foundation for the Aspect Dialer's move from VB6 to React at Quest."],
  ]) },
  { id: "frontend", name: "Front-End Development", shortName: "Code", tagline: "The part of the design you can actually use", skills: stars([
    ["Angular", "I built the token and component system used across four application teams at United."],
    ["React", "At Borouge I built React components behind more than 12 warehouse dashboard views."],
    ["TypeScript", "I define a component’s allowed sizes, variants and states in TypeScript so developers can see the same choices designers have in the library."],
    ["JavaScript", "I use JavaScript to connect the interface to input, data and feedback. On this island, a star you select opens a story."],
    ["HTML5", "I use a link to open a case study and a button to dismiss a dialog. That choice gives keyboard and screen reader users familiar behavior."],
    ["CSS3", "I use CSS to adapt layouts to the space available. On a phone, the constellation atlas sits below the lens so the sky stays visible."],
    ["Blazor", "At Quest I built interactive front-end components in Blazor alongside .NET engineers."],
    ["ARIA", "I use ARIA where native semantics need more context, then check what a screen reader actually announces."],
    ["Component-Based Architecture", "I separate the reusable control from the screen that uses it so teams can share fixes without sharing every layout decision."],
    ["Responsive Design", "On a wide screen the atlas sits next to the telescope. On a phone it folds down, leaving room to aim with a thumb."],
    ["Git/GitHub", "I use Git and GitHub to version work and review changes. My open component library makes both the interface and implementation available."],
    ["CI/CD Workflow Awareness", "I account for build, review and release checks when I break front-end work into changes a team can ship."],
  ]) },
  { id: "ai", name: "AI & Emerging Tools", shortName: "AI", tagline: "Prototypes you can question and test", link: { label: "Try UX Architect", href: "/ux-architect" }, skills: stars([
    ["MCP (Model Context Protocol)", "At United I connected AI agents to Figma through MCP. Design-to-development sync went from days to hours."],
    ["LLM Prompt Engineering", "I ask UX Architect for a specific set of outputs, including an audience hypothesis and a journey. That makes the assumptions in a generated plan easier to review."],
    ["Generative UI", "I treat a generated wireframe as a proposal. I check which decision it puts first and where someone would go if the suggested path fails."],
    ["AI-Assisted Development", "I use AI to prototype interactions quickly, then try the awkward cases myself. What happens if someone closes a panel halfway through an animation?"],
    ["Claude", "I use Claude to explore implementation options for a prototype. I compare the results by trying the interaction and reviewing the code."],
  ]) },
  { id: "access", name: "Accessibility & Compliance", shortName: "Access", tagline: "Checks that go beyond a passing scan", skills: stars([
    ["WCAG 2.2 AA", "I tested core flight-operations workflows at United against WCAG 2.2 AA, pairing automated checks with manual use."],
    ["Section 508", "I include keyboard behavior and screen reader feedback in design reviews so the team can check them again during implementation."],
    ["ADA Title I", "When designing workplace tools, I check whether an employee can complete a whole task, such as comparing two shifts, using only a keyboard."],
    ["ADA Title II", "For public services, I consider the entire journey, including how someone using assistive technology finds an error, corrects it and submits a form."],
    ["Inclusive Design", "Drift lets you reach the same destination by walking or choosing a map pin. Calm mode lets you explore without the longer camera moves."],
    ["Axe", "I use axe to flag issues such as controls without accessible names. Then I check whether the name actually explains the action in context."],
    ["WAVE", "I use WAVE to inspect headings, labels and contrast in the page layout. It helps me see which part of a screen a finding affects."],
    ["Lighthouse", "I use Lighthouse to spot accessibility issues early, then move through the task with a keyboard to check focus order and recovery."],
    ["JAWS", "With JAWS I listen to the sequence of labels, states and instructions someone encounters during a task."],
    ["NVDA", "I use NVDA to check whether I can find a control, hear its state and return to the right place after closing a dialog."],
    ["VoiceOver", "I listen for the name and state VoiceOver announces. For a sound toggle, someone should be able to tell whether music is on before they press it."],
    ["Keyboard Navigation Testing", "Try opening this star with your keyboard and pressing Escape. Focus should return to the star you chose so you can keep exploring."],
  ]) },
  { id: "stories", name: "Tools & Delivery", shortName: "Delivery", tagline: "From a sketch to a testable release", skills: stars([
    ["Figma", "I design and prototype in Figma. At United I also connected it to AI agents so design changes could reach development sooner."],
    ["Adobe XD", "I use Adobe XD to connect screens into a sequence people can try, including what happens when they go back a step."],
    ["Sketch", "I use reusable symbols in Sketch to compare layouts while keeping shared controls consistent."],
    ["Photoshop", "I use Photoshop to prepare imagery and check how a crop changes the focal point on a smaller screen."],
    ["Azure DevOps (ADO)", "I use Azure DevOps to turn workflow decisions into stories with acceptance criteria."],
    ["Jira", "I use Jira to track design and delivery work and keep unresolved decisions visible."],
    ["Confluence", "I use Confluence for shared documentation so the reasoning behind an interaction doesn't disappear after a meeting."],
    ["GitHub", "I use GitHub for collaboration, versioned implementation and documenting work close to the code."],
    ["Agile/Scrum", "I break complex workflows into slices that design, engineering and QA can review and test together."],
    ["User Story Writing", "For a pilot comparing trips, I’d include a specific acceptance check. Closing the trip details should preserve the filters and the pilot’s place on the board."],
    ["Requirements Gathering", "At Borouge I worked with 15+ stakeholders across four departments to agree on the operator workflow."],
    ["Gap Analysis", "Mapping more than 50 warehouse states at Borouge helped expose the decisions missing between one dashboard state and the next."],
  ]) },
];

export const GROUP_COUNT = SKILL_GROUPS.length;
export const SKILL_COUNT = SKILL_GROUPS.reduce((count, group) => count + group.skills.length, 0);
