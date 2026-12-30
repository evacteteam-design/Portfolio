import { axiom, tradeCenter, type ProjectSummary } from "./projects";

type ImageDetail = [left: number, top: number, width: number, height: number];
/** Stack rows vertically. Within a row, show adjacent columns at the same scale. */
type DetailRows = ImageDetail[][];

export interface StudyScreen {
  image: string;
  alt: string;
  caption: string;
  /** Detail in source pixels. Enlarging always opens the complete, original screen. */
  detail?: ImageDetail;
  mobileDetail?: DetailRows;
  /** Paired close-ups of the same field when the split view gets too small to read. */
  sourceCheck?: { field: ImageDetail; document: ImageDetail };
  /** Focal point for keyboard and toolbar zoom on narrow screens, in source pixels. */
  zoomAt?: [x: number, y: number];
}

export interface Decision extends StudyScreen {
  title: string;
  /** Both screenshots share the decision's crop so the row stays in place. */
  rowExample?: { label: string; expandedDetail?: DetailRows; collapsed: Omit<StudyScreen, "detail"> };
  matchPreview?: { item: string; confidence: string; caption: string };
  body: string[];
}

export interface Comparison {
  label: string;
  desc: string;
  beforeImage: string;
  beforeAlt: string;
  beforeCaption: string;
  beforeMobile?: DetailRows;
  afterMobile?: DetailRows;
  beforeDetail?: StudyScreen["detail"];
  afterImage: string;
  afterAlt: string;
  afterCaption: string;
  afterDetail?: StudyScreen["detail"];
}

export interface CaseStudy extends ProjectSummary {
  platform: string;
  users: string;
  timing: { label: string; value: string };
  lede: string;
  seoDescription: string;
  accentDark: string;
  heroScreenCaption: string;
  heroZoomAt?: [x: number, y: number];
  question: string;
  context: string;
  ownership: { title: string; body: string }[];
  researchTitle: string;
  research: string;
  researchResponse?: string;
  researchScreen?: StudyScreen;
  invoiceLines?: { label: string; billedCents: number; expectedCents: number | null; explanation: string }[];
  decisionsTitle: string;
  decisions: Decision[];
  beforeAfter?: Comparison[];
  workflowIntro?: string;
  tabs?: (StudyScreen & { label: string })[];
  evidenceTitle: string;
  evidenceNote: string;
  measurementPlan: string;
  reflection: string;
}

