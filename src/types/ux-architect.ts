import { isSystemDesign, maxLinks, type SystemDesign } from "./system-design";

export const UX_PLATFORMS = [
  "Mobile app",
  "Web SaaS",
  "Enterprise dashboard",
] as const;

export type UXPlatform = (typeof UX_PLATFORMS)[number];

export type PlatformPreference = UXPlatform | "Recommend";
export type PlanPlatform = UXPlatform | "No new software" | "System design";

export const CONTEXT_FIELDS = ["audience", "today", "success"] as const;
// A byte budget for a single provider request, never a text field limit.
export const MAX_PLAN_BYTES = 256 * 1024;
export type PlanContext = Partial<Record<(typeof CONTEXT_FIELDS)[number], string>>;

export interface UserPersona {
  archetype: string;
  context: string;
  primaryGoal: string;
  coreFrustration: string;
  keyBehavior: string;
  techComfort: string;
}

export interface JourneyStage {
  stageName: string;
  userAction: string;
  // Older plans only recorded an assumed feeling. Keep them importable.
  emotionalState?: string;
  actor?: string;
  handoff?: string;
  friction: string;
  uxOpportunity: string;
}

export const WIREFRAME_BLOCK_TYPES = [
  "header",
  "hero",
  "search",
  "metric",
  "card-grid",
  "list",
  "form",
  "chart",
  "cta",
  "tabs",
  "map",
  "media",
  "chat",
  "calendar",
] as const;

export type WireframeBlockType = (typeof WIREFRAME_BLOCK_TYPES)[number];

export const PROTOTYPE_CONTROLS = ["auto", "read", "pick", "inspect", "text", "note", "choice", "check", "number"] as const;
export type PrototypeControl = typeof PROTOTYPE_CONTROLS[number];

export interface PrototypeItem {
  amount?: number;
  dayOffset?: number;
  label: string;
  detail: string;
  status: string;
  blockedReason: string;
}

export const calculationOps = ["add", "subtract", "multiply", "divide", "percentOf", "ratioPercent", "percentChange", "average", "min", "max"] as const;
export interface Calculation {
  operation: typeof calculationOps[number];
  left: string;
  right: string;
  unit: string;
}

export interface WireframeBlock {
  calculation?: Calculation;
  type: WireframeBlockType;
  label: string;
  annotation: string;
  control?: PrototypeControl;
  required?: boolean;
  items?: PrototypeItem[];
}

export const SCREEN_OUTCOMES = ["standard", "return-to-list", "booking"] as const;
export const SCREEN_LAYOUTS = ["flow", "tracker", "inbox", "store", "compare", "analytics", "trend"] as const;
export type ScreenLayout = typeof SCREEN_LAYOUTS[number];
export type ScreenOutcome = (typeof SCREEN_OUTCOMES)[number];

// One-based diagram numbers, matching the numbered transfers in the editor and export.
export const tracePoints = ["action", "failure", "timeout", "result"] as const;
export type ScreenTrace = Record<typeof tracePoints[number], number>;
export function isScreenTrace(value: unknown, count = maxLinks): value is ScreenTrace {
  if (!isRecord(value)) return false;
  return tracePoints.every(key => {
    const n = value[key];
    return typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= count;
  });
}

export interface WireframeScreen {
  trace?: ScreenTrace;
  layout?: ScreenLayout;
  outcome?: ScreenOutcome;
  screenName: string;
  purpose: string;
  recovery: string;
  confirmation?: string;
  blocks: WireframeBlock[];
}

export interface AdviceStep {
  title: string;
  detail: string;
}

/** A recommendation with practical next steps for the product owner. */
export interface QuickAnswer {
  answer: string;
  steps: [AdviceStep, AdviceStep, AdviceStep];
}

export interface ValidationPlan {
  assumption: string;
  experiment: string;
  decision: string;
}

export interface ProductDecision {
  problem: string;
  objective: string;
  alternative: string;
  tradeoff: string;
}

