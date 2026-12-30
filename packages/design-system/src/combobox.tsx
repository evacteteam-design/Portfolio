"use client";

import { Combobox } from "@base-ui/react/combobox";
import { Check, ChevronDown, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

export interface ComboboxOption {
  value: string;
  label: string;
  disabled?: boolean;
}

interface CommonProps {
  label: string;
  options: readonly ComboboxOption[];
  name?: string;
  disabled?: boolean;
  required?: boolean;
  placeholder?: string;
}

export interface ComboboxFieldProps extends CommonProps {
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

export interface MultiSelectFieldProps extends CommonProps {
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: string[]) => void;
}

function findOption(options: readonly ComboboxOption[], value: string): ComboboxOption {
  const option = options.find((item) => item.value === value);
  if (!option) throw new Error(`Unknown combobox value: ${value}`);
  return option;
}

function OptionsPopup({ container, label }: { label: string; container: HTMLElement | undefined }) {
  return (
    <Combobox.Portal container={container}>
      <Combobox.Positioner className="av-combobox__positioner" sideOffset={4} collisionPadding={8}>
        <Combobox.Popup className="av-combobox__popup" data-lenis-prevent="">
          <Combobox.Empty className="av-combobox__empty">No options found.</Combobox.Empty>
          <Combobox.List aria-label={label} className="av-combobox__list">
            {(option: ComboboxOption) => (
              <Combobox.Item key={option.value} value={option} disabled={option.disabled} className="av-combobox__option">
                <span>{option.label}</span>
                <Combobox.ItemIndicator><Check size={16} aria-hidden="true" /></Combobox.ItemIndicator>
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}

export function ComboboxField({ label, options, value, defaultValue, onValueChange, name, disabled, required, placeholder = "Search options" }: ComboboxFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [container, setContainer] = useState<HTMLElement | undefined>();
  const initialValue = useRef(defaultValue ?? null);
  const [uncontrolledValue, setUncontrolledValue] = useState(defaultValue ?? null);
  const selected = value === undefined ? uncontrolledValue : value;

  useEffect(() => {
    if (value !== undefined) return;
    const form = inputRef.current?.form;
    if (!form) return;
    const reset = () => setUncontrolledValue(initialValue.current);
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [value]);

  return (
    <Combobox.Root
      items={options}
      modal={false}
      name={name}
      disabled={disabled}
      required={required}
      value={selected === null ? null : findOption(options, selected)}
      isItemEqualToValue={(a: ComboboxOption, b: ComboboxOption) => a.value === b.value}
      onValueChange={(option: ComboboxOption | null) => {
        const next = option?.value ?? null;
        if (value === undefined) setUncontrolledValue(next);
        onValueChange?.(next);
      }}
      onOpenChange={(open) => {
        if (open) setContainer(inputRef.current?.closest<HTMLElement>("dialog, .av-root") ?? undefined);
      }}
    >
      <div className="av-field">
        <label className="av-label" htmlFor={id}>{label}</label>
        <Combobox.InputGroup className="av-combobox__input-group">
          <Combobox.Input ref={inputRef} id={id} className="av-combobox__input" placeholder={placeholder} />
          <Combobox.Trigger className="av-combobox__trigger" aria-label={`Show ${label} options`}><ChevronDown size={18} aria-hidden="true" /></Combobox.Trigger>
        </Combobox.InputGroup>
      </div>
      <OptionsPopup container={container} label={label} />
    </Combobox.Root>
  );
}

export function MultiSelectField({ label, options, value, defaultValue, onValueChange, name, disabled, required, placeholder = "Search options" }: MultiSelectFieldProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [container, setContainer] = useState<HTMLElement | undefined>();
  const initialValue = useRef([...(defaultValue ?? [])]);
  const [uncontrolledValue, setUncontrolledValue] = useState<readonly string[]>(() => [...(defaultValue ?? [])]);
  const selected = value === undefined ? uncontrolledValue : value;

  useEffect(() => {
    if (value !== undefined) return;
    const form = inputRef.current?.form;
    if (!form) return;
    const reset = () => setUncontrolledValue(initialValue.current);
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [value]);

  return (
    <Combobox.Root
      multiple
      items={options}
      modal={false}
      name={name}
      disabled={disabled}
      required={required}
      value={selected.map((item) => findOption(options, item))}
      isItemEqualToValue={(a: ComboboxOption, b: ComboboxOption) => a.value === b.value}
      onValueChange={(items: ComboboxOption[]) => {
        const next = items.map((item) => item.value);
        if (value === undefined) setUncontrolledValue(next);
        onValueChange?.(next);
      }}
      onOpenChange={(open) => {
        if (open) setContainer(inputRef.current?.closest<HTMLElement>("dialog, .av-root") ?? undefined);
      }}
    >
      <div className="av-field">
        <label className="av-label" htmlFor={id}>{label}</label>
        <Combobox.InputGroup className="av-combobox__input-group">
          <Combobox.Value>
            {(selected: ComboboxOption[]) => (
              <Combobox.Chips className="av-combobox__chips" aria-label={selected.length ? `Selected ${label}` : undefined}>
                {selected.map((option) => (
                  <Combobox.Chip key={option.value} className="av-combobox__chip" aria-label={option.label}>
                    {option.label}
                    <Combobox.ChipRemove className="av-combobox__remove" aria-label={`Remove ${option.label}`}><X size={14} aria-hidden="true" /></Combobox.ChipRemove>
                  </Combobox.Chip>
                ))}
                <Combobox.Input ref={inputRef} id={id} className="av-combobox__input" placeholder={selected.length ? "" : placeholder} aria-description={selected.length ? `${selected.length} selected. Press Left Arrow at the start of the input to reach selected items.` : undefined} />
              </Combobox.Chips>
            )}
          </Combobox.Value>
          <Combobox.Trigger className="av-combobox__trigger" aria-label={`Show ${label} options`}><ChevronDown size={18} aria-hidden="true" /></Combobox.Trigger>
        </Combobox.InputGroup>
      </div>
      <OptionsPopup container={container} label={label} />
    </Combobox.Root>
  );
}
