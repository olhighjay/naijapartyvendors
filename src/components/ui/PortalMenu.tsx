/**
 * Fixed-position menu rendered in a portal so it is not clipped by
 * overflow:auto table wrappers.
 */
"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";

type PortalMenuProps = {
  open: boolean;
  anchorRef: RefObject<HTMLElement | null>;
  /** Combined ref for click-outside (panel root). */
  panelRef?: RefObject<HTMLDivElement | null>;
  onClose: () => void;
  children: ReactNode;
  className?: string;
  /** Preferred panel width in px */
  width?: number;
};

type Coords = {
  top: number;
  left: number;
};

export function PortalMenu({
  open,
  anchorRef,
  panelRef,
  onClose,
  children,
  className = "",
  width = 192,
}: PortalMenuProps) {
  const localPanelRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<Coords | null>(null);
  const [mounted, setMounted] = useState(false);

  useLayoutEffect(() => {
    setMounted(true);
  }, []);

  useLayoutEffect(() => {
    if (!open) {
      setCoords(null);
      return;
    }

    function updatePosition() {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const gap = 4;
      const panelHeight = localPanelRef.current?.offsetHeight ?? 160;
      const spaceBelow = window.innerHeight - rect.bottom;
      const placeAbove = spaceBelow < panelHeight + gap && rect.top > spaceBelow;

      let top = placeAbove
        ? rect.top - panelHeight - gap
        : rect.bottom + gap;
      let left = rect.right - width;

      // Keep within the viewport
      left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
      top = Math.max(8, Math.min(top, window.innerHeight - panelHeight - 8));

      setCoords({ top, left });
    }

    updatePosition();
    // Re-measure after paint once panel height is known
    const frame = window.requestAnimationFrame(updatePosition);

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open, anchorRef, width]);

  useLayoutEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  function setPanelNode(node: HTMLDivElement | null) {
    localPanelRef.current = node;
    if (panelRef) {
      (panelRef as { current: HTMLDivElement | null }).current = node;
    }
  }

  if (!open || !mounted || !coords) return null;

  return createPortal(
    <div
      ref={setPanelNode}
      role="menu"
      data-portal-menu="true"
      className={`fixed z-[200] overflow-hidden rounded-lg bg-white py-1 text-xs shadow-lg ring-1 ring-border ${className}`.trim()}
      style={{ top: coords.top, left: coords.left, width }}
    >
      {children}
    </div>,
    document.body,
  );
}
