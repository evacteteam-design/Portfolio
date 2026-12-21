// The homepage and Drift need only the project introductions.
export interface ProjectSummary {
  slug: string;
  title: string;
  subtitle: string;
  client: string;
  year: string;
  role: string;
  heroScreenUrl: string;
  outcome: string;
}

export const tradeCenter: ProjectSummary = {
  slug: "ccs-trade-center",
  title: "CCS+ Trade Center",
  subtitle: "Helping pilots compare trips before the trading window closes",
  client: "United Airlines",
  year: "2023–2026",
  role: "Lead UX/UI Designer",
  heroScreenUrl: "/images/ccs-hero.png",
  outcome: "Based on pilot feedback, we estimated that checking a trip took about 65% less time.",
};

export const axiom: ProjectSummary = {
  slug: "axiom-ci",
  title: "Axiom CI",
  subtitle: "Checking an AI match before approving an invoice",
  client: "Enterprise procurement",
  year: "2026",
  role: "Lead Product Designer",
  heroScreenUrl: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105311.png",
  outcome: "I spent six weeks designing an invoice review workflow. The proposal is ready to test with procurement and finance teams.",
};

export const projects = [tradeCenter, axiom];

// Homepage copy highlights a design decision from each case study.
export interface FeaturedProject extends ProjectSummary {
  summary: string;
}

export const featuredProjects: FeaturedProject[] = [
  {
    ...tradeCenter,
    subtitle: "Redesigning trip trading for 10,000+ crew members",
    summary: "Pilots had minutes to claim a trip. I kept their calendar beside the list and made each trip expand in place so they could compare return times without losing their spot.",
  },
  {
    ...axiom,
    subtitle: "A six-week design proposal for reviewing invoices with AI",
    summary: "On one sample invoice, the AI matched an item with 100% confidence but couldn’t find the contract price. I put a warning beside the match so reviewers could see what still needed checking.",
  },
];