export interface ProductScope {
  now: AdviceStep[];
  later: AdviceStep[];
  dependencies: string[];
}

export interface DeliveryPlan {
  stories: { story: string; criteria: string[] }[];
  risks: string[];
  metrics: AdviceStep[];
}

export interface UXArchitectureResponse {
  platform: PlanPlatform;
  decision: ProductDecision;
  scope: ProductScope;
  delivery: DeliveryPlan;
  quickAnswer: QuickAnswer;
  validation: ValidationPlan;
  projectTitle: string;
  valueProposition: string;
  researchNote: string;
  personas: UserPersona[];
  journey: JourneyStage[];
  wireframes: WireframeScreen[];
  system?: SystemDesign;
}

// Shared by the generation prompt, server normalization, and validation so all three agree.
export const UX_TEXT_LIMITS: {
  brief: Record<"projectTitle" | "valueProposition" | "researchNote", number>;
  decision: Record<keyof ProductDecision, number>;
  statement: number;
  quickAnswer: Record<Exclude<keyof QuickAnswer, "steps">, number>;
  validation: Record<keyof ValidationPlan, number>;
  adviceStep: Record<keyof AdviceStep, number>;
  persona: Record<keyof UserPersona, number>;
  journeyStage: Record<Exclude<keyof JourneyStage, "emotionalState">, number>;
  screen: Record<"screenName" | "purpose" | "recovery", number>;
  block: Record<"label" | "annotation", number>;
  example: Record<Exclude<keyof PrototypeItem, "amount" | "dayOffset">, number>;
  confirmation: number;
} = {
  decision: { problem: 500, objective: 200, alternative: 240, tradeoff: 260 },
  statement: 240,
  brief: { projectTitle: 100, valueProposition: 240, researchNote: 240 },
  quickAnswer: { answer: 420 },
  validation: { assumption: 160, experiment: 220, decision: 220 },
  adviceStep: { title: 80, detail: 240 },
  persona: {
    archetype: 80,
    context: 240,
    primaryGoal: 200,
    coreFrustration: 200,
    keyBehavior: 200,
    techComfort: 100,
  },
  journeyStage: {
    stageName: 80,
    userAction: 200,
    actor: 80,
    handoff: 160,
    friction: 200,
    uxOpportunity: 200,
  },
  screen: { screenName: 80, purpose: 200, recovery: 220 },
  block: { label: 80, annotation: 160 },
  example: { label: 64, detail: 100, status: 36, blockedReason: 120 },
  confirmation: 160,
};

export const UX_COUNTS = {
  adviceSteps: 3,
  // Upper bounds for variable-length sections.
  now: 4, later: 3, dependencies: 3, stories: 3, criteria: 4, metrics: 3, risks: 3,
  personas: 3,
  journeyStages: 5,
  screens: 3,
  minBlocks: 3,
  maxBlocks: 6,
  examples: 8,
} as const;

const wireframeBlockTypeSet: ReadonlySet<string> = new Set(WIREFRAME_BLOCK_TYPES);

export function isWireframeBlockType(
  value: unknown,
): value is WireframeBlockType {
  return typeof value === "string" && wireframeBlockTypeSet.has(value);
}

export const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isBoundedString = (value: unknown, maxLength: number): value is string =>
  typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;

const hasTextFields = (
  value: Record<string, unknown>,
  limits: Readonly<Record<string, number>>,
) =>
  Object.entries(limits).every(([key, maxLength]) =>
    isBoundedString(value[key], maxLength),
  );

function isAdviceStep(value: unknown): value is AdviceStep {
  return isRecord(value) && hasTextFields(value, UX_TEXT_LIMITS.adviceStep);
}

function distinct(labels: string[]) {
  return new Set(labels.map(label => label.trim().toLowerCase().replace(/\s+/g, " "))).size === labels.length;
}

function isQuickAnswer(value: unknown): value is QuickAnswer {
  return (
    isRecord(value) &&
    hasTextFields(value, UX_TEXT_LIMITS.quickAnswer) &&
    Array.isArray(value.steps) &&
    value.steps.length === UX_COUNTS.adviceSteps &&
    value.steps.every(isAdviceStep) &&
    distinct(value.steps.map(step => step.title))
  );
}

