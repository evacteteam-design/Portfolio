"use client";

import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@akhil-vanga/design-system";
import arrival from "../island.module.css";

/**
 * Shared shell for the map and settings dialogs. Focus moves inside when it opens, Tab stays inside,
 * Escape closes it, and focus returns to what opened it.
 */
export function Dialog({ label, title, titleId, onClose, children, width, maxHeight, className, footerAction }: {
  label: string;
  title: string;
  titleId: string;
  onClose: () => void;
  children: ReactNode;
  width?: string;
  maxHeight?: string;
  className?: string;
  footerAction?: ReactNode;
}) {
  const root = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const opener = document.activeElement;
    const dialog = root.current!;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  const style: CSSProperties = { width, maxHeight };
  return <dialog ref={root} className={[arrival.housePanel, className].filter(Boolean).join(" ")} style={style} aria-labelledby={titleId}
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onKeyDown={(event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }}
    onClick={(event) => {
      if (event.target !== event.currentTarget) return;
      const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onClose();
    }}>
      <header className={arrival.panelHead}>
        <div><span className={arrival.eyebrow}>{label}</span>
          <h2 id={titleId}>{title}</h2></div>
        <button type="button" className={arrival.panelClose} onClick={onClose} aria-label={`Close ${title}`}>
          <X aria-hidden="true" />
        </button>
      </header>
      <div className={arrival.panelScroll} tabIndex={0} role="region" aria-label={`${title} content`}>{children}</div>
      <footer className={`${arrival.panelFoot} ${footerAction ? arrival.panelFootWithAction : ""}`}>
        {footerAction}
        <Button size="lg" type="button" onClick={onClose}>Close</Button>
      </footer>
  </dialog>;
}
