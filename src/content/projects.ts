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
  outcome: "Pilots told us it was easier to pick up where they left off once they could save their search preferences.",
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
  preview: {
    image: string;
    description: string;
    context: PreviewCrop;
    wide: PreviewCrop[];
    compact: PreviewCrop[];
  };
}

// Original screenshot coordinates. Adjacent crops keep the relevant columns at a readable size.
export type PreviewCrop = [left: number, top: number, width: number, height: number];

export const featuredProjects: FeaturedProject[] = [
  {
    ...tradeCenter,
    subtitle: "How pilots compare trips in a five-minute bidding window",
    summary: "The calendar shows an assignment running into March 19. Trip V5031 starts at 5 am that day. I kept both in view so pilots could spot a conflict before bidding.",
    preview: {
      image: "/images/trips tab expanded showing crew.png",
      description: "The pilot’s calendar shows a trip extending into March 19. The expanded row for V5031 shows a 5 am start that same day.",
      context: [312, 886, 720, 280],
      wide: [[1064, 461, 1122, 308]],
      // Two stacked bands keep the trip date and the report/release times together.
      compact: [[1064, 461, 708, 114], [1064, 575, 634, 141]],
    },
  },
  {
    ...axiom,
    subtitle: "How reviewers trace a flagged charge back to the invoice",
    summary: "Reviewers used to search through PDFs by hand. I designed and built a split view that opens the right page beside the charge they’re checking.",
    preview: {
      image: axiom.heroScreenUrl,
      description: "The original invoice and its line items. Axiom flags the CA$200 labour charge for a rate check.",
      context: [1256, 448, 493, 226],
      // Item name, billed amount and review status from the same rows.
      wide: [[57, 468, 205, 147], [335, 468, 128, 147], [701, 468, 178, 147]],
      compact: [[83, 537, 85, 78], [332, 537, 85, 78], [704, 537, 171, 78]],
    },
  },
];
