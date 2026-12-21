import { projects } from "@/content/projects";
import { TOPIC_BY_ID, TOPIC_NOTES } from "../content/knowledge";
import type { PanelId } from "./house-layout";

export interface PanelItem {
  heading: string;
  body: string;
  meta?: string[];
  link?: { label: string; href: string };
}

export interface PanelContent {
  title: string;
  intro?: string;
  items: PanelItem[];
  links: { label: string; href: string }[];
  note?: string;
}

const note = (id: string) => TOPIC_NOTES[id].reply;
const topic = (id: string): PanelItem => ({ heading: TOPIC_BY_ID[id].label, body: note(id), meta: [TOPIC_BY_ID[id].tagline] });

function caseStudyItem(slug: string, body: string): PanelItem {
  const study = projects.find(project => project.slug === slug);
  if (!study) throw new Error(`Missing case study: ${slug}`);
  return {
    heading: study.title,
    body,
    meta: [study.client, study.year, study.role],
    link: { href: `/work/${study.slug}`, label: `Read the ${study.title} case study` },
  };
}

export function panelContent(id: PanelId, project?: string): PanelContent {
  switch (id) {
    case "bottle":
      return {
        title: "A note from the maker",
        intro: "I built Drift to try a small experiment. Could you find your way through my work by following your curiosity?",
        items: [
          topic("after-hours"),
          { heading: "Try the walk back", body: "Leave the map closed on your way to the cottage. What catches your eye first? The gold path, the light in the windows, or the stars above the objects? Each is a little invitation to keep exploring." },
        ],
        links: [],
        note: "See you on the path. — Akhil",
      };
    case "bookshelf": {
      const items = [
          caseStudyItem("ccs-trade-center", "Does this trip fit my schedule? Pilots had to leave the board to check the details. I designed expandable rows and a schedule view so they could compare trips without losing their place."),
          caseStudyItem("axiom-ci", "Why was this invoice flagged? My proposed workflow puts the charge beside the relevant contract clause. The reviewer can check the evidence before accepting an AI suggestion."),
      ];
      const selected = items.find(item => item.link?.href === `/work/${project}`);
      return selected
        ? { title: "From my portfolio", items: [selected], links: [] }
        : { title: "Two design case studies", items, links: [] };
    }
    case "laptop":
      return {
        title: "Product Planner",
        intro: "Should a store build a refund tracker if the bank can’t say where the money is? Change that assumption in the sample to see how it affects the first release.",
        items: [topic("ux-architect"), topic("mcp-figma")],
        links: [{ label: "Open Planner", href: "/ux-architect" }],
      };
    case "workbench":
      return {
        title: "Inside my component library",
        intro: "Try a dialog in the catalog. Open it with your keyboard, tab through the controls, then close it. Where does focus land?",
        items: [topic("component-libs"), topic("dhs-system"), topic("accessibility")],
        links: [{ label: "Explore the design system", href: "/design-system" }],
      };
    case "chest":
      return {
        title: "What I learned on the job",
        items: [
          { heading: "Pilots need to keep their place", body: note("united") },
          { heading: "Watch a call from start to finish", body: note("research") },
          { heading: "Show operators what changed", body: note("borouge-ops") },
        ],
        links: [],
      };
    case "journal":
      return {
        title: "Hi, I’m Akhil Vanga",
        items: [topic("career-hub"), topic("education"), { heading: "Why an island?", body: note("fun-hub") }],
        links: [],
      };
    case "map":
      return {
        title: "From motion to product design",
        intro: "I started in motion graphics. Today I design enterprise tools and build the interfaces people use on the job.",
        items: [
          { heading: "Borouge International", body: "I worked with people across four departments to map warehouse operations, then built React components for more than a dozen dashboard views." },
          { heading: "United Airlines", body: "I led the Trade Center redesign on CCS+, a platform for 10,000+ crew members. I also built the Angular design system used by four application teams." },
          { heading: "Quest Diagnostics", body: note("quest") },
          { heading: "Systech", body: "Research with more than 500 users shaped our mobile payments redesign. Churn fell 40% and satisfaction rose 30%." },
          { heading: "Australian government", body: note("ato") },
          { heading: "Orange Digital", body: "In Perth, I took products from concept to delivery for clients including eBay, Optus and Telstra." },
          { heading: "Zuse Digital", body: "I started with storyboards, video editing and motion graphics. I still use that sense of timing to guide the eye from one interaction to the next." },
        ],
        links: [],
      };
    case "telescope":
      return {
        title: "Through the telescope",
        intro: "Choose a skill group in the atlas, then select a star to see how I use that skill.",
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
