import type catalog from "./component-registry.json";

export type ComponentName = keyof typeof catalog;
export const fieldKinds = [
  "one",
  "lookup",
  "many",
  "date",
  "time",
  "text",
  "notes",
  "number",
  "confirm",
] as const;
export type Field = { label: string; kind: (typeof fieldKinds)[number]; options: string[]; required: boolean };
export type View = {
  title: string;
  action: string;
  fields: Field[];
  display: "none" | "trend" | "comparison" | "records" | "fares";
  caption: string;
  data: { label: string; value: number }[];
};

// Keep small comparisons visible. The field can also explicitly request search
// for a small sample representing a much larger directory.
export function chooseSingle(labels: readonly string[], lookup = false, required = true) {
  if (lookup || labels.length >= 6) return "ComboboxField";
  if (required && labels.length >= 2 && labels.length <= 3 && labels.every((label) => label.length <= 15))
    return "RadioGroup";
  return "SelectField";
}

export const displayControls = {
  comparison: "BarChart",
  fares: "AvailabilityCalendar",
  trend: "LineChart",
  records: "DataTable",
} as const satisfies Record<Exclude<View["display"], "none">, ComponentName>;

export function controlFor({ kind, options, required }: Field) {
  if (kind === "one" || kind === "lookup") return chooseSingle(options, kind === "lookup", required);
  return (
    {
      many: "MultiSelectField",
      date: "DateField",
      time: "TimeField",
      text: "TextField",
      notes: "TextArea",
      number: "TextField",
      confirm: "Checkbox",
    } as const satisfies Partial<Record<Field["kind"], ComponentName>>
  )[kind];
}

export function decisions(view: View) {
  const rows: { label: string; component: ComponentName; reason: string }[] = [];
  if (view.display !== "none") {
    rows.push({
      label: view.caption,
      component: displayControls[view.display],
      reason: {
        fares: "Put the fare on each departure date. Dates without a price are unavailable.",
        comparison: "Compare categories by length against the same baseline.",
        trend: "Follow changes over time. Each point also has a value in the table.",
        records: "Search the rows or sort a column to find an exact value.",
      }[view.display],
    });
  }
  if (view.display === "fares") {
    rows.push(
      { label: "Passengers", component: "QuantityStepper", reason: "Add or remove one passenger at a time and see the total change immediately." },
      { label: view.action, component: "Button", reason: "Review the departure date and total together before committing to a flight." },
    );
  }
  for (const field of view.fields) {
    const component = controlFor(field);
    const reasons = {
      RadioGroup: "People can compare all the options without opening a menu.",
      SelectField: field.required
        ? "The options fit in one short menu. Search would add an extra step."
        : "A menu keeps the list compact and lets people clear an optional answer.",
      ComboboxField: "Typing a few letters narrows the list, so people can find a match without scrolling.",
      MultiSelectField: "People can choose several items and remove them individually.",
      DateField: "Choose a day without guessing the expected date format.",
      TimeField: "Hours and minutes need a time control, separate from the date.",
      TextArea: "Leave room to write and revise a longer answer.",
      TextField:
        field.kind === "number"
          ? "A number field checks that the entry is numeric and accepts decimal values."
          : "A short answer fits on one line.",
      Checkbox: "Ask for an explicit decision. Changing an earlier answer clears confirmation.",
    };
    rows.push({ label: field.label, component, reason: reasons[component] });
  }
  if (view.fields.length)
    rows.push({
      label: view.action,
      component: "Button",
      reason: "One primary action checks the required answers and shows a local confirmation.",
    });
  return rows;
}

export const choiceGuidance =
  "Show two or three short required choices together. Use a menu for four or five, long labels or optional choices. Use search for six or more. Never pad a list with fake choices.";
