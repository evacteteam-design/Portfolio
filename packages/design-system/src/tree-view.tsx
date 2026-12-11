"use client";

import { ChevronRight } from "lucide-react";
import { useRef, useState, type KeyboardEvent } from "react";

export interface TreeItem {
  id: string;
  label: string;
  children?: readonly TreeItem[];
}

export interface TreeViewProps {
  label: string;
  items: readonly TreeItem[];
  defaultExpanded?: readonly string[];
  onSelect?: (item: TreeItem) => void;
}

export function TreeView({ label, items, defaultExpanded = [], onSelect }: TreeViewProps) {
  const [expanded, setExpanded] = useState(() => new Set(defaultExpanded));
  const [focused, setFocused] = useState(items[0]?.id);
  const [selected, setSelected] = useState<string>();
  const refs = useRef(new Map<string, HTMLLIElement>());
  const visible: Array<{ item: TreeItem; parent?: string }> = [];
  const ids = new Set<string>();

  function collect(nodes: readonly TreeItem[], parent?: string, shown = true) {
    for (const item of nodes) {
      if (ids.has(item.id)) throw new Error(`Duplicate tree item id: ${item.id}`);
      ids.add(item.id);
      if (shown) visible.push({ item, parent });
      if (item.children) collect(item.children, item.id, shown && expanded.has(item.id));
    }
  }
  collect(items);
  const focusId = visible.some(({ item }) => item.id === focused) ? focused : visible[0]?.item.id;

  function focus(id: string | undefined) {
    if (!id) return;
    setFocused(id);
    refs.current.get(id)?.focus();
  }

  function toggle(id: string) {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function select(item: TreeItem) {
    setSelected(item.id);
    onSelect?.(item);
  }

  function handleKey(event: KeyboardEvent<HTMLLIElement>, item: TreeItem, parent?: string) {
    if (event.target !== event.currentTarget) return;
    const index = visible.findIndex((entry) => entry.item.id === item.id);
    const branch = Boolean(item.children?.length);
    switch (event.key) {
      case "ArrowDown": focus(visible[Math.min(index + 1, visible.length - 1)]?.item.id); break;
      case "ArrowUp": focus(visible[Math.max(index - 1, 0)]?.item.id); break;
      case "Home": focus(visible[0]?.item.id); break;
      case "End": focus(visible[visible.length - 1]?.item.id); break;
      case "ArrowRight":
        if (branch && !expanded.has(item.id)) toggle(item.id);
        else if (branch) focus(item.children?.[0]?.id);
        break;
      case "ArrowLeft":
        if (branch && expanded.has(item.id)) toggle(item.id);
        else focus(parent);
        break;
      case "Enter":
      case " ": select(item); break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
  }

  function renderItems(nodes: readonly TreeItem[], parent?: string) {
    return nodes.map((item) => {
      const branch = Boolean(item.children?.length);
      const isExpanded = expanded.has(item.id);
      return (
        <li
          key={item.id}
          ref={(element) => { if (element) refs.current.set(item.id, element); else refs.current.delete(item.id); }}
          role="treeitem"
          tabIndex={item.id === focusId ? 0 : -1}
          aria-expanded={branch ? isExpanded : undefined}
          aria-selected={selected === item.id}
          onFocus={(event) => { if (event.target === event.currentTarget) setFocused(item.id); }}
          onKeyDown={(event) => handleKey(event, item, parent)}
          onClick={(event) => {
            event.stopPropagation();
            focus(item.id);
            select(item);
            if (branch) toggle(item.id);
          }}
        >
          <div className="av-tree__row">
            {branch ? <ChevronRight className={`av-tree__chevron${isExpanded ? " av-tree__chevron--open" : ""}`} size={16} aria-hidden="true" /> : <span className="av-tree__spacer" aria-hidden="true" />}
            <span>{item.label}</span>
          </div>
          {branch && isExpanded && <ul role="group">{renderItems(item.children ?? [], item.id)}</ul>}
        </li>
      );
    });
  }

  return <ul className="av-tree" role="tree" aria-label={label}>{renderItems(items)}</ul>;
}
