"use client";

import { DateField } from "./date-field.js";
import { isIso, type WeekStart } from "./date-utils.js";

export interface DateRange {
  start: string;
  end: string;
}

export interface DateRangeFieldProps {
  label: string;
  value: DateRange;
  onChange: (value: DateRange) => void;
  startName?: string;
  endName?: string;
  min?: string;
  max?: string;
  locale?: string;
  weekStartsOn?: WeekStart;
  disabled?: boolean;
  required?: boolean;
}

export function DateRangeField({ label, value, onChange, startName, endName, min, max, locale, weekStartsOn, disabled, required }: DateRangeFieldProps) {
  for (const date of [value.start, value.end, min, max]) {
    if (date && !isIso(date)) throw new Error(`Invalid date: ${date}`);
  }
  if (min && max && min > max) throw new Error("Minimum date must not be after maximum date.");
  const endMin = value.start && (!min || value.start > min) ? value.start : min;
  const rangeError = value.start && value.end && value.end < value.start ? "End date must be on or after the start date." : undefined;
  return (
    <fieldset className="av-date-range" disabled={disabled}>
      <legend className="av-label">{label}</legend>
      <div className="av-date-range__fields">
        <DateField label="Start date" name={startName} value={value.start} onChange={(start) => onChange({ ...value, start })} min={min} max={max} locale={locale} weekStartsOn={weekStartsOn} required={required} disabled={disabled} />
        <DateField label="End date" name={endName} value={value.end} onChange={(end) => onChange({ ...value, end })} min={endMin} max={max} locale={locale} weekStartsOn={weekStartsOn} required={required} disabled={disabled} error={rangeError} />
      </div>
    </fieldset>
  );
}