function isPersona(value: unknown): value is UserPersona {
  return isRecord(value) && hasTextFields(value, UX_TEXT_LIMITS.persona);
}

function isJourneyStage(value: unknown): value is JourneyStage {
  const { actor, handoff, ...common } = UX_TEXT_LIMITS.journeyStage;
  return isRecord(value) && hasTextFields(value, common)
    && (value.emotionalState === undefined || isBoundedString(value.emotionalState, 120))
    && (value.actor === undefined && value.handoff === undefined
      ? value.emotionalState !== undefined
      : hasTextFields(value, { actor, handoff }));
}

function isPrototypeItem(value: unknown): value is PrototypeItem {
  return isRecord(value) && isBoundedString(value.label, UX_TEXT_LIMITS.example.label)
    && (value.dayOffset === undefined || (typeof value.dayOffset === "number" && Number.isInteger(value.dayOffset) && value.dayOffset >= 0 && value.dayOffset <= 6))
    && (value.amount === undefined || (typeof value.amount === "number" && Number.isFinite(value.amount) && value.amount >= 0 && value.amount <= 1e9))
    && Object.entries(UX_TEXT_LIMITS.example).every(([key, limit]) => {
      const field = value[key];
      return typeof field === "string" && field.length <= limit;
    });
}

export function isCalculation(value: unknown): value is Calculation {
  return isRecord(value) && calculationOps.some(op => op === value.operation)
    && [value.left, value.right].every(name => isBoundedString(name, UX_TEXT_LIMITS.block.label))
    && typeof value.unit === "string" && value.unit.length <= 24;
}

function isWireframeBlock(value: unknown): value is WireframeBlock {
  return (
    isRecord(value) &&
    isWireframeBlockType(value.type) &&
    hasTextFields(value, UX_TEXT_LIMITS.block) &&
    (value.calculation === undefined || (value.type === "hero" && isCalculation(value.calculation))) &&
    (value.control === undefined || PROTOTYPE_CONTROLS.some(c => c === value.control)) &&
    (value.required === undefined || typeof value.required === "boolean") &&
    (value.items === undefined || (Array.isArray(value.items) &&
      value.items.length <= UX_COUNTS.examples && value.items.every(isPrototypeItem)))
  );
}

export function isWireframeScreen(value: unknown): value is WireframeScreen {
  return (
    isRecord(value) &&
    hasTextFields(value, UX_TEXT_LIMITS.screen) &&
    (value.trace === undefined || isScreenTrace(value.trace)) &&
    (value.layout === undefined || SCREEN_LAYOUTS.some(layout => layout === value.layout)) &&
    (value.outcome === undefined || SCREEN_OUTCOMES.some(action => action === value.outcome)) &&
    (value.confirmation === undefined || isBoundedString(value.confirmation, UX_TEXT_LIMITS.confirmation)) &&
    Array.isArray(value.blocks) &&
    value.blocks.length >= UX_COUNTS.minBlocks &&
    value.blocks.length <= UX_COUNTS.maxBlocks &&
    value.blocks.every(isWireframeBlock)
  );
}

export function isPlanContext(value: unknown): value is PlanContext {
  return isRecord(value) && Object.entries(value).every(([key, answer]) =>
    CONTEXT_FIELDS.some(field => key === field) && isBoundedString(answer, MAX_PLAN_BYTES)
  );
}

export function isPlanMaterials(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => isBoundedString(item, MAX_PLAN_BYTES));
}

function validStatements(value: unknown, min: number, max: number) {
  return Array.isArray(value) && value.length >= min && value.length <= max &&
    value.every(item => isBoundedString(item, UX_TEXT_LIMITS.statement)) && distinct(value);
}

function validItems(value: unknown, min: number, max: number): value is AdviceStep[] {
  return Array.isArray(value) && value.length >= min && value.length <= max &&
    value.every(isAdviceStep) && distinct(value.map(item => item.title));
}

