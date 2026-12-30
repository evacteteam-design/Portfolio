import { useId } from "react";
import { Checkbox, ComboboxField, RadioGroup, SelectField } from "@akhil-vanga/design-system";
import { chooseSingle } from "../lib/component-policy";
import type { WireframeBlock } from "@/types/ux-architect";

/** The catalog's approval example and Planner use the same selection controls. */
export function PrototypeSelection({ block, value, onChange, unavailable }: {
  block: WireframeBlock;
  value: string;
  onChange: (value: string) => void;
  unavailable?: string;
}) {
  const name = useId();
  const label = block.label + (block.required ? "" : " (optional)");
  if (block.control === "check") {
    return <Checkbox label={label} checked={!!value} onChange={e => onChange(e.target.checked ? "Confirmed" : "")} />;
  }
  const options = (block.items ?? []).map((item,i)=>({
    value:String(i), label:[item.label,item.detail,item.status].filter(Boolean).join(" · "), disabled:String(i)===unavailable,
  }));
  const choice = chooseSingle(options.map(o=>o.label), false, !!block.required);
  if (choice === "ComboboxField") return <ComboboxField label={label} required={block.required}
    options={options} value={options.some(o=>o.value===value) ? value : null} onValueChange={v=>onChange(v ?? "")} />;
  if (choice === "RadioGroup") return <RadioGroup legend={label} options={options} name={name}
    value={value} onChange={onChange} />;
  return (
    <SelectField label={label} value={value} required={block.required} onChange={e => onChange(e.target.value)}>
      <option value="">Choose an option</option>
      {options.map(o => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
    </SelectField>
  );
}
