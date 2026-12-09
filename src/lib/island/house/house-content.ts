import { getCaseStudy } from "@/content/caseStudies";
import { TOPIC_BY_ID, TOPIC_NOTES } from "../content/knowledge";
import type { PanelId } from "./house-layout";

export interface PanelItem {
  heading: string;
  body: string;
  meta?: string[];
}

export interface PanelContent {
  /** Pill label shown above the title. */
  label: string;
  title: string;
  intro?: string;
  items: PanelItem[];
  links: { label: string; href: string }[];
  note?: string;
}

const note = (id: string) => TOPIC_NOTES[id].reply;
const topic = (id: string): PanelItem => ({ heading: TOPIC_BY_ID[id].label, body: note(id), meta: [TOPIC_BY_ID[id].tagline] });

function caseStudyItem(slug: string): PanelItem {
  const study = getCaseStudy(slug);
  if (!study) throw new Error(`Missing case study: ${slug}`);
  return {
    heading: study.title,
    body: study.lede,
    meta: [study.client, study.year, study.role],
  };
}

export function panelContent(id: PanelId): PanelContent {
  switch (id) {
    case "bottle":
      return {
        label: "OFF DUTY",
        title: "If you found this, try a little playtest.",
        intro: "I'm Akhil. I left this one outside because not everything I make belongs in a case study.",
        items: [
          topic("after-hours"),
          { heading: "Your turn: put the map away", body: "Walk back from the beach without opening the map. What draws you toward the cottage first: the stones, the doorway or a glint above an object? That moment when you know what to try next is the part of game UX I love building." },
        ],
        links: [],
        note: "See you on the path. — Akhil",
      };
    case "bookshelf":
      return {
        label: "CASE STUDIES",
        title: "Two decisions, two case studies",
        intro: "Pick the decision you'd like to unpack: which trip should a pilot trade for, or which invoice line needs a second look?",
        items: [caseStudyItem("ccs-trade-center"), caseStudyItem("axiom-ci")],
        links: [
          { label: "Read CCS+ study", href: "/work/ccs-trade-center" },
          { label: "Read Axiom CI study", href: "/work/axiom-ci" },
        ],
      };
    case "laptop":
      return {
        label: "UX ARCHITECT",
        title: "Bring an idea to my desk",
        intro: "Try a brief of your own, then decide which assumptions you'd test first.",
        items: [topic("ux-architect"), topic("mcp-figma")],
        links: [{ label: "Open UX Architect", href: "/ux-architect" }],
      };
    case "workbench":
      return {
        label: "DESIGN SYSTEMS",
        title: "Try the parts this portfolio is built from",
        intro: "Open the catalog, pick a control and try it with just your keyboard.",
        items: [topic("component-libs"), topic("dhs-system"), topic("accessibility")],
        links: [{ label: "Explore the design system", href: "/design-system" }],
      };
    case "chest":
      return {
        label: "KEEPSAKES",
        title: "Three lessons I kept",
        items: [
          { heading: "From a pilot: keep my place", body: note("united") },
          { heading: "From a call-center agent: watch me work", body: note("research") },
          { heading: "From an operator: show me what changed", body: note("borouge-ops") },
        ],
        links: [],
      };
    case "journal":
      return {
        label: "MY STORY",
        title: "A page from my notebook",
        items: [topic("career-hub"), topic("education"), { heading: "Why an island?", body: note("fun-hub") }],
        links: [],
      };
    case "map":
      return {
        label: "WORK HISTORY",
        title: "From storyboards to systems",
        intro: "Read the pins from my first design studio to the two-person team I'm on today.",
        items: [
          { heading: "Zuse Digital", body: "I started with storyboards, video editing and motion graphics. Before I was designing screens, I was learning how to lead someone's eye from one frame to the next." },
          { heading: "Orange Digital", body: "In Perth I designed products for enterprise clients including eBay, Optus and Telstra, from early concepts through delivery." },
          { heading: "Australian Taxation Office", body: note("ato") },
          { heading: "Systech", body: "Research with 500+ users shaped our mobile payments redesign. Churn fell 40% and satisfaction rose 30%." },
          { heading: "Quest Diagnostics", body: note("quest") },
          { heading: "United Airlines", body: "I brought four bidding modules into one builder that checks conflicts against FAA and union rules. Bid errors fell 20%. I also built the Angular design system that served four application teams." },
          { heading: "Borouge International", body: note("axiom-hub") },
        ],
        links: [],
      };
    case "telescope":
      return {
        label: "SKILLS",
        title: "Through the telescope",
        intro: "Use the little sky chart to aim the telescope, then pick a star. Each one holds an example from my work.",
        items: [
          topic("design-code"),
          topic("accessibility"),
          topic("research"),
          topic("stories"),
        ],
        links: [],
      };
  }
}
