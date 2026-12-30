import type { Calculation, WireframeScreen } from "@/types/ux-architect";
import { fieldKey, inputKind, selectedItem, type Answers } from "./prototype";

type Source = { label: string; value?: number; detail?: string };
type Result = { formula?: string; id: string; step: number; label: string; value: string; explanation: string; error?: string };
const format = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 12 });
const name = (s: string) => s.trim().toLowerCase();

function compute(op: Calculation["operation"], a: number, b: number): [number, string] {
  const x = format.format(a), y = format.format(b);
  switch (op) {
    case "add": return [a + b, x + " + " + y];
    case "subtract": return [a - b, x + " − " + y];
    case "multiply": return [a * b, x + " × " + y];
    case "divide": return [a / b, x + " ÷ " + y];
    case "percentOf": return [a * b / 100, x + " × " + y + "%"];
    case "ratioPercent": return [a / b * 100, x + " ÷ " + y + " × 100"];
    case "percentChange": return [(a - b) / Math.abs(b) * 100, "(" + x + " − " + y + ") ÷ " + format.format(Math.abs(b)) + " × 100"];
    case "average": return [(a + b) / 2, "(" + x + " + " + y + ") ÷ 2"];
    case "min": return [Math.min(a, b), "Lower of " + x + " and " + y];
    case "max": return [Math.max(a, b), "Higher of " + x + " and " + y];
  }
}

// Earlier exports had no operand metadata. Only migrate an explicit subtraction
// with one matching input and one named quantity. Never read IDs or sample math.
function legacyDifference(note: string, sources: Source[]) {
  const match = /^show (.+?) minus ([a-z]+)(?: [a-z]+)*\./i.exec(note);
  if (!match) return;
  const inputs = sources.filter(s => name(s.label).split(" in ")[0] === name(match[1]));
  const records = sources.flatMap(s => {
    const quantity = /^([a-z]+):\s*(-?\d+(?:\.\d+)?)\s+([a-z]+)(?:;|$)/i.exec(s.detail ?? "");
    return quantity && name(quantity[1]) === name(match[2])
      ? [{ label: quantity[1], value: Number(quantity[2]), unit: quantity[3] }] : [];
  });
  if (inputs.length === 1 && records.length === 1) {
    return { left: inputs[0], right: records[0], operation: "subtract" as const, unit: records[0].unit };
  }
}

export function prototypeResults(screens: WireframeScreen[], answers: Answers) {
  const sources: Source[] = [];
  const results: Result[] = [];
  function resolve(label: string) {
    const matches = sources.filter(s => name(s.label) === name(label));
    return matches.length === 1 ? matches[0] : undefined;
  }
  screens.forEach((screen, step) => screen.blocks.forEach((block, index) => {
    const id = fieldKey(step, index);
    const { label, calculation } = block;
    const kind = inputKind(block);
    if (kind === "number") {
      const raw = answers[id]?.trim();
      sources.push({ label, value: raw && Number.isFinite(Number(raw)) ? Number(raw) : undefined });
      return;
    }
    if (kind === "choice" || kind === "pick") {
      const item = selectedItem(block, answers[id]);
      sources.push({ label, value: item?.amount, detail: item?.detail });
      return;
    }
    if (block.type !== "hero") return;
    const spec = calculation ? { ...calculation, left: resolve(calculation.left), right: resolve(calculation.right) }
      : legacyDifference(block.annotation, sources);
    if (!spec) return;
    const { left, right, operation, unit } = spec;
    const entry = { id, step, label };
    const source: Source = { label };
    sources.push(source);
    function unavailable(error: string) {
      results.push({ ...entry, error, value: "", explanation: "" });
    }
    if (!left || !right) return unavailable("Check the source fields for “" + label + "” in the screen editor.");
    if (left.value == null || right.value == null) {
      const missing = left.value == null ? left : right;
      return unavailable("A value for “" + missing.label + "” is needed to calculate this result.");
    }
    if (right.value === 0 && ["divide", "ratioPercent", "percentChange"].includes(operation)) {
      return unavailable("“" + right.label + "” must be different from zero.");
    }
    const [number, explanation] = compute(operation, left.value, right.value);
    if (!Number.isFinite(number)) return unavailable("This result is outside the supported range.");
    source.value = number;
    const suffix = operation === "ratioPercent" || operation === "percentChange" ? "%"
      : unit.trim() === "units" && Math.abs(number) === 1 ? "unit" : unit.trim();
    const value = format.format(number) + (suffix && suffix !== "%" ? " " : "") + suffix;
    // Operand names resolve uniquely above. The same expression can be repeated
    // under a different heading on review. Never deduplicate by computed value.
    const formula = calculation && JSON.stringify([operation, name(calculation.left), name(calculation.right), unit.trim()]);
    results.push({ ...entry, value, explanation, formula });
  }));
  return results;
}

// Prefer the live calculation with its explanation over a carried summary.
// Retain all original sources during evaluation, including aliases used by later steps.
export function visibleResults(results: Result[], step: number, finished: boolean) {
  const seen = new Set<string>();
  const visible: Result[] = [];
  const ordered = finished ? results : [...results.filter(r => r.step === step), ...results.filter(r => r.step < step)];
  for (const result of ordered) {
    if (result.formula) {
      if (seen.has(result.formula)) continue;
      seen.add(result.formula);
    }
    visible.push(result);
  }
  return visible;
}
