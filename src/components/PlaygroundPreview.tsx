"use client";

import { useId, useState } from "react";
import { Plane } from "lucide-react";
import {
  Alert,
  AvailabilityCalendar,
  BarChart,
  Button,
  Checkbox,
  ComboboxField,
  DataTable,
  DateField,
  LineChart,
  MultiSelectField,
  RadioGroup,
  QuantityStepper,
  SelectField,
  TextArea,
  TextField,
  TimeField,
} from "@akhil-vanga/design-system";
import { controlFor, type Field, type View } from "../lib/component-policy";
import css from "./playground.module.css";

type Answer = string | string[];
type Answers = Record<number, Answer>;

function Input({ field, answer, change }: { field: Field; answer?: Answer; change: (next: Answer) => void }) {
  const name = useId();
  const { required } = field;
  const label = field.label + (required ? "" : " (optional)");
  const value = typeof answer === "string" ? answer : "";
  const options = field.options.map((option) => ({ label: option, value: option }));
  switch (controlFor(field)) {
    case "RadioGroup":
      return <RadioGroup layout="adaptive" legend={label} name={name} value={value} options={options} onChange={change} />;
    case "ComboboxField":
      return (
        <ComboboxField
          label={label}
          options={options}
          value={value || null}
          required={required}
          onValueChange={(v) => change(v ?? "")}
        />
      );
    case "MultiSelectField":
      return (
        <MultiSelectField
          label={label}
          options={options}
          value={Array.isArray(answer) ? answer : []}
          required={required}
          onValueChange={change}
        />
      );
    case "SelectField":
      return (
        <SelectField label={label} value={value} required={required} onChange={(e) => change(e.target.value)}>
          <option value="">Choose an option</option>
          {field.options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </SelectField>
      );
    case "Checkbox":
      return (
        <Checkbox
          label={label}
          checked={!!value}
          required={required}
          onChange={(e) => change(e.target.checked ? "Yes" : "")}
        />
      );
    case "DateField":
      return <DateField label={label} value={value} required={required} onChange={change} />;
    case "TimeField":
      return (
        <TimeField label={label} value={value} required={required} onChange={(e) => change(e.target.value)} />
      );
    case "TextArea":
      return (
        <TextArea
          label={label}
          rows={2}
          value={value}
          required={required}
          onChange={(e) => change(e.target.value)}
        />
      );
    case "TextField":
      return (
        <TextField
          label={label}
          type={field.kind}
          step={field.kind === "number" ? "any" : undefined}
          value={value}
          required={required}
          onChange={(e) => change(e.target.value)}
        />
      );
  }
}

function DataDisplay({ view }: { view: View }) {
  const [index, setIndex] = useState(0);
  if (view.display === "none") return null;
  if (view.display === "records")
    return (
      <DataTable
        caption={view.caption}
        columns={[
          { key: "label", header: "Item" },
          { key: "value", header: "Value", align: "right" },
        ]}
        rows={view.data.map((d, id) => ({ ...d, id }))}
        columnsToggleable={false}
      />
    );
  const Chart = view.display === "trend" ? LineChart : BarChart;
  return (
    <div>
      <Chart title={view.caption} data={view.data} selectedIndex={index} onSelect={setIndex} />
      <p role="status">
        {view.data[index].label} · {view.data[index].value}
      </p>
    </div>
  );
}

const price = (value: number) => "$" + value.toLocaleString("en-US");

function Flights({ view }: { view: View }) {
  const [day, setDay] = useState(0);
  const [passengers, setPassengers] = useState(1);
  const [review, setReview] = useState(false);
  const { label, value } = view.data[day];
  const cheapest = Math.min(...view.data.map(d => d.value));
  const total = price(value * passengers);
  return (
    <div className={css.preview}>
      <h3 className={css.route}><Plane size={23} aria-hidden />{view.title}</h3>
      {review ? (
        <>
          <Alert title="Preview complete" tone="success">This is a sample itinerary. No tickets were booked.</Alert>
          <dl>
            <div><dt>Departure</dt><dd>{label}</dd></div>
            <div><dt>Passengers</dt><dd>{passengers} × {price(value)}</dd></div>
            <div><dt>Total (USD)</dt><dd>{total}</dd></div>
          </dl>
          <Button type="button" variant="secondary" onClick={() => setReview(false)}>Edit trip</Button>
        </>
      ) : (
        <>
          <strong>{view.caption}</strong>
          <AvailabilityCalendar label={view.caption} value={label}
            days={view.data.map(f => ({date:f.label, detail:price(f.value)}))}
            onChange={date => setDay(view.data.findIndex(f => f.label === date))} />
          <div className={css.travelers}>
            <strong>Passengers</strong>
            <QuantityStepper label="passenger" min={1} max={9} value={passengers} onChange={setPassengers} />
          </div>
          <div className={css.checkout}>
            <div role="status" aria-atomic="true">
              <strong>{total} total</strong>
              <span>{label} · {passengers} × {price(value)}</span>
            </div>
            <Button type="button" onClick={() => setReview(true)}>{view.action}</Button>
          </div>
          <p className={css.saving}>
            {value === cheapest ? "You’ve selected the lowest fare." :
              "Save " + price((value - cheapest) * passengers) + " by flying on " +
              view.data.find(d => d.value === cheapest)?.label + "."}
          </p>
        </>
      )}
    </div>
  );
}

export function PlaygroundPreview({ view }: { view: View }) {
  return view.display === "fares" ? <Flights view={view} /> : <FormPreview view={view} />;
}

function FormPreview({ view }: { view: View }) {
  const [answers, setAnswers] = useState<Answers>({});
  const [review, setReview] = useState(false);
  const [problem, setProblem] = useState("");
  function change(i: number, next: Answer) {
    setProblem("");
    setAnswers((current) => {
      const updated = { ...current, [i]: next };
      view.fields.forEach((f, j) => {
        if (j > i && f.kind === "confirm") delete updated[j];
      });
      return updated;
    });
  }
  const summary = (i: number) => (Array.isArray(answers[i]) ? answers[i].join(", ") : answers[i]?.trim());
  return (
    <div className={css.preview}>
      <h3>{view.title}</h3>
      {review ? (
        <>
          <Alert title="Preview complete" tone="success">
            This was a simulation. Nothing was sent.
          </Alert>
          <dl>
            {view.fields.map((f, i) => (
              <div key={i}>
                <dt>{f.label}</dt>
                <dd>{summary(i) || "No answer"}</dd>
              </div>
            ))}
          </dl>
          <Button type="button" variant="secondary" onClick={() => setReview(false)}>
            Edit answers
          </Button>
        </>
      ) : (
        <>
          <DataDisplay view={view} />
          {!!view.fields.length && (
            <form
              noValidate
              onSubmit={(event) => {
                event.preventDefault();
                const missing = view.fields.findIndex((f, i) => f.required && !summary(i));
                if (missing !== -1) {
                  setProblem("Complete “" + view.fields[missing].label + "” to continue.");
                  event.currentTarget
                    .querySelector<HTMLElement>(
                      '[data-field="' + missing + '"] :is(input:not([type=hidden]),textarea,button)',
                    )
                    ?.focus();
                  return;
                }
                if (event.currentTarget.reportValidity()) setReview(true);
              }}
            >
              {view.fields.map((f, i) => (
                <div
                  key={i}
                  data-field={i}
                  data-wide={["notes", "confirm"].includes(f.kind) || controlFor(f) === "RadioGroup"}
                >
                  <Input field={f} answer={answers[i]} change={(next) => change(i, next)} />
                </div>
              ))}
              {problem && (
                <div data-wide="true">
                  <Alert tone="danger">{problem}</Alert>
                </div>
              )}
              <Button type="submit">{view.action}</Button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
