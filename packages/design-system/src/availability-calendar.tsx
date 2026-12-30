"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { IconButton } from "./components.js";
import { addDays, getDateLabels, getMonthGrid, isIso } from "./date-utils.js";

export interface AvailabilityDay {
  /** ISO date in the calendar's local time, e.g. 2027-06-14. */
  date: string;
  /** Short visible label, such as "$96" or "3 slots". */
  detail?: ReactNode;
  highlight?: boolean;
}
export interface AvailabilityCalendarProps {
  label: string;
  /** Omitted dates are unavailable. */
  days: readonly AvailabilityDay[];
  value: string;
  onChange: (date: string) => void;
  locale?: string;
}

/** Compare availability without opening a separate date picker. Browsing never changes the selection. */
export function AvailabilityCalendar({ label, days, value, onChange, locale = "en-US" }: AvailabilityCalendarProps) {
  const title = useId();
  const labels = getDateLabels(locale);
  const available = new Map(days.filter(day => isIso(day.date)).map(day => [day.date, day]));
  const dates = [...available.keys()].sort();
  const months = [...new Set(dates.map(day => day.slice(0, 7)))];
  const [position, setPosition] = useState({ cursor: "", value });
  const cursor = position.value === value ? position.cursor : value;
  const group = useRef<HTMLDivElement>(null);
  if (!dates.length) return <p role="status">{label} · No dates available.</p>;
  const focus = available.has(cursor) ? cursor : available.has(value) ? value : dates[0];
  const month = focus.slice(0, 7);
  const current = months.indexOf(month);
  const [year, number] = month.split("-").map(Number);
  const weeks = getMonthGrid(year, number, 0);
  const inMonth = dates.filter(d => d.startsWith(month));
  function browse(delta: number, moveFocus = false) {
    const next = months[current + delta];
    if (!next) return;
    const nextDay = value.startsWith(next) && available.has(value) ? value : dates.find(d => d.startsWith(next))!;
    move(nextDay, moveFocus);
  }
  function move(date: string, moveFocus = true) {
    setPosition({ cursor: date, value });
    if (moveFocus) requestAnimationFrame(() => group.current?.querySelector<HTMLButtonElement>('[data-date="' + date + '"]')?.focus());
  }
  function navigate(e: KeyboardEvent<HTMLButtonElement>, date: string) {
    const i = dates.indexOf(date);
    const keys: Record<string, string | undefined> = {
      ArrowLeft: dates[i - 1], ArrowRight: dates[i + 1],
      ArrowDown: dates.find(d => d >= addDays(date, 7)),
      ArrowUp: dates.slice().reverse().find(d => d <= addDays(date, -7)),
      Home: inMonth[0], End: inMonth[inMonth.length - 1],
    };
    if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      browse(e.key === "PageDown" ? 1 : -1, true);
    } else if (Object.prototype.hasOwnProperty.call(keys, e.key)) {
      e.preventDefault();
      if (keys[e.key]) move(keys[e.key]!);
    }
  }
  return <div ref={group} className="av-availability" role="group" aria-label={label}>
    <div className="av-availability__nav">
      <IconButton type="button" variant="ghost" label="Previous month" disabled={!current} onClick={() => browse(-1)}>
        <ChevronLeft size={18} aria-hidden />
      </IconButton>
      <strong id={title} aria-live="polite">{labels.monthYear(year, number)}</strong>
      <IconButton type="button" variant="ghost" label="Next month" disabled={current === months.length - 1} onClick={() => browse(1)}>
        <ChevronRight size={18} aria-hidden />
      </IconButton>
    </div>
    <div className="av-availability__grid" aria-labelledby={title} role="group">
      {labels.weekdaysShort.map((name,i) => <span aria-hidden key={i}>{name}</span>)}
      {weeks.filter(week => week.some(Boolean)).flat().map((date, i) => {
        if (!date) return <span key={i} />;
        const day = available.get(date);
        return <button key={date} type="button" data-date={date} disabled={!day}
          aria-describedby={`${title}-${date}`}
          aria-pressed={date === value} tabIndex={date === focus ? 0 : -1}
          data-highlight={day?.highlight} onKeyDown={e => navigate(e,date)}
          onClick={() => { setPosition({ cursor: date, value: date }); onChange(date); }}>
          {Number(date.slice(-2))}{" "}
          {day?.detail != null && <small>{day.detail}</small>}
          <span id={`${title}-${date}`} hidden>{labels.fullDate(date)}</span>
        </button>;
      })}
    </div>
  </div>;
}
