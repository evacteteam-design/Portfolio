import { fieldKinds, type Field, type View } from "./component-policy";
import { isRecord } from "../types/ux-architect";

const text = (value: unknown, max: number) =>
  typeof value === "string" && !!value.trim() && value.length <= max;
const unique = (labels: string[]) => new Set(labels.map((s) => s.trim().toLowerCase())).size === labels.length;
export function isView(raw: unknown): raw is View {
  if (
    !isRecord(raw) ||
    !text(raw.title, 80) ||
    !Array.isArray(raw.fields) ||
    raw.fields.length > 7 ||
    typeof raw.action !== "string" ||
    typeof raw.caption !== "string" ||
    !Array.isArray(raw.data) ||
    raw.data.length > (raw.display === "fares" ? 62 : 12) ||
    !(["none", "trend", "comparison", "records", "fares"] as unknown[]).includes(raw.display)
  )
    return false;
  if (raw.display === "fares") {
    if (raw.fields.length || !text(raw.action, 48)) return false;
  } else if (raw.fields.length ? !text(raw.action, 48) : raw.display === "none" || raw.action !== "") return false;
  if (raw.display === "none" ? raw.data.length || raw.caption : raw.data.length < 2 || !text(raw.caption, 70))
    return false;
  if (
    !raw.data.every(
      (d) => isRecord(d) && text(d.label, 45) && typeof d.value === "number" && d.value >= 0 && d.value <= 1e9,
    ) ||
    (raw.display === "fares" && raw.data.some((d, i, items) =>
      !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(d.label) ||
      !Number.isFinite(Date.parse(d.label)) || new Date(d.label).toISOString().slice(0,10) !== d.label ||
      (i > 0 && d.label <= items[i-1].label) || !Number.isInteger(d.value) || d.value < 1 || d.value > 9999)) ||
    !unique(raw.data.map((d) => d.label))
  )
    return false;
  return (
    raw.fields.every(
      (f, i, fields) =>
        isRecord(f) &&
        (f.kind !== "confirm" ||
          fields.slice(i + 1).every((other) => isRecord(other) && other.kind === "confirm")) &&
        text(f.label, 80) &&
        fieldKinds.some((k) => k === f.kind) &&
        typeof f.required === "boolean" &&
        Array.isArray(f.options) &&
        (["one", "many", "lookup"].includes(String(f.kind))
          ? f.options.length >= 2 && f.options.length <= 20
          : !f.options.length) &&
        f.options.every((item: unknown) => text(item, 60)) &&
        unique(f.options),
    ) && unique(raw.fields.map((f) => f.label))
  );
}

function field(label: string, kind: Field["kind"], options: string[] = [], required = true): Field {
  return { label, kind, options, required };
}
const plain = { display: "none", caption: "" } as const;
const series = (labels: string[], values: number[]) => labels.map((label, i) => ({ label, value: values[i] }));
export const examples: { name: string; prompt: string; view: View }[] = [
  {
    name: "Flights",
    prompt: "Compare Seattle to San Diego fares for June 10–14. Show the total for my group.",
    view: {
      title: "Seattle to San Diego",
      action: "Review flight",
      display: "fares",
      caption: "One-way fare per person",
      data: series(["2027-06-10", "2027-06-11", "2027-06-12", "2027-06-13", "2027-06-14"], [168, 132, 96, 145, 189]),
      fields: [],
    },
  },
  {
    name: "Invoice review",
    prompt: "Compare the charges on an invoice, choose what to do next and confirm the review.",
    view: {
      title: "Review invoice 1048",
      action: "Save review",
      display: "records",
      caption: "Charges in US dollars",
      data: series(["Freight", "Packing", "Handling", "Storage"], [800, 120, 95, 310]),
      fields: [
        field("Decision", "one", ["Approve", "Query", "Hold"]),
        field("Review note", "notes", [], false),
        field("I checked the invoice against the contract", "confirm"),
      ],
    },
  },
  {
    name: "Appointments",
    prompt: "Book an appointment. Pick a visit type, date and time and add an optional note.",
    view: {
      ...plain,
      data: [],
      title: "Book a visit",
      action: "Review booking",
      fields: [
        field("Visit type", "one", ["In person", "Video", "Phone"]),
        field("Visit date", "date"),
        field("Start time", "time"),
        field("Notes", "notes", [], false),
      ],
    },
  },
  {
    name: "Team workload",
    prompt: "Show the daily trend in unresolved tickets and let me assign a teammate to help.",
    view: {
      title: "Assign support coverage",
      action: "Assign teammate",
      display: "trend",
      caption: "Unresolved tickets",
      data: series(["Mon", "Tue", "Wed", "Thu", "Fri"], [13, 15, 9, 21, 16]),
      fields: [
        field("Teammate", "one", ["Taylor", "Ari", "Sam", "Lee", "Pat", "Jo"]),
        field("Tickets to assign", "number"),
      ],
    },
  },
  {
    name: "Access",
    prompt: "Compare open requests by team, select a role and permissions and confirm access.",
    view: {
      title: "Review access",
      action: "Grant access",
      display: "comparison",
      caption: "Open requests by team",
      data: series(["Finance", "Design", "Sales", "Support"], [4, 6, 2, 9]),
      fields: [
        field("Role", "one", ["Editor", "Viewer"]),
        field("Permissions", "many", ["Invoices", "Projects", "Accounts"]),
        field("I reviewed the permissions", "confirm"),
      ],
    },
  },
];
