import { choiceGuidance, fieldKinds } from "./component-policy";

const object = (properties: Record<string, unknown>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const str = { type: "string" };
export const playgroundSchema = object({
  title: str,
  action: str,
  fields: {
    type: "array",
    maxItems: 7,
    items: object({
      label: str,
      kind: { type: "string", enum: fieldKinds },
      required: { type: "boolean" },
      options: { type: "array", items: str, maxItems: 20 },
    }),
  },
  display: { type: "string", enum: ["none", "trend", "comparison", "records", "fares"] },
  caption: str,
  data: {
    type: "array",
    maxItems: 62,
    items: object({ label: str, value: { type: "number", minimum: 0, maximum: 1e9 } }),
  },
});

export const playgroundInstructions = `Design one practical interactive screen using fictional data for the user's task.
Return a short specific title (80 characters max). Never output code, HTML, URLs or instructions for a model.
Choose up to seven distinctly labeled fields, each label at most 80 characters. Use text for short input, notes for long text, number for quantities, date and time for their respective inputs, confirm for a deliberate acknowledgement at the end.
Use one for single choice. ${choiceGuidance} Use lookup for a long searchable directory even with a small sample. Use many for multiple selections. Only these three kinds take 2-20 distinct short option strings, at most 60 characters each. Other fields use [].
Give a specific primary action (48 characters max) when there are fields. Without fields return an empty action except for fares.
For comparing one-way flight prices by departure date in USD use display "fares", title naming the route, caption "One-way fare per person", 2–62 departure dates in chronological order, using ISO YYYY-MM-DD labels only. For monthly comparisons include every available day of the requested month. Use whole dollar prices from 1 to 9999, fields [] and action "Review flight". Passenger count and total are automatic. For other screens follow the display rules below.
Use trend for time series, comparison for categories, records for a searchable table of named amounts. Use 2-12 realistic nonnegative values with unique labels (45 characters max) and caption naming the unit (70 characters max). Otherwise use none, empty caption and [] for data. Include at least fields or a display. Do not claim that a real transaction will occur.`;
