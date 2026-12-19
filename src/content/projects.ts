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
