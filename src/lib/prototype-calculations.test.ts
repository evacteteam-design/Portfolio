import { test } from "node:test";
import assert from "node:assert/strict";
import { prototypeResults, visibleResults } from "./prototype-calculations";
import { isCalculation, type Calculation, type WireframeScreen } from "@/types/ux-architect";
import { normalizeUXArchitecture } from "./ux-architect";
import { bookingPlan } from "./sample-workflows";

function example(operation: Calculation["operation"]): WireframeScreen[] {
  return [{ screenName: "Estimate", purpose: "Compare", recovery: "Edit", blocks: [
    { type: "form", control: "number", label: "First", annotation: "Input" },
    { type: "form", control: "number", label: "Second", annotation: "Input" },
    { type: "hero", label: "Result", annotation: "Preview", calculation: { operation, left: "First", right: "Second", unit: "" } },
  ] }];
}

test("calculations use current values including zero, decimals and percentages", () => {
  const expected: Record<Calculation["operation"], string> = {
    add: "30", subtract: "-10", multiply: "200", divide: "0.5", percentOf: "2",
    ratioPercent: "50%", percentChange: "-50%", average: "15", min: "10", max: "20",
  };
  for (const op of Object.keys(expected) as Calculation["operation"][]) {
    assert.equal(prototypeResults(example(op), { "0/0": "10", "0/1": "20" })[0].value, expected[op]);
  }
  assert.equal(prototypeResults(example("multiply"), { "0/0": "0", "0/1": "2" })[0].value, "0");
  assert.equal(prototypeResults(example("add"), { "0/0": ".1", "0/1": ".2" })[0].value, "0.3");
});

test("a changed selection recomputes a chained quote through normalization", () => {
  const screens = example("multiply");
  screens[0].blocks[0] = { type: "list", control: "pick", label: "First", annotation: "Choose",
    items: [25, 40].map(amount => ({ amount, label: String(amount), detail: "", status: "", blockedReason: "" })) };
  screens[0].blocks.push({ type: "hero", label: "Total", annotation: "Cost plus fee",
    calculation: { operation: "add", left: "Result", right: "First", unit: "USD" } });
  const plan = normalizeUXArchitecture({ ...bookingPlan, wireframes: screens }) as typeof bookingPlan;
  assert.equal(prototypeResults(plan.wireframes, { "0/0": "0", "0/1": "3" })[1].value, "100 USD");
  assert.equal(prototypeResults(plan.wireframes, { "0/0": "1", "0/1": "3" })[1].value, "160 USD");
});

test("missing, ambiguous and invalid sources never produce a number", () => {
  const screens = example("divide");
  for (const value of ["", "0", "1e400"]) assert.ok(prototypeResults(screens, { "0/0": "3", "0/1": value })[0].error);
  screens[0].blocks.unshift(screens[0].blocks[0]);
  assert.ok(prototypeResults(screens, { "0/0": "4", "0/1": "3", "0/2": "2" })[0].error);
  assert.equal(isCalculation({ operation: "eval", left: "a", right: "b", unit: "" }), false);
});

test("old exports use the named baseline, ignoring example numbers, IDs and versions", () => {
  const screens = example("subtract");
  screens[0].blocks[0].label = "Physical count in units";
  screens[0].blocks[1] = { type: "list", label: "Bins", annotation: "Choose",
    items: [12, 8].map(n => ({ label: "Bin A-04", detail: "Recorded: " + n + " units; version 7", status: "", blockedReason: "" })) };
  screens[0].blocks[2] = { type: "hero", label: "Difference", annotation: "Show physical count minus recorded stock. For example, 10 minus 12 is -2." };
  assert.equal(prototypeResults(screens, { "0/0": "9", "0/1": "0" })[0].value, "-3 units");
  assert.equal(prototypeResults(screens, { "0/0": "9", "0/1": "1" })[0].value, "1 unit");
});

test("review prefers the current formula and confirmation lists it only once", () => {
  const screens = example("subtract");
  const hero = screens[0].blocks[2];
  screens.push({ ...screens[0], screenName: "Review", blocks: [
    { ...hero, label: "Review difference" },
    { ...hero, label: "Same difference again" },
    { ...hero, label: "Adjusted", calculation: { operation: "add", left: "Review difference", right: "Second", unit: "" } },
  ] });
  const results = prototypeResults(screens, { "0/0": "9", "0/1": "12" });
  assert.deepEqual(visibleResults(results, 0, false).map(r => r.value), ["-3"]);
  assert.deepEqual(visibleResults(results, 1, false).map(r => [r.label, r.value]), [["Review difference", "-3"], ["Adjusted", "9"]]);
  assert.deepEqual(visibleResults(results, 1, true).map(r => r.value), ["-3", "9"]);
});

test("equal outcomes from different operations, sources, or units remain separate", () => {
  const screens = example("subtract");
  const hero = screens[0].blocks[2];
  for (const change of [{ unit: "USD" }, { left: "Second", right: "First" }, { operation: "add" as const }]) {
    screens[0].blocks.push({ ...hero, calculation: { ...hero.calculation!, ...change } });
  }
  const results = prototypeResults(screens, { "0/0": "0", "0/1": "0" });
  assert.equal(visibleResults(results, 0, true).length, 4);
});
