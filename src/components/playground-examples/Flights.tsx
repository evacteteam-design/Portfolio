"use client";

import { useState } from "react";
import { AvailabilityCalendar, BarChart, Button, QuantityStepper, SegmentedControl } from "@akhil-vanga/design-system";
import css from "./examples.module.css";

const usd = (amount: number) => "$" + amount.toLocaleString("en-US");
const shortDate = (date: string) => new Date(date).toLocaleDateString("en-US", {
  month: "short", day: "numeric", timeZone: "UTC",
});

// A fixed summer schedule keeps every comparison reproducible. No live fares.
const fares = Array.from({ length: 92 }, (_, i) => {
  const date = new Date(Date.UTC(2027, 5, i + 1)).toISOString().slice(0, 10);
  const value = [168, 132, 96, 145, 189][i - 9] ?? 103 + (i * 23 + i % 5 * 8) % 97;
  return { date, value, label: shortDate(date), detail: usd(value), highlight: value < 120 };
});

export default function Flights() {
  const [day, select] = useState(9);
  const [passengers, setPassengers] = useState(1);
  const [period, setPeriod] = useState("Month");
  const [review, setReview] = useState(false);
  const [start, setStart] = useState(9);
  const selected = fares[day];
  const total = usd(selected.value * passengers);
  const lowest = fares.reduce((a, b) => a.value <= b.value ? a : b);
  function pick(index: number) {
    select(index);
    setStart(Math.max(0, Math.min(index - 2, fares.length - 5)));
  }
  return <div className={css.screen}>
    <div className={css.row}>
      <h3>Seattle to San Diego</h3>
      {!review && <SegmentedControl label="Compare dates" options={["Month", "5 days"]} value={period} onChange={v => { if(v !== period){pick(day); setPeriod(v);} }} />}
    </div>
    {review ? <>
      <h4>Review your flight</h4>
      <dl>
        <div><dt>One-way departure</dt><dd>{selected.label}, 2027</dd></div>
        <div><dt>Passengers</dt><dd>{passengers} × {selected.detail}</dd></div>
        <div><dt>Total (USD)</dt><dd>{total}</dd></div>
      </dl>
      <p role="status">This is a sample itinerary. No tickets were booked.</p>
      <Button variant="secondary" onClick={() => setReview(false)}>Edit trip</Button>
    </> : <>
      {period === "Month" ? <div>
        <div className={css.row}><span>One-way fares in USD</span><span className={css.good}>Under $120</span></div>
        <AvailabilityCalendar label="Departure date" days={fares} value={selected.date}
          onChange={date => pick(fares.findIndex(d => d.date === date))} />
      </div> : <div>
        <BarChart layout="columns" title="One-way fare per person" data={fares.slice(start, start+5)}
          selectedIndex={day - start} onSelect={i => select(start+i)} formatValue={usd} />
        <div className={css.row}>
          <Button size="sm" variant="ghost" disabled={!start} onClick={() => setStart(Math.max(0, start-5))}>Earlier dates</Button>
          <Button size="sm" variant="ghost" disabled={start+5 >= fares.length} onClick={() => setStart(Math.min(fares.length-5, start+5))}>Later dates</Button>
        </div>
      </div>}
      <div className={css.rule}>
        <strong>Passengers</strong>
        <QuantityStepper label="passenger" min={1} max={9} value={passengers} onChange={setPassengers} />
      </div>
      <div className={css.row}>
        <div role="status" aria-atomic="true">
          <h4>{total} total</h4>
          <span>{selected.label} · {passengers} × {selected.detail}</span>
        </div>
        <Button onClick={() => setReview(true)}>Review flight</Button>
      </div>
      {selected === lowest ? <strong className={css.good}>You’ve selected the lowest fare.</strong> :
        <button type="button" className={css.link} onClick={() => pick(fares.indexOf(lowest))}>
          Fly on {lowest.label} and save {usd((selected.value-lowest.value)*passengers)}
        </button>}
    </>}
  </div>;
}
