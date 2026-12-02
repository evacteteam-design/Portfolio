export interface CaseStudy {
  slug: string;
  title: string;
  subtitle: string;
  client: string;
  year: string;
  role: string;
  platform: string;
  users: string;
  duration: string;
  impactHeadline: string;
  lede: string;
  seoDescription: string;
  tags: string[];
  accentColor: string;
  accentDark: string;
  heroScreenUrl: string;
  heroScreenCaption: string;
  previewImage: string;
  sections: CaseStudySection[];
  stats: Stat[];
  insights: Insight[];
  process: ProcessStep[];
  decisions: Decision[];
  constraints: Constraint[];
  impact: ImpactMetric[];
  ownership: { title: string; body: string }[];
  evidenceNote: string;
  measurementPlan: string;
  reflection: string;
  beforeAfter?: BeforeAfter[];
  contextTail?: string;
  researchTail?: string;
  tabs?: StudyTab[];
}

export type StudyTabId = "problem" | "solution" | "challenge" | "summary";

export interface StudyTab {
  id: StudyTabId;
  title: string;
  body: string;
  image: string;
  alt: string;
  captionTitle: string;
  captionBody: string;
  imageUrl?: string;
}

export interface CaseStudySection {
  id: string;
  label: string;
  number: string;
  title: string;
  titleAccent?: string;
  body: string[];
  quote?: { text: string; cite: string };
}

export interface Stat {
  value: string;
  suffix?: string;
  description: string;
  caveat?: string;
  barColor: string;
}

export interface Insight {
  number: string;
  title: string;
  body: string;
  quote?: string;
}

export interface ProcessStep {
  number: string;
  title: string;
  body: string;
}

export interface Decision {
  number: string;
  label: string;
  title: string;
  body: string[];
  impact: string;
  flip?: boolean;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  imageUrl?: string;
}

export interface Constraint {
  title: string;
  body: string;
}

export interface ImpactMetric {
  value: string;
  suffix?: string;
  label: string;
  caveat?: string;
}

export interface DeltaItem {
  type: "bad" | "good";
  text: string;
}

export interface BeforeAfter {
  label: string;
  desc: string;
  beforeImage: string;
  beforeAlt: string;
  beforeLabel: string;
  beforeCaption: string;
  afterImage: string;
  afterAlt: string;
  afterLabel: string;
  afterCaption: string;
  afterUrl?: string;
  deltaBefore: DeltaItem[];
  deltaAfter: DeltaItem[];
}

