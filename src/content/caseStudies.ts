import { axiom, tradeCenter, type ProjectSummary } from "./projects";

type ImageDetail = [left: number, top: number, width: number, height: number];

export interface StudyScreen {
  image: string;
  alt: string;
  caption: string;
  /** Detail in source pixels. Enlarging always opens the complete, original screen. */
  detail?: ImageDetail;
  /** Paired close-ups of the same field when the split view gets too small to read. */
  sourceCheck?: { field: ImageDetail; document: ImageDetail };
  /** Focal point for keyboard and toolbar zoom on narrow screens, in source pixels. */
  zoomAt?: [x: number, y: number];
}

export interface Decision extends StudyScreen {
  title: string;
  /** Both screenshots share the decision's crop so the row stays in place. */
  rowExample?: { label: string; collapsed: Omit<StudyScreen, "detail"> };
  matchPreview?: { item: string; confidence: string; caption: string };
  body: string[];
}

export interface Comparison {
  label: string;
  desc: string;
  beforeImage: string;
  beforeAlt: string;
  beforeCaption: string;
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
    context: "The board above lists 217 trips. Imagine trying to find one that goes where you want and gets you home before your day off. On the old system, you had to switch between the trip list and a separate calendar to work that out.",
    ownership: [
      {
        title: "What I kept on screen",
        body: "Our team was working out how much data to show at once. I kept the calendar, dates and return times in view so pilots could rule trips out quickly. I moved flight and crew details into the row for each trip."
      },
      {
        title: "How I worked with the team",
        body: "I mapped how pilots searched and built the prototypes in Figma. I worked with product owners and pilot union representatives to check the designs against scheduling rules. As we rolled out changes, I reviewed the working screens with engineers."
      }
    ],
    researchTitle: "Why I added saved searches after launch",
    research: "Pilots who used the live board told us the filters were confusing. They had to account for destinations, days off and planned leave. Each time they signed in, they had to put that search together again.",
    researchResponse: "Removing filters would have shortened the form but left pilots sorting through trips they couldn’t take. I kept the options and let pilots save a search as a template. Next time, they could start there and adjust it for the new schedule.",
    researchScreen: {
      image: "/images/filter modal to filter trip list.png",
      detail: [1283, 273, 1207, 481],
      zoomAt: [1850, 472],
      alt: "The trip filter panel opens with a choice to select an existing template or create a new one, above the pilot’s base, aircraft and seat.",
      caption: "Pilots can reuse a template or create one. Their profile supplies the base, aircraft and seat."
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
        zoomAt: [1564, 700],
        alt: "Trip V5031 expanded in place with a layover in Punta Cana and release at 22:30 on March 20.",
        caption: "The layover is in Punta Cana (PUJ).",
        rowExample: {
          label: "trip V5031",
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
        zoomAt: [2578, 1500],
        alt: "The Crew tab shows two DH badges at the right edge of individual crew rows.",
        caption: "Only the last two crew members shown here are traveling as passengers."
      }
    ],
    beforeAfter: [
      {
        label: "Columns",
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
        label: "Schedule",
        desc: "Pilots used to check a calendar in one tool and look up trips in another. I brought the two views together on the Trade Board.",
        beforeImage: "/images/pool-display-old.png",
        beforeAlt: "A monthly calendar with daily reserve counts.",
        beforeCaption: "This calendar showed staffing by day. Pilots had to look elsewhere for trip details.",
        afterImage: "/images/trips tab.png",
        afterAlt: "A personal calendar beside a list of 217 trips in the new Trade Board.",
        afterCaption: "The pilot’s own schedule stays visible beside the trips they can compare."
      },
      {
        label: "Reserves",
        desc: "I grouped reserve pilots by date so crews could check who was available to cover a trip.",
        beforeImage: "/images/rad-old.png",
        beforeAlt: "Legacy RAD table with ungrouped rows and a manual date input",
        beforeCaption: "Pilots typed a date code to see who was available that day.",
        afterImage: "/images/rad-new.png",
        afterAlt: "CCS+ Reserves Available with date groups and dropdown filters",
        afterCaption: "Pilots can expand one date, narrow the list by reserve type and leave other dates closed."
      }
    ],
    evidenceTitle: "What changed for pilots",
    evidenceNote: "Pilots told us they could find and compare trips faster. From their feedback, we estimated a time saving of about 65% for that part of the task. We didn’t run a timed comparison or include the time to submit a bid.",
    reflection: "I went in thinking about how much information pilots had to read. What I’d underestimated was the effort of setting up the same search again. A shorter form would still have asked pilots to repeat that work.",
    measurementPlan: "I’d give pilots two comparable searches, one from scratch and one with a saved template. I’d time how long it takes to find a trip that fits and check whether an old filter hides a good option."
  },
  {
    ...axiom,
    platform: "Web application",
    users: "Procurement and finance",
    timing: { label: "Status", value: "In production" },
    lede: "A supplier can bill the right number of hours at the wrong rate. Axiom CI uses AI to check invoices against contract terms and flag possible overcharges, missed discounts and math errors.",
    seoDescription: "How Akhil Vanga designed and built the front end of Axiom CI, Borouge International’s tool for checking supplier invoices against contract terms.",
    accentDark: "var(--color-study-axiom-background)",
    heroZoomAt: [531, 560],
    heroScreenCaption: "Axiom CI shows three invoice charges on the left and the supplier’s original PDF on the right.",
    question: "How would you prove a bill was wrong?",
    context: "Imagine a supplier bills the standard rate and the system flags a missing discount. Before questioning the bill, you need to check whether the discount applied to this service on the day the work was done.",
    ownership: [
      {
        title: "Where I started",
        body: "My manager brought me the business requirements for catching billing errors. We knew what the AI should flag, but we hadn’t worked out how a reviewer would decide whether to challenge a supplier."
      },
      {
        title: "What I owned",
        body: "I was the sole designer and front-end developer. I mapped the path from a flagged charge to the supporting documents, then designed and built every screen, down to the table controls and status labels."
      }
    ],
    workflowIntro: "A wider table would show more columns. I gave some of that space to the original document so reviewers could check a date or charge without losing their place. They can expand either side when they need more room.",
    tabs: [
      {
        label: "Contract",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105033.png",
        detail: [42, 156, 1832, 795],
        sourceCheck: { field: [402, 158, 357, 86], document: [1246, 368, 327, 41] },
        zoomAt: [570, 208],
        alt: "Extracted contract dates and terms on the left, with the original service agreement on the right.",
        caption: "The extracted start date matches the agreement. Both show June 30, 2020."
      },
      {
        label: "Invoice",
        image: axiom.heroScreenUrl,
        detail: [42, 158, 1832, 795],
        sourceCheck: { field: [1263, 174, 301, 86], document: [1391, 859, 247, 23] },
        zoomAt: [1399, 204],
        alt: "Invoice lines with page references and review status beside the invoice PDF and its page controls.",
        caption: "The CA$1,920.92 subtotal matches the PDF. The three visible charges add up to less, so I’d check what’s included."
      }
    ],
    researchTitle: "Is CA$200 too much for labour?",
    research: "Axiom CI couldn’t find a contract rate for this line. Treating the missing price as zero would make the entire CA$200 look like an overcharge.",
    researchResponse: "I used a dash for the difference and marked the line “Rate Match Required.” Compare it with the truck and operator charges to see how the decision changes.",
    invoiceLines: [
      {
        label: "Labourer", billedCents: 20000, expectedCents: null,
        explanation: "Find the agreed rate first. Until then, there’s no way to tell whether the charge is correct."
      },
      {
        label: "Truck", billedCents: 82500, expectedCents: 0,
        explanation: "The expected amount is zero. Check whether the contract allows a separate truck charge before disputing it."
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
          "I put the rate warning beside the suggestion. Looking back, the score still stands out more. In the version I’d test next, the missing rate comes first and the score says exactly what it covers."
        ],
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104822.png",
        detail: [590, 448, 884, 210],
        zoomAt: [802, 540],
        alt: "The supplier mapping screen shows a 100% item match and a missing contract rate beneath the suggested item.",
        caption: "The first suggestion shows 100% confidence beside a missing rate.",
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
        detail: [55, 331, 1807, 352],
        zoomAt: [382, 582],
        alt: "The dashboard separates detected differences from reviewed amounts and supplier credits.",
        caption: "These figures illustrate the review process. They don’t represent measured savings for Borouge."
      }
    ],
    evidenceTitle: "What went live",
    evidenceNote: "Borouge’s procurement and finance teams can trace a flagged charge back to the supplier’s documents, review the difference and track a credit through to recovery. I designed and implemented that workflow across the application.",
    reflection: "A reviewer can disagree with a flag for a good reason. I wanted them to be able to point to the exact date, rate or line on the bill that explains why.",
    measurementPlan: "I’d give reviewers a valid charge, a missed discount and an item the AI matched with high confidence but couldn’t price. I’d compare the two warning designs and watch for both missed overcharges and unnecessary disputes."
  }
];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((cs) => cs.slug === slug);
}
