import { controlFor, displayControls, type View } from "./component-policy";

// Only trusted templates become JSX. User and model strings are JSON literals.
const literal = (value: unknown) => JSON.stringify(value).replaceAll("<", "\\u003c").replaceAll(">", "\\u003e");
function exportFares(view: View) {
  return `"use client";
import { useState } from "react";
import { Alert, AvailabilityCalendar, Button, QuantityStepper } from "@akhil-vanga/design-system";
import "@akhil-vanga/design-system/styles.css";

const fares = ${literal(view.data)};
const price = (value: number) => "$" + value.toLocaleString("en-US");
const lowest = fares.reduce((a, b) => a.value <= b.value ? a : b);

export default function Example() {
  const [day, selectDay] = useState(0);
  const [count, setCount] = useState(1);
  const [review, setReview] = useState(false);
  const fare = fares[day];
  return <section className="av-root" style={{display:"grid",gap:16}}>
    <h2>{${literal(view.title)}}</h2>
    {review ? <Alert tone="success">Sample itinerary. No tickets were booked.</Alert> : <>
      <AvailabilityCalendar label={${literal(view.caption)}} value={fare.label}
        days={fares.map(f => ({date:f.label,detail:price(f.value)}))}
        onChange={date => selectDay(fares.findIndex(f => f.label === date))} />
      <div>Passengers <QuantityStepper label="passenger" min={1} max={9}
        value={count} onChange={setCount} /></div>
    </>}
    <p role="status">{fare.label} · {count} × {price(fare.value)} · {price(count * fare.value)} total</p>
    {!review && <p>{fare.value === lowest.value ? "You’ve selected the lowest fare." :
      "Save " + price((fare.value - lowest.value) * count) + " by flying on " + lowest.label + "."}</p>}
    <Button type="button" onClick={() => setReview(!review)}>
      {review ? "Edit trip" : ${literal(view.action)}}
    </Button>
  </section>;
}
`;
}

export function exportView(view: View) {
  if (view.display === "fares") return exportFares(view);
  const imports = new Set<string>();
  const controls = view.fields.map((field, i) => {
    const tag = controlFor(field);
    imports.add(tag);
    const options = literal(field.options.map((value) => ({ label: value, value })));
    const label = "{" + literal(field.label + (field.required ? "" : " (optional)")) + "}";
    const base = "label=" + label + (field.required ? " required" : "");
    const value = "values[" + i + "]";
    const update = "update(" + i + ", ";
    let props = "";
    switch (tag) {
      case "RadioGroup":
        props =
          'layout="adaptive" legend=' +
          label +
          ' name={id+"-' +
          i +
          '"} options={' +
          options +
          "} value={" +
          value +
          "} onChange={v => " +
          update +
          "v)}";
        break;
      case "ComboboxField":
        props =
          base +
          " options={" +
          options +
          "} value={" +
          value +
          " || null} onValueChange={v => " +
          update +
          'v ?? "")}';
        break;
      case "MultiSelectField":
        props = base + " options={" + options + "} value={" + value + "} onValueChange={v => " + update + "v)}";
        break;
      case "Checkbox":
        props =
          base + " checked={!!" + value + "} onChange={e => " + update + 'e.target.checked ? "Yes" : "")}';
        break;
      case "DateField":
        props = base + " value={" + value + "} onChange={v => " + update + "v)}";
        break;
      default:
        props = base + " value={" + value + "} onChange={e => " + update + "e.target.value)}";
        if (tag === "TextField")
          props += ' type="' + field.kind + '"' + (field.kind === "number" ? ' step="any"' : "");
        if (tag === "SelectField")
          return (
            "<SelectField " +
            props +
            '>\n        <option value="">Choose an option</option>\n        {' +
            literal(field.options) +
            ".map(o => <option key={o} value={o}>{o}</option>)}\n      </SelectField>"
          );
    }
    return "<" + tag + " " + props + " />";
  });
  const lines: string[] = [];
  const state: string[] = [];
  if (view.display !== "none") {
    const tag = displayControls[view.display];
    imports.add(tag);
    const caption = "{" + literal(view.caption) + "}";
    if (tag === "DataTable")
      lines.push(
        "<DataTable caption=" +
          caption +
          ' columns={[{key:"label",header:"Item"},{key:"value",header:"Value",align:"right"}]} rows={' +
          literal(view.data.map((d, id) => ({ ...d, id }))) +
          "} columnsToggleable={false} />",
      );
    else {
      state.push("const [point, select] = useState(0);");
      lines.push(
        "<" +
          tag +
          " title=" +
          caption +
          " data={" +
          literal(view.data) +
          "} selectedIndex={point} onSelect={select} />",
      );
    }
  }
  if (controls.length) {
    imports.add("Button");
    imports.add("Alert");
    if (imports.has("RadioGroup")) state.push("const id = useId();");
    const initial = view.fields.map((f) => (f.kind === "many" ? [] : ""));
    const types = view.fields.map((f) => (f.kind === "many" ? "string[]" : "string"));
    const checks = view.fields.flatMap((f, i) => (f.kind === "confirm" ? [i] : []));
    state.push(
      "type Answers = [" + types.join(", ") + "];",
      "const [values, set] = useState<Answers>(" + literal(initial) + ");",
      'const [message, status] = useState("");',
      "function update<I extends keyof Answers & number>(i: I, v: Answers[I]) {",
      '  status("");',
      "  set(current => {",
      "    const next: Answers = [...current];",
      "    next[i] = v;",
      ...checks.map((i) => "    if (i < " + i + ") next[" + i + '] = "";'),
      "    return next;",
      "  });",
      "}",
    );
    lines.push(
      '<form style={{display:"grid", gap:16}} onSubmit={event => {',
      "  event.preventDefault();",
      "  const missing = " +
        literal(view.fields.map((f) => (f.required ? f.label : ""))) +
        ".find((label,i) => label && !String(values[i]).trim());",
      '  status(missing ? "Complete " + missing : "Preview complete. Nothing was sent.");',
      "}}>",
      ...controls.map((c) => "  " + c),
      '  <Button type="submit">{' + literal(view.action) + "}</Button>",
      "  {message && <Alert>{message}</Alert>}",
      "</form>",
    );
  }
  const hooks = state.length
    ? "import { useState" + (imports.has("RadioGroup") ? ", useId" : "") + ' } from "react";\n'
    : "";
  return (
    '"use client";\n' +
    hooks +
    "import { " +
    [...imports].sort().join(", ") +
    ' } from "@akhil-vanga/design-system";\nimport "@akhil-vanga/design-system/styles.css";\n\nexport default function Example() {\n  ' +
    state.join("\n  ") +
    '\n  return <section className="av-root">\n    <h2>{' +
    literal(view.title) +
    "}</h2>\n    " +
    lines.join("\n    ") +
    "\n  </section>;\n}"
  );
}