export const caseStudies: CaseStudy[] = [
  {
    slug: "ccs-trade-center",
    title: "CCS+ Trade Center",
    seoDescription: "A redesign of United Airlines' pilot scheduling experience, with clearer trip details and fewer repetitive steps for more than 10,000 crew members.",
    subtitle: "Redesigning how pilots compare and trade trips",
    client: "United Airlines",
    year: "2023–2026",
    role: "Lead UX/UI Designer",
    platform: "Desktop · Tablet · Mobile",
    users: "10,000+ crew",
    duration: "2 years · 6+ sprints",
    impactHeadline: "Trip scheduling workflow",
    tags: ["United Airlines", "2023–2026", "Lead UX/UI Designer", "10,000+ Pilots", "Enterprise · Internal Tool"],
    accentColor: "#4BA3E3",
    accentDark: "#002244",
    heroScreenUrl: "/images/ccs-hero.png",
    heroScreenCaption: "ccsplus.ual.com / trade-center / trips. Trade Board, 217 trips",
    previewImage: "/images/ccs-preview.png",
    lede: "I led UX for the CCS+ Trade Center redesign. The work focused on reducing repeated filter setup, keeping trip details in view, and showing schedule context before pilots made a trade.",
    ownership: [
      {
        title: "My role",
        body: "I led the UX work from workflow definition and information architecture through prototypes, detailed UI, and implementation specifications. This was an individual design role, not management of a design team.",
      },
      {
        title: "The problem: lost context",
        body: "Repeated filter setup delayed the work, page changes interrupted comparisons, and hard-to-see flight-type indicators made trips harder to assess. I worked on these connected problems together.",
      },
      {
        title: "The trade-off: detail without extra pages",
        body: "Showing every detail in the table would make it harder to scan. Moving details to another page would interrupt comparisons. Inline expansion keeps the board compact and lets pilots inspect a trip in place.",
      },
      {
        title: "One customization pattern",
        body: "Trip customization appears in Trade Board, Category Summary, and Open Trip Alerts. I designed one configurable component for all three, with the same required fields, optional columns, and device settings.",
      },
    ],
    evidenceNote: "The screens and decisions demonstrate the redesigned workflow. The ~65% trip-evaluation time reduction is an estimate based on pilot feedback sessions, not a controlled before-and-after benchmark. The 217-trip count describes an example screen, not an outcome metric. No broader business savings or cross-team adoption is claimed.",
    measurementPlan: "To validate the estimate, compare the same trip-evaluation tasks before and after the redesign, recording completion time, errors, and task success. Separately evaluate filter corrections and comprehension of deadhead indicators. These are proposed next steps, not completed measurements.",
    reflection: "A small indicator and a shared configuration pattern can matter as much as a larger view redesign. I would strengthen the next iteration by establishing a task-performance baseline before delivery, so qualitative feedback and measured improvement can be evaluated separately.",
    contextTail: "The Trade Center is where pilots review and trade trips.",
    sections: [
      {
        id: "context",
        label: "Context",
        number: "01",
        title: "One platform.",
        titleAccent: "10,000+ crew.",
        body: [
          "CCS+ is United Airlines' internal scheduling platform. It replaced two separate tools: the <strong>Crew Communication System</strong>, an internal calendar from the 1990s, and <strong>Crew Companion</strong>, a third-party trading app. Neither worked well on mobile, and the two systems were not connected.",
          "The <strong>Trade Center</strong> is where pilots trade trips, pick up open time, submit requests, and verify schedule legality. The design needed to support repeated, time-sensitive decisions without making pilots rebuild their context.",
          "The scheduling window can be only <strong>a few minutes</strong>. When a trip opens, pilots have to assess it quickly. Before filtering, they spent about 30 seconds setting up their preferences again, time that could affect their chance to claim a trip.",
        ],
        quote: {
          text: "Before CCS+, the tools were so outdated that pilots had to switch between two separate apps just to complete one task. There was no trust in the system. They were scared to click things.",
          cite: "Research finding across CLE, ORD, IAH pilot base sessions",
        },
      },
      {
        id: "research",
        label: "Research & Discovery",
        number: "02",
        title: "Pilots knew the tools.",
        titleAccent: "They still hesitated to click.",
        body: [
          "In sessions at several bases, pilots understood what the app was meant to do. The problem was confidence. Some paused over buttons because they worried a click might trigger an action they could not undo.",
        ],
      },
      {
        id: "process",
        label: "Design Process",
        number: "04",
        title: "From requirements to",
        titleAccent: "implementation.",
        body: [
          "I worked through requirements, information architecture, prototypes, and implementation details. I documented the interaction rules so the team could carry the decisions into development.",
        ],
      },
      {
        id: "decisions",
        label: "Key Design Decisions",
        number: "05",
        title: "Five decisions in",
        titleAccent: "the redesign.",
        body: [
          "I based these decisions on research sessions, complaint logs, and feedback from testing.",
        ],
      },
      {
        id: "constraints",
        label: "Constraints",
        number: "06",
        title: "Constraints that shaped",
        titleAccent: "the work.",
        body: [
          "The redesign had to fit United's established design system, account for complex scheduling rules, and ship on a tight timeline without interrupting service for pilots.",
        ],
      },
    ],
    stats: [
      { value: "10k", suffix: "+", description: "Crew members in the project scope", barColor: "#4BA3E3" },
      { value: "217", description: "Trips shown on the example board", barColor: "#E8A020" },
      { value: "~65", suffix: "%", description: "Estimated reduction in trip evaluation time", caveat: "Based on pilot feedback sessions", barColor: "#4BA3E3" },
      { value: "18", suffix: "mo", description: "Time the deadhead issue was in the backlog", barColor: "#D94F4F" },
    ],
    insights: [
      {
        number: "01",
        title: "Information overload, no hierarchy",
        body: "Hundreds of trips with identical visual weight. New trips, changed trips, and stale data looked exactly the same. Pilots scrolled endlessly.",
        quote: "I can't tell which trips just opened up. Everything looks the same.",
      },
      {
        number: "02",
        title: "Filter state reset every session",
        body: "Pilots had to enter their base, aircraft, and position at the start of every session. Many repeated the same three steps every day.",
        quote: "I reset these filters every day. It's muscle memory, but not the good kind.",
      },
      {
        number: "03",
        title: "18 months of deadhead complaints",
        body: "Pilots couldn't reliably distinguish deadhead (positioning) flights from operating ones. The DH indicator existed but was visually buried.",
        quote: "I accepted a trip thinking I was flying it. I was DHing the whole first leg.",
      },
    ],
    process: [
      {
        number: "01",
        title: "Requirements & Stakeholder Alignment",
        body: "Decomposed business requirements with product owners, engineers, and pilot union liaisons. Mapped every use case against real pilot workflows observed in research.",
      },
      {
        number: "02",
        title: "Wireframes & Information Architecture",
        body: "Low-fidelity structuring of every screen. Established information hierarchy, interaction patterns, and navigation flows before any visual design began.",
      },
      {
        number: "03",
        title: "High-Fidelity Design & Prototyping",
        body: "Pixel-level Figma designs with interactive prototypes. Validated with pilots via moderated usability sessions at CLE, ORD, and IAH bases.",
      },
      {
        number: "04",
        title: "Engineering Handoff & QA",
        body: "Detailed specs with redlines, token references, and edge-case documentation. Stayed embedded with engineering through implementation for real-time decisions.",
      },
    ],
    decisions: [
      {
        number: "01",
        label: "Smart Filter Defaults",
        title: "Start with the pilot's saved settings",
        body: [
          "Pilots use a base, aircraft type, and seat position. Before the redesign, they entered these again at the start of each session. For example, a pilot based in CLE, flying a 737 as Captain, spent 30 to 40 seconds on setup before getting to the task.",
          "The redesign pulls these from the pilot's profile and pre-loads on session start. The filter modal uses a single configurable template component working identically across Trade Board and Category Summary.",
        ],
        impact: "Profile-based defaults remove repeated base, equipment, and position entry. Actual time saved needs task-level measurement.",
        image: "/images/filter modal to filter trip list.png",
        imageCaption: "Filter panel: CLE/737/Captain pre-populated from pilot profile. Full calendar context, availability toggles, save-as-template.",
        imageUrl: "Filter trip list modal",
      },
      {
        number: "02",
        label: "Inline Expansion",
        title: "Full trip detail without leaving the board",
        body: [
          "Pilots had to leave the board to see flight legs, crew, or pay, and they lost their place when they came back. That made comparison harder and added to their concern about taking the wrong action.",
          "The redesigned board opens trip details below the selected row. Pilots can review the duty timeline, crew seniority, passenger count, and layovers without leaving the board.",
        ],
        impact: "Pilots can inspect and compare trips without losing their place or submitting a change.",
        flip: true,
        image: "/images/trips tab expanded showing crew.png",
        imageCaption: "Trip V5031 with duty legs, crew roles, open slots, and block times, shown in the board.",
        imageUrl: "Trade Board / V5031 expanded inline",
      },
      {
        number: "03",
        label: "Deadhead Clarity",
        title: "Fixing the deadhead issue in one sprint",
        body: [
          "Deadhead (DH) flights are positioning legs where the pilot rides as a passenger. Mistaking one for an operating flight can lead to incorrect expectations about workload, pay, or the schedule.",
          "The complaint had sat in the backlog for 18 months. The fix: a persistent, high-contrast DH badge on every deadheading crew member, impossible to miss regardless of scan speed.",
        ],
        impact: "Made deadhead status persistent and visually distinct, addressing the reported complaint with a targeted one-sprint change. The change in error rate is not quantified here.",
        image: "/images/inspecting a trip fromc ategory summary.png",
        imageCaption: "Crew tab with DH badges to distinguish deadheading crew from operating crew.",
        imageUrl: "Category Summary / V5368 crew tab",
      },
      {
        number: "04",
        label: "Bid-Period Context",
        title: "Check the full bid period before trading",
        body: [
          "The Trade Board showed one trip at a time, so pilots could not easily see how a trade might affect the rest of the bid period. Some conflicts only became clear after they submitted a request.",
          "Category Summary adds a Gantt-style view of the full bid period, with open trips at the top. A footer shows live BLK, TAFB, and LPV totals.",
        ],
        impact: "The full bid period and live pay totals are visible while pilots compare trips. Open trips stay at the top of the list.",
        flip: true,
        image: "/images/category summary.png",
        imageCaption: "Full bid-period view with live totals: BLK 50:22, TAFB 163:32, and LPV $35,919.",
        imageUrl: "Category Summary / March bid period",
      },
      {
        number: "05",
        label: "Design Systems",
        title: "One customization pattern across three screens",
        body: [
          "The Customize Trip Info modal appears in Trade Board, Category Summary, and Open Trip Alerts. I used one configurable component in all three places instead of creating three separate versions.",
          "Pilots can set up Desktop, Tablet, and Mobile layouts, keep required columns in place, reorder optional columns, and preview the result before saving.",
        ],
        impact: "One configuration model across three product contexts, rather than three separate interaction models. Engineering time savings are not quantified here.",
        image: "/images/modal-new.png",
        imageCaption: "One component: Desktop/Tablet/Mobile tabs. Live preview. 22 configurable fields. Required fields locked. Drag-and-drop reordering.",
      },
    ],
    constraints: [
      { title: "Established design system", body: "The work used United's internal component library and needed to fit patterns shared across more than 12 applications." },
      { title: "Complex business rules", body: "Trip legality depends on FAA rest requirements, union rules, equipment qualifications, and seniority. The system checks these rules in real time." },
      { title: "Compressed timeline", body: "Major features shipped in two-week sprints, with stakeholder demos each cycle." },
      { title: "No downtime", body: "More than 10,000 pilots use CCS+ every day. Releases had to remain compatible with existing workflows and avoid service interruptions." },
    ],
    impact: [
      { value: "10k", suffix: "+", label: "Crew members in project scope" },
      { value: "~65", suffix: "%", label: "Estimated trip-evaluation time reduction", caveat: "Pilot feedback estimate, not a controlled benchmark" },
      { value: "18", suffix: "mo", label: "Deadhead complaint before the fix" },
      { value: "3", label: "Contexts sharing one customization pattern" },
    ],
    beforeAfter: [
      {
        label: "Pilot Pool Display",
        desc: "Pilots can check reserve pool availability from the Trade Board without switching apps or leaving the page.",
        beforeImage: "/images/pool-display-old.png",
        beforeAlt: "Legacy pool display with a monthly calendar and reserve counts",
        beforeLabel: "Before: Crew Communication System",
        beforeCaption: "Legacy: Static monthly calendar grid showing raw reserve counts. No trip visualization, no pay data, no sorting.",
        afterImage: "/images/trips tab.png",
        afterAlt: "CCS+ Trade Board showing 217 trips",
        afterLabel: "After: CCS+ Trade Board",
        afterCaption: "Reserve availability, block time, TAFB, pay, layovers, and RT/DH badges appear with the trips. The example shows 217 trips.",
        afterUrl: "ccsplus.ual.com / trade-center / trips",
        deltaBefore: [
          { type: "bad", text: "Calendar grid with no trip details" },
          { type: "bad", text: "No pay data without navigating away" },
          { type: "bad", text: "No sorting or filtering available" },
        ],
        deltaAfter: [
          { type: "good", text: "Reserve pool shown in the Trade Board" },
          { type: "good", text: "Block, TAFB, pay, layovers visible per row" },
          { type: "good", text: "RT and DH badges instantly signal trip type" },
        ],
      },
      {
        label: "Trip Customization",
        desc: "Pilots set column widths with pixel values and had no preview. The redesign adds a live preview, drag-and-drop, and layouts for each device.",
        beforeImage: "/images/modal-old.png",
        beforeAlt: "Legacy customization modal with checkboxes and manual width inputs",
        beforeLabel: "Before: Crew Companion",
        beforeCaption: "Legacy: Static checkbox list with manual pixel-width inputs. No live preview, no drag-and-drop, no multi-device support.",
        afterImage: "/images/modal-new.png",
        afterAlt: "CCS+ Customize Trip Info with a live preview and device tabs",
        afterLabel: "After: CCS+ Customize Trip Info",
        afterCaption: "A live preview, device tabs, draggable optional fields, and locked required fields in one shared component.",
        deltaBefore: [
          { type: "bad", text: "Manual width inputs with no preview" },
          { type: "bad", text: "Changes visible only after saving and refreshing" },
          { type: "bad", text: "Single layout for all devices" },
        ],
        deltaAfter: [
          { type: "good", text: "Live trip bar preview updates as you configure" },
          { type: "good", text: "Desktop / Tablet / Mobile breakpoint tabs" },
          { type: "good", text: "Drag-and-drop with numbered positions" },
        ],
      },
      {
        label: "Reserves Available (RAD)",
        desc: "I grouped availability by date, added collapsible reserve types and dropdown filters, and matched the CCS+ table patterns.",
        beforeImage: "/images/rad-old.png",
        beforeAlt: "Legacy RAD table with ungrouped rows and a manual date input",
        beforeLabel: "Before: Legacy RAD",
        beforeCaption: "Legacy: Flat, ungrouped data table. No date grouping, no collapsible sections. Manual ddmmyy text input as the only filter.",
        afterImage: "/images/rad-new.png",
        afterAlt: "CCS+ Reserves Available with date groups and dropdown filters",
        afterLabel: "After: CCS+ Reserves Available",
        afterCaption: "CCS+: Date-grouped collapsible sections with reserve type sub-groups (LSR, SC, FSB), dropdown filters, consistent with CCS+ table system.",
        afterUrl: "ccsplus.ual.com / trade-center / reserves-available",
        deltaBefore: [
          { type: "bad", text: "Rows were not grouped by date" },
          { type: "bad", text: "Manual ddmmyy text input only" },
          { type: "bad", text: "Visually disconnected from CCS+" },
        ],
        deltaAfter: [
          { type: "good", text: "Date-grouped, collapsible sections" },
          { type: "good", text: "Dropdown filters with multi-field search" },
          { type: "good", text: "Consistent with CCS+ design system" },
        ],
      },
    ],
  },
  {
    slug: "axiom-ci",
    title: "Axiom CI",
    seoDescription: "Explore Akhil Vanga's UX case study for Axiom CI: AI-assisted contract and invoice review built around evidence, confidence, and clear commercial decisions.",
    subtitle: "A clearer way to review contracts and invoices",
    client: "Enterprise procurement workflow",
    year: "2026",
    role: "Lead Product Designer",
    platform: "Enterprise web application",
    users: "Procurement · Accounts Payable · finance teams",
    duration: "6 weeks",
    impactHeadline: "Contract and invoice review",
    tags: ["AI UX", "Contract Intelligence", "Procurement", "Enterprise Workflow", "Recovery Ops"],
    accentColor: "#56B7F8",
    accentDark: "#061A2E",
    heroScreenUrl: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104638.png",
    heroScreenCaption: "Axiom CI / contract actions / pending review queue",
    previewImage: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104638.png",
    lede: "Axiom CI is designed to help teams find contract and invoice discrepancies. I focused on helping reviewers see why a result appeared, check its supporting evidence, and decide what to do next.",
    ownership: [
      {
        title: "My scope: workflow and interaction design",
        body: "I mapped the review workflow and designed the action queues, supplier intake, contract context, mapping states, and invoice screens. I owned the UX and interaction model, not model accuracy or procurement team management.",
      },
      {
        title: "The priority: review before action",
        body: "Finding a discrepancy is only part of the work. I designed the screens so a reviewer can check the evidence, see where the result is uncertain, and choose what happens next.",
      },
      {
        title: "Separate queues, shared context",
        body: "One queue would mix supplier issues with invoice exceptions. Separate products would split the context. The design gives each type of work its own queue while using the same evidence, status, and ownership patterns.",
      },
      {
        title: "Consistent signals across the workflow",
        body: "Intake, mapping, and review use the same signals for confidence, unmatched data, source references, and status. This is a proposed design; adoption has not been measured.",
      },
    ],
    evidenceNote: "This study demonstrates the designed workflow and its rationale. The 29 actions, 6 contract actions, and 23 invoice actions are example interface data, not usage or performance metrics. No measured improvement in review accuracy, adoption, or recovered revenue is established by these screens.",
    measurementPlan: "Validate the design with representative procurement and finance reviewers: can they distinguish an AI suggestion from an accepted match, locate supporting evidence, and route an exception correctly? Record task success, incorrect acceptance, review time, and understanding of confidence states before making impact claims.",
    reflection: "An explainable screen does not by itself establish trust or model reliability. The next step is to test whether evidence and uncertainty remain understandable under realistic data quality and review pressure, including low-confidence and unmatched cases.",
    contextTail: "The design keeps source details beside each decision.",
    sections: [
      {
        id: "context",
        label: "Context",
        number: "01",
        title: "Reviewing contracts",
        titleAccent: "and invoices.",
        body: [
          "Procurement and finance teams review contracts, amendments, invoice lines, SAP data, and supplier activity. I focused on making discrepancies easier to inspect and act on, with the supporting information close at hand.",
          "Axiom CI was designed to bring supplier discrepancies into one workflow without automating the review itself. The screens show the finding, its source, and who needs to decide what happens next.",
          "The workflow covers supplier issues, contract mismatches, invoice exceptions, and recovery. Each screen keeps the evidence and human decision visible.",
        ],
        quote: {
          text: "The product could not stop at model-generated findings. It had to show what mattered, why it mattered, and what action completed the loop.",
          cite: "Axiom CI design brief",
        },
      },
      {
        id: "research",
        label: "Workflow Analysis",
        number: "02",
        title: "Finding a discrepancy is only the first step.",
        titleAccent: "Reviewers need to verify it.",
        body: [
          "I organized the review around three questions: <strong>What evidence supports this result? How certain is the match? Does it need a supplier-level review or an invoice-level review?</strong>",
          "Supplier issues and invoice discrepancies call for different decisions. I gave them separate action streams while keeping a clear path from an AI suggestion to a person's decision.",
          "These are design choices, not usability-study findings. Testing is still needed to see whether reviewers understand the evidence and status labels.",
        ],
      },
      {
        id: "process",
        label: "Design Process",
        number: "04",
        title: "Connecting review to",
        titleAccent: "the next step.",
        body: [
          "I mapped the steps from supplier intake and contract review through invoice triage, discrepancy review, and recovery. The screens connect those steps while keeping their different tasks distinct.",
          "Each stage has its own decision, with consistent labels for evidence, confidence, status, and ownership. The screens shown here are a design proposal, not a launched product.",
        ],
      },
      {
        id: "decisions",
        label: "Key Design Decisions",
        number: "05",
        title: "Five decisions that shaped",
        titleAccent: "the review experience.",
        body: [
          "I aimed to make each decision easier to understand without hiding the details reviewers need.",
        ],
      },
      {
        id: "constraints",
        label: "Constraints",
        number: "06",
        title: "Working with complex",
        titleAccent: "business rules.",
        body: [
          "The design brings procurement, accounts payable, and finance work into the same product. Reviewers can move between documents and decisions without switching to a separate workflow for each team.",
          "Low-confidence matches, unmatched SKUs, and missing contract references stay visible. Reviewers need to see those gaps before deciding whether to accept a suggestion.",
        ],
      },
    ],
    stats: [
      { value: "29", description: "Pending actions shown in the example", barColor: "#56B7F8" },
      { value: "6", description: "Contract actions shown", barColor: "#8ACBFF" },
      { value: "23", description: "Invoice actions shown", barColor: "#7FD6C8" },
      { value: "1", description: "Review flow shown in the design", barColor: "#B9EAF8" },
    ],
    insights: [
      {
        number: "01",
        title: "Keep the two types of work separate",
        body: "Contract issues and invoice discrepancies need different kinds of review. Separate queues make it clear which one a reviewer is opening.",
      },
      {
        number: "02",
        title: "Show evidence beside the decision",
        body: "Reviewers can inspect the source document, rate sheet, dates, and contract details without leaving the review screen.",
      },
      {
        number: "03",
        title: "Make the steps to recovery visible",
        body: "The design links spend, discrepancies, review, and recovery so teams can follow what happened at each step.",
      },
    ],
    process: [
      {
        number: "01",
        title: "Supplier intake & scope definition",
        body: "The intake flow lets a reviewer choose which invoices and documents to include, set the time period, and check readiness before loading data.",
      },
      {
        number: "02",
        title: "AI-assisted mapping & evidence review",
        body: "Alias suggestions and confidence scores appear beside invoice terms and contract details. A reviewer can then accept or reject a suggested match.",
      },
      {
        number: "03",
        title: "Contract context & lifecycle visibility",
        body: "The contract library shows document hierarchy, effective dates, OLA coverage, extraction confidence, and status alongside supplier details.",
      },
      {
        number: "04",
        title: "Deviation review & recovery tracking",
        body: "The invoice detail view puts expected and actual totals beside the case actions, so reviewers can see the current recovery status.",
      },
    ],
    decisions: [
      {
        number: "01",
        label: "Action Queue Separation",
        title: "Separate relationship actions from invoice actions",
        body: [
          "Contract issues and invoice discrepancies need different kinds of review. Putting them in one queue would make the next step less clear.",
          "The design gives contract actions and invoice actions separate queues, while keeping their status and ownership patterns consistent.",
        ],
        impact: "Each queue shows whether the open work concerns a supplier relationship or an invoice.",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104638.png",
        imageCaption: "Contract actions and invoice actions are each surfaced with distinct status, relationship, and action framing so review scope is obvious at a glance.",
        imageUrl: "Axiom CI / pending action queue",
      },
      {
        number: "02",
        label: "Guided Intake",
        title: "Let reviewers choose what to import",
        body: [
          "The supplier workspace breaks data intake into three steps: choose the documents, set the time period, and start the load.",
          "The reviewer can see what will and will not be included before the system processes the documents.",
        ],
        impact: "The selected scope and readiness status are visible before the reviewer starts the load.",
        flip: true,
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104745.png",
        imageCaption: "The supplier intake flow shows the selected scope and status at each step.",
        imageUrl: "Axiom CI / supplier workspace",
      },
      {
        number: "03",
        label: "Confidence & Traceability",
        title: "Show when a match is uncertain",
        body: [
          "A suggested match is not treated as an accepted one. Contract rates and mismatches remain open to review when the available data is uncertain.",
          "The reviewer stays responsible for the final decision and can see where a suggestion came from.",
        ],
        impact: "The interface presents AI suggestions for review instead of treating them as final decisions.",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104822.png",
        imageCaption: "Alias Builder and contract mapping show confidence, unmatched items, and who made each change.",
        imageUrl: "Axiom CI / alias builder",
      },
      {
        number: "04",
        label: "Invoice Detail Review",
        title: "Show evidence beside each invoice line",
        body: [
          "Invoice review shows expected and actual totals, line-item details, and source documents together. Reviewers can check the discrepancy without moving between several screens.",
          "The interface explains why a line was flagged and leaves the decision to the reviewer.",
        ],
        impact: "Reviewers can see the issue, its supporting information, and the available next step in one place.",
        flip: true,
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105311.png",
        imageCaption: "The invoice detail view shows the line-item calculation beside the related contract.",
        imageUrl: "Axiom CI / invoice line review",
      },
      {
        number: "05",
        label: "Language & Trust",
        title: "Use labels that leave room for review",
        body: [
          "Labels such as Deviation and review required describe a discrepancy without implying that it has been confirmed. That distinction matters when procurement, accounts payable, and suppliers discuss a case.",
          "A status legend and contextual help explain the labels where they appear, rather than assuming people already know them.",
        ],
        impact: "Reviewers can check what each status means without leaving the screen.",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105326.png",
        imageCaption: "The Invoice Legend and contextual help explain the review statuses and action types.",
        imageUrl: "Axiom CI / status legend",
      },
    ],
    constraints: [
      { title: "Different teams, shared workflow", body: "The design had to support procurement, accounts payable, finance, and supplier recovery without splitting the work across separate products." },
      { title: "Evidence for each discrepancy", body: "Reviewers need to trace a discrepancy to a contract, rate sheet, or invoice line, not just a model result or summary number." },
      { title: "Uncertain results stay visible", body: "Low-confidence matches and unmatched fields remain open for review instead of appearing as confirmed results." },
      { title: "Dense information", body: "The screens need to show contract rules, supplier relationships, and invoice details without making the information hard to scan." },
    ],
    impact: [
      { value: "Evidence", label: "Visible beside the review decision" },
      { value: "Human", label: "Acceptance separate from AI suggestion" },
      { value: "Explicit", label: "Low-confidence and unmatched states" },
      { value: "Shared", label: "Status language across designed surfaces" },
    ],
    tabs: [
      {
        id: "problem",
        title: "Reviewers need to verify a discrepancy before acting.",
        body: "The challenge was helping reviewers decide whether a discrepancy was supported by evidence and what to do next.",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 104707.png",
        alt: "Axiom CI invoice actions queue showing pending operational work",
        captionTitle: "Workflow clarity",
        captionBody: "Contract and invoice tasks appear in separate queues so reviewers can see what type of work needs attention.",
        imageUrl: "Axiom CI / action queue",
      },
      {
        id: "solution",
        title: "Keep contract and invoice details close to the review queue.",
        body: "The design puts the queue, contract context, and invoice details together so reviewers can check the source before acting.",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105033.png",
        alt: "Axiom CI contract detail with evidence, extraction confidence, and source document in view",
        captionTitle: "Evidence-first review",
        captionBody: "The contract screen keeps the source document and extracted details visible during review.",
        imageUrl: "Axiom CI / contract review",
      },
      {
        id: "challenge",
        title: "Make each invoice's status easy to check.",
        body: "The invoice list shows dates, amounts, contract links, and review status so people can find the items that need attention.",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105212.png",
        alt: "Axiom CI invoice list showing dates, amounts, contract links, and deviation state",
        captionTitle: "Status clarity",
        captionBody: "The invoice list shows review status without opening each document.",
        imageUrl: "Axiom CI / invoice triage",
      },
      {
        id: "summary",
        title: "Show what happens after a discrepancy is found.",
        body: "The design follows a discrepancy from review through supplier outreach and recovery. The screens show the proposed workflow, not measured business results.",
        image: "/images/axiom-ci-case-study/Screenshot 2026-09-14 105351.png",
        alt: "Axiom CI insights and value lifecycle dashboard",
        captionTitle: "Recovery visibility",
        captionBody: "The dashboard shows the proposed path from spend capture to recovery.",
        imageUrl: "Axiom CI / insights",
      },
    ],
  },
];

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return caseStudies.find((cs) => cs.slug === slug);
}
