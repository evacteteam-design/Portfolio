import { useId } from "react";

export interface BarChartItem {
  label: string;
  value: number;
}

export interface BarChartProps {
  title: string;
  data: readonly BarChartItem[];
  selectedIndex?: number;
  layout?: "rows" | "columns";
  onSelect?: (index: number) => void;
  formatValue?: (value: number) => string;
}

export function BarChart({ title, data, selectedIndex, onSelect, layout = "rows", formatValue = (value) => new Intl.NumberFormat().format(value) }: BarChartProps) {
  const id = useId();
  if (data.some((item) => !Number.isFinite(item.value) || item.value < 0)) {
    throw new Error("BarChart values must be finite and non-negative.");
  }
  const columns = layout === "columns" && data.length <= 5 &&
    data.every(({label, value}) => label.length <= 6 && formatValue(value).length <= 5);
  const max = data.reduce((largest, item) => Math.max(largest, item.value), 0);
  return (
    <figure className="av-bar-chart" data-columns={columns} aria-labelledby={id}>
      <figcaption id={id} className="av-bar-chart__title">{title}</figcaption>
      {data.length ? (
        <>
          <div className="av-bar-chart__rows" aria-hidden={onSelect ? undefined : true}>
            {data.map((item, index) => {
              const key = item.label + "-" + index;
              const amount = formatValue(item.value);
              const size = (max ? item.value / max * 100 : 0) + "%";
              const content = (
                <>
                  <span className="av-bar-chart__label"><span>{item.label}</span>{" "}<span>{amount}</span></span>
                  <span className="av-bar-chart__track">
                    <span className="av-bar-chart__bar" style={columns ? { height: size } : { width: size }} />
                  </span>
                </>
              );
              return onSelect ? (
                <button key={key} type="button" className="av-bar-chart__row av-bar-chart__target"
                  aria-pressed={selectedIndex === index}
                  onClick={() => onSelect(index)}>
                  {content}
                </button>
              ) : <div key={key} className="av-bar-chart__row">{content}</div>;
            })}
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
