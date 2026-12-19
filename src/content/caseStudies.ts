import { axiom, tradeCenter, type ProjectSummary } from "./projects";

export interface StudyScreen {
  image: string;
  alt: string;
  caption: string;
  /** Detail in source pixels. Enlarging always opens the complete, original screen. */
  detail?: [left: number, top: number, width: number, height: number];
  /** Focal point for keyboard and toolbar zoom on narrow screens, in source pixels. */
  zoomAt?: [x: number, y: number];
}

export interface Decision extends StudyScreen {
  title: string;
  rowExample?: { label: string; collapsed: StudyScreen };
  body: string[];
}

export interface Comparison {
  label: string;
  desc: string;
  beforeImage: string;
  beforeAlt: string;
  beforeCaption: string;
  afterImage: string;
  afterAlt: string;
  afterCaption: string;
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
  pilotQuote?: string;
  insights?: { title: string; body: string }[];
  invoiceLines?: { label: string; billedCents: number; expectedCents: number | null; explanation: string }[];
  decisionsTitle: string;
  decisions: Decision[];
  beforeAfter?: Comparison[];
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
    users: "10,000+ crew members",
    timing: { label: "Delivery", value: "Two-week sprints" },
    lede: "United pilots sometimes had just minutes to claim a trip. I led the redesign of the board they use to compare flights, check crew assignments and decide whether a trade fits their schedule.",
    seoDescription: "How Akhil Vanga redesigned United Airlines’ Trade Center so pilots could compare trips, check crew assignments and see how a trade fit their schedule.",
    accentDark: "var(--color-study-ccs-background)",
    heroZoomAt: [1450, 566],
    heroScreenCaption: "The Trade Board shows available trips alongside the pilot’s calendar.",
    question: "Would this trip work for me?",
    context: "A pilot looking at an open trip needs to know when they’ll be home, what they’ll earn and which flights they’ll operate. The answers used to be split between a calendar and a separate trading app. Every trip they checked meant another round of switching back and forth.",
    ownership: [
      {
        title: "My role",
        body: "As the lead designer, I mapped how pilots searched for trips, built the prototypes in Figma and tested them with pilots. I stayed involved through development and checked the working screens with engineers."
      },
      {
        title: "Who I worked with",
        body: "Product owners, engineers and pilot union representatives helped me check the designs against real scheduling rules. We rolled out changes in stages so crews could keep using the board between releases."
      }
    ],
    researchTitle: "What made pilots hesitate?",
    pilotQuote: "I accepted a trip thinking I was flying it. I was DHing the whole first leg.",
    research: "In moderated sessions in Cleveland, Chicago and Houston, some pilots hesitated to click. They weren’t sure which buttons would show more information and which would change their schedule. I compared what I saw in the sessions with the complaints in our backlog.",
    insights: [
      {
        title: "The same setup every day",
        body: "Every time pilots signed in, they had to enter their base, aircraft and seat again. That could take 30 to 40 seconds before they even saw a useful list."
      },
      {
        title: "Losing their place",
        body: "Opening the details took pilots off the board. When they came back, they had to find the same trip again."
      },
      {
        title: "Two letters people missed",
        body: "“DH” stands for deadhead. The pilot rides as a passenger to get to another assignment. A complaint about how easy it was to miss that label had been in the backlog for 18 months."
      }
    ],
    decisionsTitle: "What deserved space on the board?",
    decisions: [
      {
        title: "Open a trip without leaving the list",
        body: [
          "Showing every leg, layover and crew member would make the board hard to scan. A separate details page made comparison harder. I kept one line per trip and let pilots expand the one they were considering.",
          "The expanded row shows the duty timeline, crew and passenger details. Closing it returns the pilot to the same place in the list. Submitting a request is a separate action."
        ],
        image: "/images/trips tab expanded showing crew.png",
        zoomAt: [1410, 915],
        alt: "Trip V5031 expanded with the Crew tab open next to the pilot’s calendar.",
        caption: "The crew list opens under V5031. The calendar and trip number stay in place.",
        rowExample: {
          label: "trip V5031",
          collapsed: {
            image: tradeCenter.heroScreenUrl,
            zoomAt: [1320, 549],
            alt: "Trip V5031 at the top of the Trade Board, beside the calendar.",
            caption: "Watch the first row and the calendar as you open the crew list."
          }
        }
      },
      {
        title: "Make it clear who’s flying",
        body: [
          "A single flight can carry both working crew and pilots traveling as passengers. A trip-level label alone wouldn’t tell a pilot which assignment was theirs.",
          "I put a high-contrast DH badge on each affected crew row. That let us address a long-standing complaint in one sprint, using the table pilots already knew."
        ],
        image: "/images/inspecting a trip fromc ategory summary.png",
        detail: [1774, 1104, 856, 492],
        zoomAt: [2578, 1500],
        alt: "The Crew tab shows two DH badges at the right edge of individual crew rows.",
        caption: "The two DH badges mark who’s traveling as a passenger on this leg."
      },
      {
        title: "Start with the filters pilots use most",
        body: [
          "We already knew a Cleveland-based 737 captain’s base, aircraft and seat. All three were in their profile, yet the board asked for them every morning.",
          "I used the profile to fill in the starting filters and kept them visible and editable. The same filter panel works on the Trade Board and in Category Summary."
        ],
        image: "/images/filter modal to filter trip list.png",
        alt: "Filter panel with Cleveland, 737 and Captain selected alongside a calendar.",
        caption: "CLE, 737 and Captain are filled in before the pilot makes a selection."
      },
      {
        title: "Show the rest of the month",
        body: [
          "A trip can look good on its own and still create a conflict with an existing assignment. Pilots needed to check the full scheduling period before making a request.",
          "I put open trips at the top of a timeline and kept totals for flight time, time away from base and pay in view. The system still checks rest requirements, qualifications and union rules."
        ],
        image: "/images/category summary.png",
        alt: "Category Summary timeline with open trips above scheduled assignments and running totals.",
        caption: "Open trips sit above the pilot’s schedule so it’s easy to spot an overlap."
      },
      {
        title: "Let pilots choose what fits on each device",
        body: [
          "The old setup asked pilots to enter column widths in pixels and save before they could see the result. I also had to work within United’s design system, shared by more than 12 applications.",
          "I designed a single layout editor with a live preview for the Trade Board, Category Summary and Open Trip Alerts. Pilots can reorder optional fields for each device. Required information stays in place."
        ],
        image: "/images/modal-new.png",
        alt: "Trip customization with a live preview, device tabs and reorderable fields.",
        caption: "A pilot can keep more detail on desktop and choose a shorter layout for a phone."
      }
    ],
    beforeAfter: [
      {
        label: "Trip board",
        desc: "I brought reserve availability onto the board so pilots could check it alongside the trips they were considering.",
        beforeImage: "/images/pool-display-old.png",
        beforeAlt: "Legacy pool display with a monthly calendar and reserve counts",
        beforeCaption: "The calendar showed reserve counts by day. Pilots had to go elsewhere for pay and trip details.",
        afterImage: "/images/trips tab.png",
        afterAlt: "CCS+ Trade Board showing 217 trips",
        afterCaption: "Pilots can compare time away, pay and layovers on the same screen as availability."
      },
      {
        label: "Column settings",
        desc: "I replaced pixel widths with a preview that updates as pilots change the layout.",
        beforeImage: "/images/modal-old.png",
        beforeAlt: "Legacy customization modal with checkboxes and manual width inputs",
        beforeCaption: "Pilots set widths by hand and saw the result after saving.",
        afterImage: "/images/modal-new.png",
        afterAlt: "CCS+ Customize Trip Info with a live preview and device tabs",
        afterCaption: "The preview shows which fields will fit on each device before the pilot saves."
      },
      {
        label: "Reserve availability",
        desc: "I grouped the list by date so pilots could start with the day they cared about.",
        beforeImage: "/images/rad-old.png",
        beforeAlt: "Legacy RAD table with ungrouped rows and a manual date input",
        beforeCaption: "The old list mixed dates together and required a typed date code.",
        afterImage: "/images/rad-new.png",
        afterAlt: "CCS+ Reserves Available with date groups and dropdown filters",
        afterCaption: "Pilots can expand one date, narrow the list by reserve type and leave other dates closed."
      }
    ],
    evidenceTitle: "What changed for pilots",
    evidenceNote: "Pilots could check a trip in place and return to the same row. Feedback from the sessions suggested that evaluating a trip took about 65% less time. We didn’t time the same task in both versions, so the figure is an estimate.",
    reflection: "I spent a lot of time on the board layout, but the two-letter DH badge sticks with me. We already had the right information. The problem was where a pilot had to look for it.",
    measurementPlan: "I’d ask pilots to compare the same trips in both versions. Half would start with the old board. I’d time the decision and check whether they spotted every passenger leg and scheduling conflict."
  },
  {
    ...axiom,
    platform: "Web application",
    users: "Procurement, accounts payable and finance",
    timing: { label: "Duration", value: "6 weeks" },
    lede: "In one sample invoice, the AI suggests an item with 100% confidence. The contract price is still missing. I designed a way for reviewers to catch that gap before they approve a charge.",
    seoDescription: "Inside Akhil Vanga’s six-week Axiom CI design proposal for checking AI matches against contracts and tracing flagged invoice charges back to their source.",
    accentDark: "var(--color-study-axiom-background)",
    heroZoomAt: [485, 594],
    heroScreenCaption: "An invoice with three line items beside the original PDF. The last line needs a contract rate.",
    question: "When should we call the supplier?",
    context: "A flagged charge might mean a supplier billed too much. It might also mean the system used the wrong contract or couldn’t find a rate. Before calling the supplier, the reviewer needs to explain what’s wrong and point to the line in the agreement that proves it.",
    ownership: [
      {
        title: "My role",
        body: "I mapped how an invoice moves from supplier setup to review and follow-up. I designed the queues, contract views, line-item comparisons and the states people see when data is missing."
      },
      {
        title: "Where I drew the line",
        body: "I worked on how people would check a suggested match. That meant deciding when to show the score, where to put the source document and which decisions needed a person. Model development and evaluation were outside my role."
      }
    ],
    researchTitle: "What’s the difference between zero and a missing price?",
    research: "The expected total for the truck is zero. For labour, the contract rate is missing. If I displayed both as zero, it would look as though the supplier had overcharged us CA$200 for labour. Try switching between the three charges to see how the difference changes.",
    invoiceLines: [
      {
        label: "Labourer", billedCents: 20000, expectedCents: null,
        explanation: "The contract rate is missing. The reviewer needs to find it before deciding whether the charge is correct."
      },
      {
        label: "Truck", billedCents: 82500, expectedCents: 0,
        explanation: "The expected total is zero. The full CA$825 is flagged for review. The reviewer still needs to check why."
      },
      {
        label: "Operator", billedCents: 28477, expectedCents: 35635,
        explanation: "The supplier billed CA$71.58 less than expected. A difference can go either way."
      }
    ],
    decisionsTitle: "How I designed the review",
    decisions: [
      {
        title: "Show what the confidence score means",
        body: [
          "The invoice calls the equipment “Wet Vac Tridrive.” The AI suggests “Wet Vac Truck Regular” from the contract, with 100% confidence.",
          "The score describes the suggested item match. It tells us nothing about the price. I put the missing rate beside the suggestion so a reviewer could investigate before accepting it."
        ],
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104822.png",
        detail: [590, 446, 854, 327],
        zoomAt: [765, 541],
        alt: "Alias Builder shows a 100% suggestion and an unmatched contract rate on the same row.",
        caption: "The first row shows “100%” and “Contract Rate Not Found” at the same time."
      },
      {
        title: "Leave the amount unknown when the rate is missing",
        body: [
          "The person checking the invoice needs to know why a comparison is missing. A blank cell could look like a loading error or a skipped step.",
          "I used dashes for the expected amount and the difference, added “Rate Match Required” and kept the original invoice beside the table. The reviewer can check the charge while they look for the rate."
        ],
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105311.png",
        detail: [43, 353, 1103, 315],
        zoomAt: [506, 597],
        alt: "Invoice detail showing CA$200 for Labourer and dashes for the expected amount and difference.",
        caption: "Compare the Operator row, which has a rate, with the Labourer row, which needs one."
      },
      {
        title: "Separate supplier issues from invoice questions",
        body: [
          "I considered one queue for everything. It would give people a single place to start, but a change to a supplier agreement could easily get buried among individual charges.",
          "I split the work into contract and invoice queues. Both show status and ownership, so someone moving between the two can still tell who needs to act."
        ],
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104638.png",
        alt: "Contract Actions and Invoice Actions sit side by side in the action queue.",
        caption: "In this example, six tasks relate to contracts and 23 to individual invoices."
      },
      {
        title: "Make the import easy to check",
        body: [
          "Choosing the wrong supplier records or date range can cast doubt on every result that follows. I broke setup into three steps so the person starting the import can inspect those choices.",
          "The supplier, documents and time period stay visible before processing starts. It’s an extra check at the point where a mistake could affect many invoices."
        ],
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104745.png",
        alt: "Supplier workspace with document selection, date range and load status.",
        caption: "Reviewers can check which records they’re about to load for the selected supplier."
      },
      {
        title: "Separate a flag from a decision",
        body: [
          "The word “deviation” describes a difference between two amounts. It doesn’t tell a supplier that they owe money.",
          "I used separate fields for the system status and the reviewer’s action, with a legend that explains each term. I’d test whether people can explain the difference without opening the legend."
        ],
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105326.png",
        alt: "Invoice legend explaining line-item statuses, review actions and flags.",
        caption: "The legend gives reviewers a common reference when they discuss a flagged line."
      }
    ],
    tabs: [
      {
        label: "Queue",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104707.png",
        alt: "Axiom CI invoice actions queue showing pending operational work",
        caption: "Start with the invoice actions that still need a reviewer. Contract changes have their own queue."
      },
      {
        label: "Contract",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105033.png",
        alt: "Axiom CI contract detail with evidence, extraction confidence, and source document in view",
        caption: "Check the effective dates and compare the extracted terms with the original document."
      },
      {
        label: "Invoices",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105212.png",
        alt: "Axiom CI invoice list showing dates, amounts, contract links, and deviation state",
        caption: "Find the relevant invoice by supplier, amount and status, then check its linked agreement."
      },
      {
        label: "Follow-up",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105351.png",
        alt: "Axiom CI insights and value lifecycle dashboard",
        caption: "The proposed dashboard separates potential discrepancies from amounts that have actually been recovered. The figures are examples."
      }
    ],
    evidenceTitle: "What I’d test before launch",
    evidenceNote: "The proposal covers the process from importing supplier records to following up on a disputed charge. The figures on screen are examples. I still need to test whether reviewers can spot a bad match and send it to the right team.",
    reflection: "The 100% score still bothers me. It’s easier to spot than the missing-rate message underneath it. I’d try giving the missing rate more visual weight and see whether that changes which action people take.",
    measurementPlan: "I’d give reviewers three invoices. One has a valid match, one has a missing rate and one suggests the wrong item with high confidence. I’d watch what they check, record mistaken approvals and time how long it takes to route each exception."
  }
];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((cs) => cs.slug === slug);
}
