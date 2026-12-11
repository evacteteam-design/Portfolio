"use client";

import { Popover } from "@base-ui/react/popover";
import { Clock3, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Button, type TextFieldProps } from "./components.js";

export interface TimeFieldProps extends Omit<TextFieldProps, "type" | "value" | "defaultValue" | "min" | "max" | "step"> {
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  step?: number | "any";
}

const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?$/;
const pad = (value: number) => String(value).padStart(2, "0");

function validationMessage(value: string, min?: string, max?: string, step?: number | "any"): string {
  if (!value) return "";
  if (!timePattern.test(value)) return "Enter a valid time in 24-hour format (HH:MM).";
  const probe = document.createElement("input");
  probe.type = "time";
  if (min) probe.min = min;
  if (max) probe.max = max;
  if (step !== undefined) probe.step = String(step);
  probe.value = value;
  return probe.validationMessage;
}

interface TimeColumnProps {
  label: string;
  count: number;
  value: number;
  onChange: (value: number) => void;
}

function TimeColumn({ label, count, value, onChange }: TimeColumnProps) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const selected = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (list && selected) list.scrollTop = selected.offsetTop - list.offsetTop - (list.clientHeight - selected.offsetHeight) / 2;
  }, []);

  function move(event: KeyboardEvent<HTMLButtonElement>, current: number) {
    let next = current;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (current + 1) % count;
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (current + count - 1) % count;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = count - 1;
    else return;
    event.preventDefault();
    onChange(next);
    listRef.current?.querySelector<HTMLButtonElement>(`[data-value="${next}"]`)?.focus();
  }

  return (
    <div className="av-time__column">
      <span className="av-time__column-label">{label}</span>
      <div ref={listRef} className="av-time__list" role="listbox" aria-label={label}>
        {Array.from({ length: count }, (_, index) => (
          <button key={index} type="button" className="av-time__option" role="option"
            data-value={index} aria-selected={value === index} tabIndex={value === index ? 0 : -1}
            onClick={() => onChange(index)} onKeyDown={(event) => move(event, index)}>
            {pad(index)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Enter or select a 24-hour time; the value submitted is HH:MM, optionally with seconds. */
export function TimeField({
  label, hint, error, id, className = "", value, defaultValue, min, max, step,
  disabled, readOnly, onChange, onBlur, onInvalid, onKeyDown,
  "aria-describedby": describedBy, "aria-invalid": invalid, ...props
}: TimeFieldProps) {
  const generatedId = useId();
  const fieldId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [container, setContainer] = useState<HTMLElement | undefined>();
  const [hour, setHour] = useState(0);
  const [minute, setMinute] = useState(0);
  const [suffix, setSuffix] = useState("");
  const [shownValidation, setShownValidation] = useState("");
  const selected = `${pad(hour)}:${pad(minute)}${suffix}`;
  const selectionError = typeof document === "undefined" ? "" : validationMessage(selected, min, max, step);
  const shownError = error || shownValidation;

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.setCustomValidity(validationMessage(input.value, min, max, step));
  }, [value, min, max, step]);

  useEffect(() => {
    const form = inputRef.current?.form;
    if (!form) return;
    const reset = () => {
      setShownValidation("");
      setOpen(false);
      requestAnimationFrame(() => {
        const input = inputRef.current;
        if (input) input.setCustomValidity(validationMessage(input.value, min, max, step));
      });
    };
    form.addEventListener("reset", reset);
    return () => form.removeEventListener("reset", reset);
  }, [props.form, min, max, step]);

  function changeOpen(next: boolean) {
    if (next) {
      const current = inputRef.current?.value ?? "";
      const now = new Date();
      const parsed = timePattern.test(current);
      setHour(parsed ? Number(current.slice(0, 2)) : now.getHours());
      setMinute(parsed ? Number(current.slice(3, 5)) : now.getMinutes());
      setSuffix(parsed ? current.slice(5) : "");
      setContainer(triggerRef.current?.closest<HTMLElement>("dialog, .av-root") ?? undefined);
    }
    setOpen(next);
  }

  function apply() {
    const input = inputRef.current;
    if (!input || selectionError) return;
    const view = input.ownerDocument.defaultView;
    const setter = view && Object.getOwnPropertyDescriptor(view.HTMLInputElement.prototype, "value")?.set;
    const EventConstructor = view?.Event;
    if (!setter || !EventConstructor) throw new Error("Unable to update the time input.");
    setter.call(input, selected);
    input.dispatchEvent(new EventConstructor("input", { bubbles: true }));
    setShownValidation("");
    setOpen(false);
  }

  return (
    <Popover.Root open={open} onOpenChange={changeOpen}>
      <div className="av-field">
        <label className="av-label" htmlFor={fieldId}>{label}</label>
        <div className="av-time">
          <input {...props} ref={inputRef} id={fieldId} type="text"
            className={`av-input av-time__input ${className}`.trim()} placeholder={props.placeholder ?? "HH:MM"}
            value={value} defaultValue={defaultValue} disabled={disabled} readOnly={readOnly}
            aria-invalid={shownError ? true : invalid}
            aria-describedby={[describedBy, `${fieldId}-format`, hint || shownError ? `${fieldId}-description` : ""].filter(Boolean).join(" ")}
            onChange={(event) => {
              event.currentTarget.setCustomValidity(validationMessage(event.currentTarget.value, min, max, step));
              setShownValidation("");
              onChange?.(event);
            }}
            onBlur={(event) => {
              onBlur?.(event);
              setShownValidation(event.currentTarget.value ? event.currentTarget.validationMessage : "");
            }}
            onInvalid={(event) => {
              onInvalid?.(event);
              setShownValidation(event.currentTarget.validationMessage);
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (!event.defaultPrevented && event.altKey && event.key === "ArrowDown" && !disabled && !readOnly) {
                event.preventDefault();
                changeOpen(true);
              }
            }}
          />
          <Popover.Trigger ref={triggerRef} className="av-time__trigger" disabled={disabled || readOnly} aria-label={`Choose ${label}`}>
            <Clock3 size={18} aria-hidden="true" />
          </Popover.Trigger>
        </div>
        <span id={`${fieldId}-format`} className="av-sr-only">Use 24-hour time, for example 14:30.</span>
        {(hint || shownError) && <span id={`${fieldId}-description`} className={shownError ? "av-error" : "av-hint"}>{shownError || hint}</span>}
      </div>
      <Popover.Portal container={container}>
        <Popover.Positioner className="av-time__positioner" positionMethod="fixed" sideOffset={6} collisionPadding={8}>
          <Popover.Popup className="av-time__popup" data-lenis-prevent="">
            <div className="av-time__header">
              <div><Popover.Title className="av-time__title">Choose time</Popover.Title><span className="av-time__format">24-hour format</span></div>
              <Popover.Close className="av-time__close" aria-label="Close time picker"><X size={18} aria-hidden="true" /></Popover.Close>
            </div>
            <div className="av-time__preview" aria-live="polite">{selected}</div>
            <div className="av-time__columns">
              <TimeColumn label="Hour" count={24} value={hour} onChange={setHour} />
              <TimeColumn label="Minute" count={60} value={minute} onChange={setMinute} />
            </div>
            {selectionError && <p className="av-error" role="status">{selectionError}</p>}
            <div className="av-time__footer">
              <Popover.Close render={<Button variant="ghost" size="sm" />}>Cancel</Popover.Close>
              <Button size="sm" disabled={!!selectionError} onClick={apply}>Apply time</Button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
