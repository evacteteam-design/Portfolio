"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactElement } from "react";

export interface Command {
  id: string;
  label: string;
  onSelect: () => void;
  keywords?: string;
}

export interface CommandPaletteProps {
  trigger: ReactElement;
  commands: readonly Command[];
  title?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function CommandPalette({ trigger, commands, title = "Commands", open, onOpenChange }: CommandPaletteProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [container, setContainer] = useState<HTMLElement | undefined>();
  const triggerRef = useRef<HTMLElement>(null);
  const activeRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const isOpen = open ?? uncontrolledOpen;
  const filtered = commands.filter((command) => `${command.label} ${command.keywords ?? ""}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  const current = Math.min(active, Math.max(filtered.length - 1, 0));

  useEffect(() => {
    if (isOpen) activeRef.current?.scrollIntoView?.({ block: "nearest" });
  }, [isOpen, current, query]);

  function changeOpen(next: boolean) {
    if (next) setContainer(triggerRef.current?.closest<HTMLElement>("dialog, .av-root") ?? undefined);
    if (open === undefined) setUncontrolledOpen(next);
    if (!next) { setQuery(""); setActive(0); }
    onOpenChange?.(next);
  }

  function run(command: Command) {
    changeOpen(false);
    command.onSelect();
  }

  return (
    <Dialog.Root open={isOpen} onOpenChange={changeOpen}>
      <Dialog.Trigger ref={(element: HTMLButtonElement | null) => { triggerRef.current = element; }} render={trigger} />
      <Dialog.Portal container={container}>
        <Dialog.Backdrop className="av-command__backdrop" />
        <Dialog.Popup className="av-command" data-lenis-prevent="">
          <div className="av-command__header">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close className="av-button av-button--ghost av-button--sm" aria-label="Close commands"><X size={16} aria-hidden="true" /></Dialog.Close>
          </div>
          <div className="av-command__search">
            <Search size={18} aria-hidden="true" />
            <input
              autoFocus
              role="combobox"
              aria-label={`Search ${title}`}
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-autocomplete="list"
              aria-activedescendant={filtered.length ? `${id}-option-${current}` : undefined}
              value={query}
              placeholder="Search commands"
              onChange={(event) => { setQuery(event.currentTarget.value); setActive(0); }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  if (filtered.length) setActive((current + (event.key === "ArrowDown" ? 1 : -1) + filtered.length) % filtered.length);
                } else if (event.key === "Enter" && filtered[current]) {
                  event.preventDefault();
                  run(filtered[current]);
                }
              }}
            />
          </div>
          <div id={`${id}-list`} className="av-command__list" role="listbox" aria-label={title}>
            {filtered.map((command, index) => (
              <div
                key={command.id}
                id={`${id}-option-${index}`}
                role="option"
                ref={index === current ? activeRef : undefined}
                aria-selected={index === current}
                className="av-command__option"
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => setActive(index)}
                onClick={() => run(command)}
              >
                {command.label}
              </div>
            ))}
          </div>
          {!filtered.length && <p className="av-command__empty" role="status">No commands found.</p>}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
