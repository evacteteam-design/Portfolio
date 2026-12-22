import { Checkbox, SelectField } from "@akhil-vanga/design-system";
import type { WireframeBlock } from "@/types/ux-architect";

/** The catalog's approval example and Planner use the same selection controls. */
export function PrototypeSelection({ block, value, onChange, unavailable }: {
  block: WireframeBlock;
  value: string;
  onChange: (value: string) => void;
  unavailable?: string;
}) {
  const label = block.label + (block.required ? "" : " (optional)");
  if (block.control === "check") {
    return <Checkbox label={label} checked={!!value} onChange={e => onChange(e.target.checked ? "Confirmed" : "")} />;
  }
  return (
    <SelectField label={label} value={value} required={block.required} onChange={e => onChange(e.target.value)}>
      <option value="">Choose an option</option>
      {block.items?.map((item, i) => (
        <option key={i} value={String(i)} disabled={String(i) === unavailable}>
          {[item.label, item.detail, item.status].filter(Boolean).join(" · ")}
        </option>
      ))}
    </SelectField>
  );
}
