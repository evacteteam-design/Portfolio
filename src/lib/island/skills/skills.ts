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
    ["Contextual Interviews", "A walkthrough of someone's actual work reveals the shortcuts, interruptions and handoffs a questionnaire can miss."],
    ["Co-Design", "I bring people into the design process so they can change the proposed workflow, not just react to it at the end."],
    ["Card Sorting", "I use people's own groupings to check whether navigation labels match how they look for things."],
    ["Usability Testing", "At Quest I tested prototypes with more than 40 call-center agents and clinical users before the new dialer went into use."],
    ["Wireframing", "A wireframe lets me move an important decision earlier in a flow before the team spends time polishing the screen."],
    ["Mockups", "I use high-fidelity screens to check hierarchy: can someone spot the exception before reading every row?"],
    ["Prototyping", "A prototype lets an agent try a call or a pilot compare trips. Watching that attempt tells me more than asking if the screen looks right."],
    ["Interaction Design", "I design what happens after the click, including what stays in place and how someone gets back."],
    ["Information Architecture", "I organize information around the task. An invoice reviewer needs the source clause beside the flag, not buried three pages away."],
    ["Personas", "I use personas to keep the differences between people, their goals and their working conditions visible during design."],
    ["Human-Centered Design (HCD)", "I start with the person doing the work and return to them to test whether the design actually helped."],
  ]) },
  { id: "systems", name: "Design Systems", shortName: "Systems", tagline: "Shared decisions that survive handoff", link: { label: "Try the component catalog", href: "/design-system" }, skills: stars([
    ["Design System Governance", "At Centrelink I paired the DHS component rollout with a way for teams to agree on changes and accessibility standards."],
    ["Design Tokens", "In my portfolio library, tokens carry a theme across controls. Change one value and see it reflected in the live examples."],
    ["Component Libraries", "I built an Angular system for four United application teams and an open React library for this portfolio."],
    ["Reusable Design Patterns", "I reuse behavior as well as appearance. Two dialogs should return focus just as consistently as they share a corner radius."],
    ["Style Guides", "A useful guide shows when a pattern fits and when it doesn't, not just which color or font to use."],
    ["USWDS", "The U.S. Web Design System is part of my toolkit for designing consistent, accessible public-service interfaces."],
    ["SLDS", "I used the Salesforce Lightning Design System for dashboards in Australian government services."],
    ["Material UI", "Material UI was the component foundation for the Aspect Dialer's move from VB6 to React at Quest."],
  ]) },
  { id: "frontend", name: "Front-End Development", shortName: "Code", tagline: "The part of the design you can actually use", skills: stars([
    ["Angular", "I built the token and component system used across four application teams at United."],
    ["React", "At Borouge I built React components behind more than 12 warehouse dashboard views."],
    ["TypeScript", "I use TypeScript in my component library so the choices a designer specifies are also choices the code understands."],
    ["JavaScript", "I use JavaScript to connect the interface to input, data and feedback. On this island, a star you select opens a story."],
    ["HTML5", "I choose elements for what they do: links travel, buttons act, and a dialog contains a conversation or a decision."],
    ["CSS3", "I use CSS for responsive layouts, visible focus and themes rather than baking those decisions into a mockup."],
    ["Blazor", "At Quest I built interactive front-end components in Blazor alongside .NET engineers."],
    ["ARIA", "I use ARIA where native semantics need more context, then check what a screen reader actually announces."],
    ["Component-Based Architecture", "I separate the reusable control from the screen that uses it so teams can share fixes without sharing every layout decision."],
    ["Responsive Design", "A small screen changes what can sit side by side. I preserve the task, not the desktop arrangement."],
    ["Git/GitHub", "I use Git and GitHub to version work and review changes. My open component library makes both the interface and implementation available."],
    ["CI/CD Workflow Awareness", "I account for build, review and release checks when I break front-end work into changes a team can ship."],
  ]) },
  { id: "ai", name: "AI & Emerging Tools", shortName: "AI", tagline: "Prototypes you can question and test", link: { label: "Try UX Architect", href: "/ux-architect" }, skills: stars([
    ["MCP (Model Context Protocol)", "At United I connected AI agents to Figma through MCP. Design-to-development sync went from days to hours."],
    ["LLM Prompt Engineering", "In UX Architect, a brief becomes audience hypotheses, a journey and wireframe blueprints. I give the model a defined output rather than asking it for a good design."],
    ["Generative UI", "I use generated wireframe blueprints as starting points. They're proposals to inspect, not evidence that a design works."],
    ["AI-Assisted Development", "I use AI to shorten the distance from an idea to a working prototype, then test the behavior in the interface."],
    ["Claude", "Claude is one of the tools I use for AI-assisted design and development. I still own what gets tested and shipped."],
  ]) },
  { id: "access", name: "Accessibility & Compliance", shortName: "Access", tagline: "Checks that go beyond a passing scan", skills: stars([
    ["WCAG 2.2 AA", "I tested core flight-operations workflows at United against WCAG 2.2 AA, pairing automated checks with manual use."],
    ["Section 508", "I bring Section 508 requirements into design and testing, not just the final handoff."],
    ["ADA Title I", "Employment accessibility is part of my practice: the tools people use at work need to be usable by people with disabilities."],
    ["ADA Title II", "Public-service accessibility is part of my practice, including how people navigate and complete a digital service."],
    ["Inclusive Design", "I consider different ways of seeing, hearing and navigating before I settle on one interaction."],
    ["Axe", "I use Axe to identify machine-detectable issues, then check the experience that produced the finding."],
    ["WAVE", "WAVE helps me inspect accessibility feedback in the context of the page and its structure."],
    ["Lighthouse", "I use Lighthouse as an automated check, not as a substitute for using the interface with a keyboard or screen reader."],
    ["JAWS", "With JAWS I listen to the sequence of labels, states and instructions someone encounters during a task."],
    ["NVDA", "I use NVDA to test real flows: finding a control, understanding its state and returning from a dialog."],
    ["VoiceOver", "VoiceOver is part of my manual testing toolkit. A component's accessible name matters just as much as its visible label."],
    ["Keyboard Navigation Testing", "I follow the whole task with the keyboard: opening, operating, closing and getting focus back to the right place."],
  ]) },
  { id: "stories", name: "Tools & Delivery", shortName: "Delivery", tagline: "From a sketch to a testable release", skills: stars([
    ["Figma", "I design and prototype in Figma. At United I also connected it to AI agents so design changes could reach development sooner."],
    ["Adobe XD", "Adobe XD is one of the tools in my prototyping toolkit for moving from a screen to a sequence people can try."],
    ["Sketch", "Sketch is part of my interface design toolkit for layouts, reusable elements and visual iteration."],
    ["Photoshop", "My visual design toolkit includes Photoshop for preparing and refining imagery."],
    ["Azure DevOps (ADO)", "I use Azure DevOps to turn workflow decisions into stories with acceptance criteria."],
    ["Jira", "I use Jira to track design and delivery work and keep unresolved decisions visible."],
    ["Confluence", "I use Confluence for shared documentation so the reasoning behind an interaction doesn't disappear after a meeting."],
    ["GitHub", "I use GitHub for collaboration, versioned implementation and documenting work close to the code."],
    ["Agile/Scrum", "I break complex workflows into slices that design, engineering and QA can review and test together."],
    ["User Story Writing", "I write down who needs to do what, how we'll know it worked, and what happens if it doesn't."],
    ["Requirements Gathering", "At Borouge I worked with 15+ stakeholders across four departments to agree on the operator workflow."],
    ["Gap Analysis", "Mapping more than 50 warehouse states at Borouge helped expose the decisions missing between one dashboard state and the next."],
  ]) },
];

export const GROUP_COUNT = SKILL_GROUPS.length;
export const SKILL_COUNT = SKILL_GROUPS.reduce((count, group) => count + group.skills.length, 0);
