"use client";

import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer";
import { Popover as PopoverPrimitive } from "@base-ui/react/popover";
import { X } from "lucide-react";
import { useRef, useState, type ReactElement, type ReactNode } from "react";

export interface OverlayProps {
  trigger: ReactElement;
  title: string;
  children: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export function Popover({ trigger, title, children, open, onOpenChange, className = "" }: OverlayProps & { className?: string }) {
  const triggerRef = useRef<HTMLElement>(null);
  const [container, setContainer] = useState<HTMLElement | undefined>();
  return (
    <PopoverPrimitive.Root open={open} onOpenChange={(next) => {
      if (next) setContainer(triggerRef.current?.closest<HTMLElement>("dialog, .av-root") ?? undefined);
      onOpenChange?.(next);
    }}>
      <PopoverPrimitive.Trigger ref={(element: HTMLButtonElement | null) => { triggerRef.current = element; }} render={trigger} />
      <PopoverPrimitive.Portal container={container}>
        <PopoverPrimitive.Positioner className="av-popover__positioner" sideOffset={8} collisionPadding={8}>
          <PopoverPrimitive.Popup className={`av-popover ${className}`.trim()} data-lenis-prevent="">
            <div className="av-popover__header">
              <PopoverPrimitive.Title>{title}</PopoverPrimitive.Title>
              <PopoverPrimitive.Close className="av-button av-button--ghost av-button--sm" aria-label="Close popover"><X size={16} aria-hidden="true" /></PopoverPrimitive.Close>
            </div>
            <div>{children}</div>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}

export function Drawer({ trigger, title, children, open, onOpenChange }: OverlayProps) {
  const triggerRef = useRef<HTMLElement>(null);
  const [container, setContainer] = useState<HTMLElement | undefined>();
  return (
    <DrawerPrimitive.Root open={open} onOpenChange={(next) => {
      if (next) setContainer(triggerRef.current?.closest<HTMLElement>("dialog, .av-root") ?? undefined);
      onOpenChange?.(next);
    }} swipeDirection="right">
      <DrawerPrimitive.Trigger ref={(element: HTMLButtonElement | null) => { triggerRef.current = element; }} render={trigger} />
      <DrawerPrimitive.Portal container={container}>
        <DrawerPrimitive.Backdrop className="av-drawer__backdrop" />
        <DrawerPrimitive.Viewport className="av-drawer__viewport">
          <DrawerPrimitive.Popup className="av-drawer" data-lenis-prevent="">
            <DrawerPrimitive.Content>
              <div className="av-drawer__header">
                <DrawerPrimitive.Title>{title}</DrawerPrimitive.Title>
                <DrawerPrimitive.Close className="av-button av-button--ghost av-button--sm" aria-label="Close drawer"><X size={16} aria-hidden="true" /></DrawerPrimitive.Close>
              </div>
              <div className="av-drawer__body">{children}</div>
            </DrawerPrimitive.Content>
          </DrawerPrimitive.Popup>
        </DrawerPrimitive.Viewport>
      </DrawerPrimitive.Portal>
    </DrawerPrimitive.Root>
  );
}
