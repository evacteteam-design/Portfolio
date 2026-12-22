import { useId } from "react";

export interface BarChartItem {
  label: string;
  value: number;
}

export interface BarChartProps {
  title: string;
  data: readonly BarChartItem[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  formatValue?: (value: number) => string;
}

export function BarChart({ title, data, selectedIndex, onSelect, formatValue = (value) => new Intl.NumberFormat().format(value) }: BarChartProps) {
  const id = useId();
  if (data.some((item) => !Number.isFinite(item.value) || item.value < 0)) {
    throw new Error("BarChart values must be finite and non-negative.");
  }
  const max = data.reduce((largest, item) => Math.max(largest, item.value), 0);
  return (
    <figure className="av-bar-chart" aria-labelledby={id}>
      <figcaption id={id} className="av-bar-chart__title">{title}</figcaption>
      {data.length ? (
        <>
          <div className="av-bar-chart__rows" aria-hidden={onSelect ? undefined : true}>
            {data.map((item, index) => (
              <div key={`${item.label}-${index}`} className="av-bar-chart__row">
                {onSelect && <button type="button" className="av-bar-chart__target" aria-pressed={selectedIndex === index}
                  aria-label={item.label + " · " + formatValue(item.value)} onClick={() => onSelect(index)} />}
                <div aria-hidden={onSelect ? true : undefined} className="av-bar-chart__label"><span>{item.label}</span><span>{formatValue(item.value)}</span></div>
                <div className="av-bar-chart__track"><div className="av-bar-chart__bar" style={{ width: `${max ? item.value / max * 100 : 0}%` }} /></div>
              </div>
            ))}
          </div>
          <table className="av-sr-only">
            <caption>{title}</caption>
            <thead><tr><th scope="col">Category</th><th scope="col">Value</th></tr></thead>
            <tbody>{data.map((item, index) => <tr key={`${item.label}-${index}`}><th scope="row">{item.label}</th><td>{formatValue(item.value)}</td></tr>)}</tbody>
          </table>
        </>
      ) : <p className="av-bar-chart__empty">No data available.</p>}
    </figure>
  );
}
