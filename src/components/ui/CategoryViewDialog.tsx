/**
 * Read-only category details modal.
 * Opened from the categories table “View” action.
 */
"use client";

import { Button } from "@/components/ui/Button";
import { useCategoryEditDialogStore } from "@/stores/category-edit-dialog-store";
import { useCategoryViewDialogStore } from "@/stores/category-view-dialog-store";

export function CategoryViewDialog() {
  const open = useCategoryViewDialogStore((state) => state.open);
  const category = useCategoryViewDialogStore((state) => state.category);
  const closeCategoryView = useCategoryViewDialogStore(
    (state) => state.closeCategoryView,
  );
  const openCategoryEdit = useCategoryEditDialogStore(
    (state) => state.openCategoryEdit,
  );

  if (!open || !category) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Dismiss dialog"
        onClick={() => closeCategoryView()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-view-title"
        className="relative w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl ring-1 ring-border"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="category-view-title"
              className="truncate text-lg font-semibold text-foreground"
            >
              {category.name}
            </h2>
            <p className="mt-1 text-sm text-muted">/{category.slug}</p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
              category.isActive
                ? "bg-[#D0F1E180] text-[#12B76A]"
                : "bg-[#F9D1D380] text-[#E31B23]"
            }`}
          >
            {category.isActive ? "Active" : "Deactivated"}
          </span>
        </div>

        <dl className="mt-5 space-y-4">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Description
            </dt>
            <dd className="mt-1 text-sm text-foreground whitespace-pre-wrap">
              {category.description.trim() || "No description yet."}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wide text-muted">
              Brand number
            </dt>
            <dd className="mt-1 text-sm font-semibold tabular-nums text-foreground">
              {category.brandNumber.toLocaleString("en-NG")}
            </dd>
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => closeCategoryView()}>
            Close
          </Button>
          <Button
            type="button"
            onClick={() => {
              closeCategoryView();
              openCategoryEdit(category);
            }}
          >
            Edit
          </Button>
        </div>
      </div>
    </div>
  );
}
