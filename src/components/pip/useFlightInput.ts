"use client";

import { useEffect, type RefObject } from "react";
import { input, setZoom } from "@/lib/pip/state";

const HANDLED = new Set(["arrowup", "arrowdown", "arrowleft", "arrowright", " "]);

function isTyping() {
  const el = document.activeElement;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || (el as HTMLElement).isContentEditable);
}

interface Options {
  enabled: boolean;
  onInteract?: () => void;
  onToggleUi?: () => void;
}

/** Keyboard, wheel, pointer-hold and pinch controls for flying Pip. */
export function useFlightInput(target: RefObject<HTMLElement | null>, { enabled, onInteract, onToggleUi }: Options) {
  useEffect(() => {
    const el = target.current;
    if (!el || !enabled) return;
    const touches = new Map<number, { x: number; y: number }>();
    let pinchStart = 1;
    let pinchZoom = 1;
    const pinchDistance = () => {
      const [a, b] = [...touches.values()];
      return Math.hypot(a.x - b.x, a.y - b.y) || 1;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (isTyping() || e.ctrlKey || e.metaKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === "+" || key === "=") { setZoom(input.zoom * 1.25); return; }
      if (key === "-" || key === "_") { setZoom(input.zoom / 1.25); return; }
      if (key === "0") { setZoom(1); return; }
      if (key === "h") { onToggleUi?.(); return; }
      if (key === "e") { onInteract?.(); return; }
      if (key === " " && document.activeElement && /^(BUTTON|A)$/.test(document.activeElement.tagName)) return;
      if (HANDLED.has(key)) e.preventDefault();
      input.keys.add(key);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      input.keys.delete(e.key.toLowerCase());
      if (e.key === "Shift") input.keys.delete("shift");
    };
    const reset = () => {
      input.keys.clear();
      input.pointerDown = false;
      input.boostHeld = false;
      touches.clear();
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setZoom(input.zoom * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0015)));
    };
    const onPointerDown = (e: PointerEvent) => {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) {
        input.pointerDown = false;
        pinchStart = pinchDistance();
        pinchZoom = input.zoom;
        return;
      }
      if (touches.size > 2) return;
      input.pointerDown = true;
      input.pointerX = e.clientX;
      input.pointerY = e.clientY;
      el.setPointerCapture?.(e.pointerId);
      el.style.cursor = "grabbing";
    };
    const onPointerMove = (e: PointerEvent) => {
      const point = touches.get(e.pointerId);
      if (point) {
        point.x = e.clientX;
        point.y = e.clientY;
        if (touches.size === 2) setZoom((pinchZoom * pinchDistance()) / pinchStart);
      }
      if (input.pointerDown && touches.size === 1) {
        input.pointerX = e.clientX;
        input.pointerY = e.clientY;
      }
    };
    const onPointerEnd = (e: PointerEvent) => {
      touches.delete(e.pointerId);
      if (touches.size === 0) input.pointerDown = false;
      el.style.cursor = "grab";
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", reset);
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerEnd);
    el.addEventListener("pointercancel", onPointerEnd);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", reset);
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerEnd);
      el.removeEventListener("pointercancel", onPointerEnd);
      reset();
    };
  }, [target, enabled, onInteract, onToggleUi]);
}
