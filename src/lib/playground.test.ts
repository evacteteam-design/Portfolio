import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseSingle, decisions } from "./component-policy";
import { examples, isView } from "./playground";
import { exportView } from "./playground-code";

test("choose controls from the real task, size, label length and lookup intent", () => {
  assert.deepEqual(
    [3, 4, 8].map((n) => chooseSingle(Array.from({ length: n }, (_, i) => String(i)))),
    ["RadioGroup", "SelectField", "ComboboxField"],
  );
  assert.equal(chooseSingle(["Emergency permissions", "Basic"]), "SelectField");
  assert.equal(chooseSingle(["Sam", "Pat"], true), "ComboboxField");
  assert.equal(chooseSingle(["1", "2", "3", "4", "5"]), "SelectField");
  assert.equal(chooseSingle(["1", "2", "3", "4", "5", "6"]), "ComboboxField");
});
test("every example is a valid response and its export uses the recommended components", () => {
  for (const { view } of examples) {
    assert.ok(isView(view));
    const code = exportView(view);
    for (const { component } of decisions(view)) assert.ok(code.includes("<" + component + " "));
  }
});
test("flight comparisons need dated, positive whole fares and a review action", () => {
  const { view } = examples[0];
  for (const patch of [
    { fields: examples[2].view.fields },
    { action: "" },
    { data: [...view.data, { label: "2027-06-31", value: 90 }] },
    { data: view.data.slice().reverse() },
    ...[0, 1.2, 10000].map(value => ({ data: [{ label: "2027-06-09", value }, view.data[1]] })),
  ]) assert.equal(isView({ ...view, ...patch }), false);
});
test("fare calendars accept leap days and limit AI comparisons to 62 days", () => {
  const { view } = examples[0];
  const data = Array.from({ length: 63 }, (_, i) => ({
    label: new Date(Date.UTC(2028, 1, i + 1)).toISOString().slice(0, 10),
    value: 150 + i,
  }));
  assert.ok(isView({ ...view, data: data.slice(0, 29) }));
  assert.ok(isView({ ...view, data: data.slice(0, 62) }));
  assert.equal(isView({ ...view, data }), false);
});
test("reject unusable screens and escape model strings in copied code", () => {
  const v = examples[2].view;
  for (const patch of [
    { fields: [] },
    { fields: [v.fields[0], v.fields[0]] },
    { fields: [{ ...v.fields[0], options: ["a", " A"] }] },
    { fields: [{ ...v.fields[0], kind: "script" }] },
    { display: "trend", caption: "Weekly", data: [{ label: "One", value: 1 }] },
    { action: "" },
  ]) {
    assert.ok(!isView({ ...v, ...patch }));
  }
  const label = "</form><script>alert(1)</script>";
  assert.ok(!exportView({ ...v, title: label, fields: [{ ...v.fields[0], label }] }).includes("<script>"));
});
