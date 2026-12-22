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
  outcome: "Based on pilot feedback after launch, we estimated that finding and comparing trips took about 65% less time.",
};

export const axiom: ProjectSummary = {
  slug: "axiom-ci",
  title: "Axiom CI",
  subtitle: "Checking supplier invoices against negotiated rates and discounts",
  client: "Borouge International",
  year: "2026",
  role: "Product designer & front-end developer",
  heroScreenUrl: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105311.png",
  outcome: "I owned the UX and built the entire front end. Axiom CI is live at Borouge International.",
};

export const projects = [tradeCenter, axiom];

// Homepage copy highlights a design decision from each case study.
export interface FeaturedProject extends ProjectSummary {
  summary: string;
}

export const featuredProjects: FeaturedProject[] = [
  {
    ...tradeCenter,
    subtitle: "Designing for a five-minute bidding window",
    summary: "Pilots told us how much work it took to set up the same search every time. I added saved filters and kept their calendar beside the trip list so they could see what fit.",
  },
  {
    ...axiom,
    subtitle: "Catching billing errors before they cost the company money",
    summary: "I designed and built the front end for a tool that checks supplier bills against contracts. Reviewers can see what the AI flagged alongside the original document.",
  },
];
