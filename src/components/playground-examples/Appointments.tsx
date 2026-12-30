"use client";

import { useState } from "react";
import { AvailabilityCalendar, Button, RadioGroup, TextArea } from "@akhil-vanga/design-system";
import css from "./examples.module.css";

const times = ["9:00 AM", "10:30 AM", "11:00 AM", "1:30 PM", "2:00 PM", "3:30 PM"];
const types = ["In person", "Video", "Phone"];
const dates = Array.from({length: 61}, (_, i) => new Date(Date.UTC(2027, 5, 1+i)));
function openings(mode: string) {
  const offset = types.indexOf(mode);
  return dates.flatMap(day => {
    const weekday = day.getUTCDay();
    if (!weekday || weekday === 6 || (offset === 0 && weekday === 5)) return [];
    const slots = times.filter((_,i) => (day.getUTCDate()+offset+i)%3 && (offset !== 0 || i < 4));
    const detail = <span className={css.openings}>
      <span className="av-sr-only">{slots.length} open times</span>
      {slots.map(slot => <span aria-hidden="true" key={slot} />)}
    </span>;
    return [{date:day.toISOString().slice(0,10), detail, slots}];
  });
}

export default function Appointments() {
  const [mode, setMode] = useState("In person");
  const [date, setDate] = useState("2027-06-10");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [review, setReview] = useState(false);
  const days = openings(mode);
  const selected = days.find(day => day.date === date);
  const label = new Date(date).toLocaleDateString("en-US", { weekday:"short",month:"short",day:"numeric",timeZone:"UTC" });
  return <div className={css.screen}>
    <h3>Book a consultation</h3>
    {review ? <>
      <dl>
        <div><dt>Visit</dt><dd>{mode} · 30 min</dd></div>
        <div><dt>Date</dt><dd>{label}, 2027</dd></div>
        <div><dt>Time</dt><dd>{time} Pacific</dd></div>
        {notes.trim() && <div><dt>Notes</dt><dd>{notes}</dd></div>}
      </dl>
      <p role="status">This is a preview. No appointment was booked.</p>
      <Button variant="secondary" onClick={() => setReview(false)}>Edit booking</Button>
    </> : <>
      <RadioGroup name="visit" layout="adaptive" legend="Visit type" value={mode}
        options={types.map(value => ({value,label:value}))} onChange={value => {
          const available = openings(value);
          if (!available.some(d => d.date === date)) setDate(available.find(d => d.date >= date)?.date ?? available[available.length-1].date);
          setMode(value); setTime("");
        }} />
      <div>
        <p>Each dot marks an available time.</p>
        <AvailabilityCalendar key={mode} label="Appointment date" days={days} value={date}
          onChange={day => { if (date !== day) {setDate(day); setTime("");} }} />
      </div>
      <div>
        <strong aria-live="polite">{label} · 30 min · Pacific time</strong>
        <div className={css.slots} role="group" aria-label="Available times">
          {selected?.slots.map(slot => <Button key={slot} type="button" variant={time===slot ? "primary":"secondary"}
            aria-pressed={time===slot} onClick={() => setTime(slot)}>{slot}</Button>)}
        </div>
      </div>
      <TextArea label="Notes (optional)" rows={2} value={notes} onChange={e => setNotes(e.target.value)} />
      <Button disabled={!selected?.slots.includes(time)} onClick={() => setReview(true)}>Review booking</Button>
    </>}
  </div>;
}
