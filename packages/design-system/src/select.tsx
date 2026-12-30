"use client";

import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { Children, isValidElement, useEffect, useId, useRef, useState, type ReactNode, type SelectHTMLAttributes } from "react";

export type SelectControlProps = Pick<
  SelectHTMLAttributes<HTMLSelectElement>,
  | "id" | "name" | "form" | "onChange" | "disabled" | "required"
  | "className" | "aria-label" | "aria-labelledby" | "aria-describedby" | "aria-invalid"
> & { value?: string | number; defaultValue?: string | number; children: ReactNode };

export interface SelectFieldProps extends SelectControlProps {
  label: string;
  hint?: string;
  error?: string;
}

type OptionProps = { value?: string | number; disabled?: boolean; children?: ReactNode };

export function SelectControl({
  id, name, form, value, defaultValue, onChange, disabled, required, className = "",
  children, "aria-label": ariaLabel, "aria-labelledby": labelledBy,
  "aria-describedby": describedBy, "aria-invalid": ariaInvalid,
}: SelectControlProps) {
  const generatedId = useId();
  const validationId = `${generatedId}-validation`;
  const selectRef = useRef<HTMLSelectElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const [validationMessage, setValidationMessage] = useState("");
  const options = Children.toArray(children).map((child) => {
    if (!isValidElement<OptionProps>(child) || child.type !== "option") {
      throw new Error("SelectControl only supports option children.");
    }
    const parts = Children.toArray(child.props.children);
    if (parts.some((part) => typeof part !== "string" && typeof part !== "number")) {
      throw new Error("SelectControl options must have text labels.");
    }
    const label = parts.join("");
    return { value: String(child.props.value ?? label), label, disabled: child.props.disabled };
  });
  const initialValue = String(defaultValue ?? options.find((option) => !option.disabled)?.value ?? "");
  const [uncontrolledValue, setUncontrolledValue] = useState(initialValue);
  const selectedValue = value === undefined ? uncontrolledValue : String(value);
  const selectedIndex = options.findIndex((option) => option.value === selectedValue);

  useEffect(() => {
    const ownerForm = selectRef.current?.form;
    if (!ownerForm) return;
    const reset = () => {
      if (value === undefined) setUncontrolledValue(initialValue);
      setValidationMessage("");
    };
    ownerForm.addEventListener("reset", reset);
    return () => ownerForm.removeEventListener("reset", reset);
  }, [value, initialValue, form]);

  return (
    <span className="av-select-control">
      <select
        ref={selectRef}
        className="av-sr-only"
        aria-hidden="true"
        tabIndex={-1}
        name={name}
        form={form}
        value={selectedValue}
        disabled={disabled}
        required={required}
        onChange={(event) => {
          if (value === undefined) setUncontrolledValue(event.currentTarget.value);
          setValidationMessage("");
          onChange?.(event);
        }}
        onInvalid={(event) => {
          event.preventDefault();
          setValidationMessage(event.currentTarget.validationMessage);
          triggerRef.current?.focus();
        }}
      >
        {children}
      </select>
      <Select.Root
        value={selectedIndex < 0 ? null : `option-${selectedIndex}`}
        disabled={disabled}
        modal={false}
        onOpenChange={(open) => {
          if (open) setPortalContainer(triggerRef.current?.closest<HTMLElement>("dialog, .av-root") ?? null);
        }}
        onValueChange={(next) => {
          if (next === null) return;
          const option = options[Number(next.slice(7))];
          const select = selectRef.current;
          if (!option || !select) return;
          select.value = option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
        }}
      >
        <Select.Trigger
          ref={triggerRef}
          id={id}
          className={`av-select ${className}`.trim()}
          aria-label={ariaLabel}
          aria-labelledby={labelledBy}
          aria-describedby={[describedBy, validationMessage ? validationId : ""].filter(Boolean).join(" ") || undefined}
          aria-invalid={ariaInvalid || (validationMessage ? true : undefined)}
          aria-required={required || undefined}
        >
          <Select.Value>{options[selectedIndex]?.label}</Select.Value>
          <Select.Icon className="av-select__icon"><ChevronDown size={18} aria-hidden="true" /></Select.Icon>
        </Select.Trigger>
        <Select.Portal container={portalContainer ?? undefined}>
          <Select.Positioner className="av-select__positioner" positionMethod="fixed" alignItemWithTrigger={false} sideOffset={4} collisionPadding={8}>
            <Select.Popup
              className="av-select__content"
              data-lenis-prevent=""
              onKeyDown={(event) => {
                if (event.key === "Escape") event.stopPropagation();
              }}
            >
              <Select.List aria-label={ariaLabel} aria-labelledby={labelledBy} className="av-select__viewport">
                {options.map((option, index) => (
                  <Select.Item className="av-select__option" key={`${index}-${option.value}`} value={`option-${index}`} disabled={option.disabled}>
                    <Select.ItemText>{option.label}</Select.ItemText>
                    <Select.ItemIndicator className="av-select__check"><Check size={16} aria-hidden="true" /></Select.ItemIndicator>
                  </Select.Item>
                ))}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      {validationMessage && <span id={validationId} className="av-error" role="alert">{validationMessage}</span>}
    </span>
  );
}

export function SelectField({ label, hint, error, id, className = "", children, "aria-describedby": describedBy, "aria-invalid": invalid, ...props }: SelectFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const descriptionId = `${fieldId}-description`;

  return (
    <div className="av-field">
      <label className="av-label" id={`${generatedId}-label`} htmlFor={fieldId}>{label}</label>
      <SelectControl
        id={fieldId}
        aria-labelledby={props["aria-label"] ? undefined : `${generatedId}-label`}
        className={className}
        aria-invalid={error ? true : invalid}
        aria-describedby={[describedBy, hint || error ? descriptionId : ""].filter(Boolean).join(" ") || undefined}
        {...props}
      >
        {children}
      </SelectControl>
      {(hint || error) && (
        <span id={descriptionId} className={error ? "av-error" : "av-hint"}>{error ?? hint}</span>
      )}
    </div>
  );
}