export const caseStudies: CaseStudy[] = [
  {
    ...tradeCenter,
    platform: "Desktop, tablet and mobile",
    users: "United pilots",
    timing: { label: "Release", value: "Rolled out in stages" },
    lede: "United pilots sometimes had just five minutes to choose a trip and bid. I led the redesign of the Trade Board so they could reuse a search and compare trips alongside their calendar.",
    seoDescription: "How Akhil Vanga redesigned United Airlines’ Trade Board so pilots could reuse saved searches, compare trips and bid in a five-minute window.",
    accentDark: "var(--color-study-ccs-background)",
    heroZoomAt: [1450, 566],
    heroScreenCaption: "The Trade Board shows available trips alongside the pilot’s calendar.",
    question: "What if a pilot signed in with one minute left?",
    context: "One search on the Trade Board returned 217 trips. To work out which ones fit, a pilot had to keep switching between the list and a separate calendar. With a minute left to bid, even a good option was easy to miss.",
    ownership: [
      {
        title: "What pilots needed at a glance",
        body: "I used one question to decide what belonged on the board. Could a pilot rule out a trip without opening it? I kept the calendar, dates and return times in view. The flight list and crew assignments could wait until a pilot opened a row."
      },
      {
        title: "From prototype to rollout",
        body: "I mapped how pilots searched for trips and built the flow in Figma. Product owners and pilot union representatives helped me check it against scheduling rules. As we released changes in stages, I reviewed the working screens with engineers."
      }
    ],
    researchTitle: "How I made the case for saved searches",
    research: "After launch, pilots told us the filters were confusing. They needed that level of detail to account for destinations, days off and planned leave. What slowed them down was entering the same preferences every time they signed in.",
    researchResponse: "I explained to the product owner that even a shorter form would cut into the five minutes pilots had to bid. I proposed saving the search so they could spend that time comparing trips. We shipped a template pilots could reuse and adjust on their next visit.",
    researchScreen: {
      image: "/images/filter modal to filter trip list.png",
      detail: [1283, 273, 1207, 481],
      mobileDetail: [[[1298, 286, 718, 280]]],
      zoomAt: [1850, 472],
      alt: "The trip filter panel opens with a choice to select an existing template or create a new one, above the pilot’s base, aircraft and seat.",
      caption: "Pilots can reuse a template or create one for a different trip."
    },
    decisionsTitle: "How pilots compare trips",
    decisions: [
      {
        title: "Open a trip without losing your place",
        body: [
          "A separate page gave the itinerary more room, but pilots had to find their place again when they came back. Showing every flight up front would have pushed the other options out of view.",
          "I made each row expand in place. A pilot could check a layover, close the row and open the next trip. Placing a bid was a separate step."
        ],
        image: "/images/trips tab expanded showing crew.png",
        detail: [1063, 461, 1123, 395],
        mobileDetail: [[[1063, 461, 420, 224]]],
        zoomAt: [1564, 700],
        alt: "Trip V5031 expanded in place with a layover in Punta Cana and release at 22:30 on March 20.",
        caption: "The layover is in Punta Cana (PUJ).",
        rowExample: {
          label: "trip V5031",
          expandedDetail: [[[1063, 461, 420, 114]], [[1063, 632, 324, 82], [2028, 632, 158, 82]]],
          collapsed: {
            image: tradeCenter.heroScreenUrl,
            zoomAt: [1320, 549],
            alt: "The first six trips on March 19, starting with V5031, a two-day trip.",
            caption: "Where’s the layover on V5031?"
          }
        }
      },
      {
        title: "Make a conflict visible before bidding",
        body: [
          "A trip that ends before a pilot’s day off can still overlap with an existing assignment. That’s easy to miss when the dates are in separate lists.",
          "I lined up the pilot’s schedule and the available trips on the same timeline. Pilots could spot an overlap before opening either itinerary."
        ],
        image: "/images/category summary.png",
        detail: [2158, 350, 587, 467],
        zoomAt: [2550, 762],
        alt: "The scheduled trip V5311 and open trip V5030 both span March 17 and 18 on the same timeline.",
        caption: "V5311 is already on the schedule. The open trip V5030 below it overlaps on March 17 and 18."
      },
      {
        title: "Show who’s traveling as a passenger",
        body: [
          "Sometimes a pilot travels as a passenger to get to their next assignment. Airlines call this deadheading and mark it as DH on the schedule.",
          "A DH label beside the flight number wouldn’t tell a pilot whether it applied to them. I put the badge on the individual crew member’s row."
        ],
        image: "/images/inspecting a trip fromc ategory summary.png",
        detail: [1774, 1104, 856, 492],
        mobileDetail: [[[1804, 1104, 343, 492], [2526, 1104, 89, 492]]],
        zoomAt: [2578, 1500],
        alt: "The Crew tab shows two DH badges at the right edge of individual crew rows.",
        caption: "Only the last two crew members shown here are traveling as passengers."
      }
    ],
    beforeAfter: [
      {
        label: "Schedule",
        beforeMobile: [[[1097, 203, 389, 175]]],
        afterMobile: [[[429, 880, 396, 114], [1063, 461, 420, 114]]],
        desc: "The old calendar showed staffing levels. To help pilots check whether they could take a trip, I put their own schedule next to the list of open trips.",
        beforeImage: "/images/pool-display-old.png",
        beforeAlt: "A monthly calendar with daily reserve counts.",
        beforeCaption: "Pilots had to look up open trips in another tool.",
        afterImage: "/images/trips tab.png",
        afterAlt: "A personal calendar beside a list of 217 trips in the new Trade Board.",
        afterCaption: "V5311 runs into March 19, the day V5031 starts. A pilot can see the potential conflict here."
      },
      {
        label: "Columns",
        beforeMobile: [[[1519, 22, 425, 299]]],
        afterMobile: [[[151, 296, 601, 141]], [[49, 683, 608, 303]]],
        desc: "What fits on a desktop can be hard to scan on a phone. I gave pilots a way to choose the fields they wanted on each device and preview a trip as they made changes.",
        beforeImage: "/images/modal-old.png",
        beforeDetail: [1381, 0, 619, 321],
        beforeAlt: "The old column settings asked pilots to type a width for each field.",
        beforeCaption: "Pilots entered widths in pixels and had to save before they could see the result.",
        afterImage: "/images/modal-new.png",
        afterDetail: [15, 17, 1866, 968],
        afterAlt: "Device tabs and a live preview above the trip fields that pilots can reorder.",
        afterCaption: "A preview updates as pilots reorder fields. Trip number and date stay in place."
      },
      {
        label: "Reserves",
        beforeMobile: [[[6, 28, 278, 204]]],
        afterMobile: [
          [[410, 397, 212, 89], [1690, 397, 100, 89]],
          [[410, 741, 212, 40], [1690, 741, 100, 40]],
          [[410, 937, 212, 142], [1690, 937, 100, 142]]
        ],
        desc: "I grouped reserve pilots by date so crews could check who was available to cover a trip.",
        beforeImage: "/images/rad-old.png",
        beforeAlt: "Legacy RAD table with ungrouped rows and a manual date input",
        beforeCaption: "Pilots typed a date code to see who was available that day.",
        afterImage: "/images/rad-new.png",
        afterAlt: "CCS+ Reserves Available with date groups and dropdown filters",
        afterCaption: "Pilots can expand a date to see how many people are available in each reserve group."
      }
    ],
    evidenceTitle: "What we heard after launch",
    evidenceNote: "Once saved searches went live, we sent pilots a short survey by internal email. Pilots told us that having their preferences saved made it easier to get back to comparing trips.",
    reflection: "I went in thinking about how much information pilots had to read. What I’d underestimated was the effort of setting up the same search again. A shorter form would still have asked pilots to repeat that work.",
    measurementPlan: "I’d give pilots two comparable searches, one from scratch and one with a saved template. I’d time how long it takes to find a trip that fits and check whether an old filter hides a good option."
  },
  {
    ...axiom,
    platform: "Web application",
    users: "Procurement and finance",
    timing: { label: "Status", value: "In production" },
    lede: "Axiom CI flags possible overcharges and missed discounts on supplier invoices. I designed and built a way for reviewers to click a flagged charge and see the exact page it came from, right beside the AI’s finding.",
    seoDescription: "How Akhil Vanga designed and built the front end of Axiom CI, Borouge International’s tool for checking supplier invoices against contract terms.",
    accentDark: "var(--color-study-axiom-background)",
    heroZoomAt: [531, 560],
    heroScreenCaption: "Axiom CI shows three invoice charges on the left and the supplier’s original PDF on the right.",
    question: "What did reviewers still need to check?",
    context: "Before Axiom CI, reviewers compared each new invoice with the contract by hand, switching between PDFs to find the agreed rates and discounts. AI could flag a possible mistake, but a reviewer still had to decide whether to challenge the supplier.",
    ownership: [
      {
        title: "Defining the review process",
        body: "My manager and the business team helped me define which billing errors to flag. As the sole designer and front-end developer, I had to decide what evidence a reviewer would need before questioning a bill. I started with a link from each charge to its source."
      },
      {
        title: "Making uncertainty visible",
        body: "I worked with the AI and backend engineers to understand where the model could pick the wrong contract item. I proposed showing its confidence alongside each suggestion. We used high, medium and low labels to help reviewers decide which matches to check first."
      }
    ],
    workflowIntro: "Reviewers opened a flagged invoice or contract from the dashboard. The AI’s findings appeared on the left and the document opened on the right. Searching hundreds of pages or stepping through matches could take about five seconds. I kept the findings visible and linked each reference to the relevant document and page so reviewers could go straight to the evidence.",
    tabs: [
      {
        label: "Invoice",
        image: axiom.heroScreenUrl,
        detail: [42, 158, 1832, 795],
        sourceCheck: { field: [1263, 174, 301, 86], document: [1391, 859, 247, 23] },
        zoomAt: [300, 535],
        alt: "The invoice PDF is open to the summary on page 1. The three charges in the table reference page 2.",
        caption: "Page 1 shows the CA$1,920.92 subtotal. In Axiom CI, selecting the CA$200 labour charge takes the reviewer straight to page 2."
      },
      {
        label: "Contract",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105033.png",
        detail: [42, 156, 1832, 795],
        sourceCheck: { field: [402, 158, 357, 86], document: [1246, 368, 327, 41] },
        zoomAt: [570, 208],
        alt: "Extracted contract dates and terms on the left, with the original service agreement on the right.",
        caption: "The extracted start date matches the agreement. Both show June 30, 2020."
      }
    ],
    researchTitle: "Can you verify the CA$200 charge?",
    research: "Select a flagged charge to check it against the invoice.",
    invoiceLines: [
      {
        label: "Labourer", billedCents: 20000, expectedCents: null,
        explanation: "The invoice confirms CA$200. Without a contract rate, the difference is unknown. Showing zero as the rate would imply a CA$200 overcharge."
      },
      {
        label: "Truck", billedCents: 82500, expectedCents: 0,
        explanation: "Check whether the contract allows a separate truck charge before disputing it."
      },
      {
        label: "Operator", billedCents: 28477, expectedCents: 35635,
        explanation: "The supplier billed less than expected. Check the rate and hours before treating this as a billing error."
      }
    ],
    decisionsTitle: "What a reviewer needs to know",
    decisions: [
      {
        title: "What does 100% mean here?",
        body: [
          "A supplier calls an item “Wet Vac Tridrive.” The AI suggests “Wet Vac Truck Regular” from the contract with 100% confidence. It still can’t find a price.",
          "For these documents we marked matches below 90% as low confidence because the figures had to agree exactly. That’s why the next row says “Low” at 86%. Even a 100% item match doesn’t verify the price.",
          "Looking back, I gave the score more prominence than the missing rate. I’d test putting the warning first."
        ],
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104822.png",
        detail: [590, 448, 884, 210],
        mobileDetail: [[[610, 449, 270, 209], [1304, 449, 125, 209]]],
        zoomAt: [802, 540],
        alt: "The supplier mapping screen shows a 100% item match and a missing contract rate beneath the suggested item.",
        caption: "The score describes the item match. Both suggestions still need a price check.",
        matchPreview: {
          item: "Wet Vac Truck Regular",
          confidence: "100%",
          caption: "Proposed change for the first row. The reviewer sees what still needs checking before the score."
        }
      },
      {
        title: "Does the issue affect one bill or a whole contract?",
        body: [
          "One inbox would have given everyone a single place to start. But a change to a supplier agreement can affect many bills, and it could get buried among individual invoice questions.",
          "I split the work into contract and invoice queues. Reviewers can start with the agreement when the same question keeps coming up across bills."
        ],
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104638.png",
        detail: [56, 170, 828, 232],
        mobileDetail: [[[56, 170, 349, 54]]],
        zoomAt: [313, 226],
        alt: "Separate Contract Actions and Invoice Actions tabs with a change request and an amendment in the contract queue.",
        caption: "Six contract tasks and 23 invoice tasks are waiting in this example."
      },
      {
        title: "Has the supplier issued a credit?",
        body: [
          "A flagged amount can change once someone checks the agreement. Even if the supplier agrees there was a mistake, the company may still be waiting for a credit.",
          "I kept potential discrepancies, confirmed differences and recovered amounts separate on the dashboard. Finance can see what still needs follow-up."
        ],
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105351.png",
        detail: [43, 168, 1821, 470],
        mobileDetail: [[[423, 210, 339, 87]], [[785, 210, 339, 87]], [[1509, 210, 339, 87]]],
        zoomAt: [1675, 254],
        alt: "The dashboard separates detected differences from reviewed amounts and supplier credits.",
        caption: "In this example, reviewers confirmed $7.2K in discrepancies and the supplier credited or refunded $555. These are sample figures."
      }
    ],
    evidenceTitle: "What Borouge told us after launch",
    evidenceNote: "Borouge’s team said the side-by-side view made it easier to check the discrepancies Axiom CI flagged. They could see the original charge and the AI’s interpretation together and decide whether the difference needed follow-up.",
    reflection: "The model could identify the right truck and still have no price to compare. I learned to ask what a score might lead someone to assume before deciding where to put it.",
    measurementPlan: "I’d give reviewers a valid charge, a missed discount and an item the AI matched with high confidence but couldn’t price. I’d compare the two warning designs and watch for both missed overcharges and unnecessary disputes."
  }
];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((cs) => cs.slug === slug);
}
