/**
 * Per-row overflow menu on the categories table (portaled).
 * View / Edit open modals; Deactivate / Activate toggles public visibility.
 */
"use client";

import { useRef, type Ref } from "react";
import { PortalMenu } from "@/components/ui/PortalMenu";
import type { CategoryRow } from "@/types/category-row";

type CategoriesRowActionsMenuProps = {
  category: CategoryRow;
  open: boolean;
  menuRef?: Ref<HTMLDivElement>;
  onToggle: () => void;
  onClose: () => void;
  onView: () => void;
  onEdit: () => void;
  onDeactivate: () => void;
  onActivate: () => void;
};

const menuItemClass =
  "flex w-full items-center gap-2 px-3 py-1.5 text-left text-foreground hover:bg-[#faf8f2]";

export function CategoriesRowActionsMenu({
  category,
  open,
  menuRef,
  onToggle,
  onClose,
  onView,
  onEdit,
  onDeactivate,
  onActivate,
}: CategoriesRowActionsMenuProps) {
  const anchorRef = useRef<HTMLButtonElement | null>(null);

  function setRootRef(node: HTMLDivElement | null) {
    if (typeof menuRef === "function") menuRef(node);
    else if (menuRef) (menuRef as { current: HTMLDivElement | null }).current = node;
  }

  return (
    <div ref={setRootRef} className="relative">
      <button
        ref={anchorRef}
        type="button"
        className="flex h-7 w-7 items-center justify-center rounded-md text-[#7a748c] transition hover:bg-[#f5f2ea]"
        aria-label={`Actions for ${category.name}`}
        aria-expanded={open}
        onClick={onToggle}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
          <circle cx="5" cy="12" r="1.5" />
          <circle cx="12" cy="12" r="1.5" />
          <circle cx="19" cy="12" r="1.5" />
        </svg>
      </button>

      <PortalMenu open={open} anchorRef={anchorRef} onClose={onClose} width={176}>
        <button
          type="button"
          role="menuitem"
          className={menuItemClass}
          onClick={() => {
            onClose();
            onView();
          }}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
            <circle cx="12" cy="12" r="2.5" />
          </svg>
          View
        </button>

        <button
          type="button"
          role="menuitem"
          className={menuItemClass}
          onClick={() => {
            onClose();
            onEdit();
          }}
        >
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3Z" strokeLinejoin="round" />
            <path d="m13.5 6.5 3 3" strokeLinecap="round" />
          </svg>
          Edit
        </button>

        {category.isActive ? (
          <button
            type="button"
            role="menuitem"
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-[#E85A4F] hover:bg-red-50"
            onClick={() => {
              onClose();
              onDeactivate();
            }}
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="8" />
              <path d="M8 12h8" strokeLinecap="round" />
            </svg>
            Deactivate
          </button>
        ) : (
          <button
            type="button"
            role="menuitem"
            className={menuItemClass}
            onClick={() => {
              onClose();
              onActivate();
            }}
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="8" />
              <path d="M8 12h8M12 8v8" strokeLinecap="round" />
            </svg>
            Activate
          </button>
        )}
      </PortalMenu>
    </div>
  );
}