function validScope(value: unknown) {
  return isRecord(value) && validItems(value.now, 1, UX_COUNTS.now) &&
    validItems(value.later, 0, UX_COUNTS.later) &&
    validStatements(value.dependencies, 1, UX_COUNTS.dependencies) &&
    distinct([...value.now, ...value.later].map(item => item.title));
}

function validDelivery(value: unknown) {
  return isRecord(value) && validItems(value.metrics, 1, UX_COUNTS.metrics) &&
    validStatements(value.risks, 1, UX_COUNTS.risks) &&
    Array.isArray(value.stories) && value.stories.length >= 1 && value.stories.length <= UX_COUNTS.stories &&
    value.stories.every(item => isRecord(item) && isBoundedString(item.story, UX_TEXT_LIMITS.statement)
      && validStatements(item.criteria, 2, UX_COUNTS.criteria)) &&
    distinct(value.stories.map(item => item.story));
}

// Only static schema paths and indices may reach generation diagnostics.
export function planIssue(value: unknown): string | null {
  if (!isRecord(value)) return "plan";
  const onlySystem = value.platform === "System design";
  const trial = value.platform === "No new software";
  const system = value.system;
  if (!onlySystem && !trial && !UX_PLATFORMS.some(p => p === value.platform)) return "platform";
  if (system !== undefined && (trial || !isSystemDesign(system))) return "system";
  if (onlySystem && system === undefined) return "system";
  if (!isRecord(value.decision) || !hasTextFields(value.decision, UX_TEXT_LIMITS.decision)) return "decision";
  if (!validScope(value.scope)) return "scope";
  if (!validDelivery(value.delivery)) return "delivery";
  if (!isQuickAnswer(value.quickAnswer)) return "quickAnswer";
  if (!isRecord(value.validation) || !hasTextFields(value.validation, UX_TEXT_LIMITS.validation)) return "validation";
  if (!hasTextFields(value, UX_TEXT_LIMITS.brief)) return "brief";
  const { personas, journey, wireframes } = value;
  if (!Array.isArray(personas) || (onlySystem ? personas.length !== 0 : personas.length < 1 || personas.length > UX_COUNTS.personas)
    || !personas.every(isPersona) || !distinct(personas.map(p => p.archetype))) return "personas";
  if (!Array.isArray(journey) || (onlySystem ? journey.length !== 0 : journey.length < 2 || journey.length > UX_COUNTS.journeyStages)
    || !journey.every(isJourneyStage) || !distinct(journey.map(stage => stage.stageName))) return "journey";
  if (!Array.isArray(wireframes) || (trial || onlySystem ? wireframes.length !== 0 : wireframes.length < 1 || wireframes.length > UX_COUNTS.screens)) return "wireframes";
  for (const [index, screen] of wireframes.entries()) {
    const path = "wireframes[" + index + "]";
    if (!isWireframeScreen(screen)) {
      if (isRecord(screen) && Array.isArray(screen.blocks)) {
        for (const [i, block] of screen.blocks.entries()) {
          if (isWireframeBlock(block)) continue;
          const prefix = path + ".blocks[" + i + "]";
          if (!isRecord(block)) return prefix;
          for (const [key, limit] of Object.entries(UX_TEXT_LIMITS.block)) {
            if (!isBoundedString(block[key], limit)) return prefix + "." + key;
          }
          if (block.calculation !== undefined && !isCalculation(block.calculation)) return prefix + ".calculation";
          if (Array.isArray(block.items) && !block.items.every(isPrototypeItem)) return prefix + ".items";
          return prefix;
        }
      }
      return path;
    }
    if (screen.trace && !isScreenTrace(screen.trace, system?.links.length ?? 0)) return path + ".trace";
  }
  return distinct(wireframes.map(screen => screen.screenName)) ? null : "wireframes.screenName";
}

export function isUXArchitectureResponse(value: unknown): value is UXArchitectureResponse {
  return planIssue(value) === null;
}
