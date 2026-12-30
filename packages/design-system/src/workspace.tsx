"use client";

import type { ComponentPropsWithoutRef } from "react";
import { Minus, Plus, Search } from "lucide-react";
import { IconButton } from "./components.js";
import type { BarChartProps } from "./bar-chart.js";

/** A whole record acts as one target. Put any secondary actions beside the row. */
export function ActionRow({ selected, className = "", ...props }:
  Omit<ComponentPropsWithoutRef<"button">, "type" | "aria-pressed"> & { selected?: boolean }) {
  return <button type="button" className={("av-action-row " + className).trim()} aria-pressed={selected} {...props} />;
}

export function SearchField({ label, value, onChange }: {
  label: string; value: string; onChange: (text: string) => void;
}) {
  return <div className="av-search">
    <Search size={17} aria-hidden />
    <input className="av-input" type="search" value={value} placeholder={label} aria-label={label}
      onChange={e => onChange(e.target.value)} />
  </div>;
}

export function SegmentedControl({ label, options, value, onChange }: {
  label: string; options: readonly string[]; value: string; onChange: (text: string) => void;
}) {
  return <div role="group" aria-label={label} className="av-segments">
    {options.map(option => <button type="button" key={option} aria-pressed={option === value}
      onClick={() => onChange(option)}>{option}</button>)}
  </div>;
}

export function QuantityStepper({ label, value, onChange, min = 0, max = 99 }: {
  label: string; value: number; onChange: (n: number) => void; min?: number; max?: number;
}) {
  return <div role="group" aria-label={label} className="av-stepper">
    <IconButton type="button" label={"Remove one " + label} size="sm" disabled={value <= min}
      onClick={() => onChange(Math.max(min, value - 1))}><Minus size={15} aria-hidden /></IconButton>
    <output aria-label={label + " quantity"}>{value}</output>
    <IconButton type="button" label={"Add one " + label} size="sm" disabled={value >= max}
      onClick={() => onChange(Math.min(max, value + 1))}><Plus size={15} aria-hidden /></IconButton>
  </div>;
}

export function ProgressRing({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  const total = Number.isFinite(max) && max > 0 ? max : 0;
  const count = Number.isFinite(value) ? Math.min(total, Math.max(0, value)) : 0;
  const percent = total ? Math.round(100 * count / total) : 0;
  return <div className="av-ring" role="progressbar" aria-label={label} aria-valuenow={percent}
    aria-valuetext={total ? count + " of " + total + " (" + percent + "%)" : "No items"}>
    <svg viewBox="0 0 160 160" aria-hidden>
      <circle cx="80" cy="80" r="68" />
      {percent > 0 && <circle cx="80" cy="80" r="68" pathLength="100" strokeDasharray={percent + " 100"} />}
    </svg>
    <div><strong>{percent}%</strong><span>{total ? count + " of " + total : "No items"}</span></div>
  </div>;
}

// Preserve chronological order and expose the underlying series without relying on SVG.
export function LineChart({ title, data, selectedIndex, onSelect, formatValue = String }: BarChartProps) {
  const series = data.map((item,index) => ({ ...item, index })).filter(point => Number.isFinite(point.value));
  if (!series.length) return <figure className="av-line"><figcaption>{title}</figcaption><p>No data available.</p></figure>;
  const values = series.map(p => p.value);
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  // Keep the end targets inside a narrow plot without shrinking the tap area.
  const targetWidth = `min(44px, ${85 / series.length}%)`;
  const halfWidth = `calc(${targetWidth} / 2)`;
  const points = series.map(({ label, value, index }, i) => ({
    label, value, index, x: series.length === 1 ? 160 : 20 + (280 * i) / (series.length - 1),
    y: 109 - 87 * (value - lo) / (hi - lo || 1),
  }));
  return <figure className="av-line">
    <figcaption>{title}</figcaption>
    <div className="av-line__plot">
    <svg viewBox="0 0 320 120" aria-hidden>
      {[13,45,77,109].map(y => <path key={y} d={"M10 " + y + "h300"} />)}
      <polyline points={points.map(p => p.x + "," + p.y).join(" ")} />
      {points.map((p,i) => <circle key={i} cx={p.x} cy={p.y} data-selected={p.index === selectedIndex} r="3.5"><title>{p.label + " · " + formatValue(p.value)}</title></circle>)}
      {points.length <= 8 && points.map((p, i) => formatValue(p.value).length <= 5 &&
        <text key={i} x={p.x} y={p.y - 9} textAnchor="middle">{formatValue(p.value)}</text>)}
    </svg>
    {onSelect && points.map(p => <button key={p.index} type="button" aria-pressed={selectedIndex === p.index}
      aria-label={p.label + " · " + formatValue(p.value)} onClick={() => onSelect(p.index)}
      style={{
        left: `clamp(${halfWidth}, ${100 * p.x / 320}%, 100% - ${halfWidth})`,
        top: 100 * p.y / 120 + "%", width: targetWidth,
      }} />)}
    </div>
    {points.length > 2 && points.length <= 5 && points.every(p => p.label.length <= 3)
      ? <div className="av-line__days" aria-hidden>{points.map(p =>
          <span key={p.index} style={{ left: 100 * p.x / 320 + "%" }}>{p.label}</span>)}</div>
      : <div aria-hidden><span>{series[0].label}</span>{series.length > 1 && <span>{series[series.length - 1].label}</span>}</div>}
    <details><summary>View values</summary>
      <table><caption className="av-sr-only">{title}</caption><tbody>
        {series.map((p,i) => <tr key={i}><th scope="row">{p.label}</th><td>{formatValue(p.value)}</td></tr>)}
      </tbody></table>
    </details>
  </figure>;
}
