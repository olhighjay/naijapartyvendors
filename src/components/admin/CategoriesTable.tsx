/**
 * Admin categories data table:
 * S/N, Category, Description, Brand Number, Status, Action menu.
 * Edit opens a modal form (no separate view page from this table).
 */
"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  reactivateCategoryAction,
  retireCategoryAction,
} from "@/app/actions/categories-admin";
import { CategoriesRowActionsMenu } from "@/components/admin/CategoriesRowActionsMenu";
import { VendorsPagination } from "@/components/admin/VendorsPagination";
import { EmptyState } from "@/components/ui/EmptyState";
import { useCategoryEditDialogStore } from "@/stores/category-edit-dialog-store";
import { useCategoryViewDialogStore } from "@/stores/category-view-dialog-store";
import { useConfirmDialogStore } from "@/stores/confirm-dialog-store";
import { useToastStore } from "@/stores/toast-store";
import type { CategoryRow } from "@/types/category-row";

export function CategoriesTable({
  categories,
  page,
  pageSize,
  total,
}: {
  categories: CategoryRow[];
  page: number;
  pageSize: number;
  total: number;
}) {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const askConfirmation = useConfirmDialogStore((state) => state.askConfirmation);
  const openCategoryEdit = useCategoryEditDialogStore(
    (state) => state.openCategoryEdit,
  );
  const openCategoryView = useCategoryViewDialogStore(
    (state) => state.openCategoryView,
  );

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMenuId) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target)) return;
      if (
        target instanceof Element &&
        target.closest('[data-portal-menu="true"]')
      ) {
        return;
      }
      setOpenMenuId(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [openMenuId]);

  const rows = useMemo(
    () =>
      categories.map((category, index) => ({
        category,
        serialNumber: (page - 1) * pageSize + index + 1,
      })),
    [categories, page, pageSize],
  );

  async function onDeactivate(category: CategoryRow) {
    const confirmed = await askConfirmation({
      title: "Deactivate category",
      message: `Deactivate “${category.name}”? It will leave existing vendors attached but disappear from public browse and registration.`,
      confirmLabel: "Deactivate",
      cancelLabel: "Cancel",
      tone: "danger",
    });
    if (!confirmed) return;

    const result = await retireCategoryAction(category.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not deactivate category.", "error");
      return;
    }
    const attached = result.data?.attachedVendors ?? 0;
    showToast(
      attached > 0
        ? `“${category.name}” was deactivated (${attached} vendor${attached === 1 ? "" : "s"} still attached).`
        : `“${category.name}” was deactivated.`,
      "success",
    );
    router.refresh();
  }

  async function onActivate(category: CategoryRow) {
    const confirmed = await askConfirmation({
      title: "Activate category",
      message: `Activate “${category.name}” for public listing and registration?`,
      confirmLabel: "Activate",
      cancelLabel: "Cancel",
    });
    if (!confirmed) return;

    const result = await reactivateCategoryAction(category.id);
    if (!result.ok) {
      showToast(result.error ?? "Could not activate category.", "error");
      return;
    }
    showToast(`“${category.name}” was activated.`, "success");
    router.refresh();
  }

  return (
    <div>
      <div className="overflow-x-auto rounded-xl ring-1 ring-border">
        <table className="w-full min-w-[640px] border-collapse text-left text-[14px]">
          <thead className="bg-[#F9FAFB] text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8b8499]">
            <tr>
              <th className="px-3 py-2.5">S/N</th>
              <th className="px-2 py-2.5">Category</th>
              <th className="px-2 py-2.5">Description</th>
              <th className="px-2 py-2.5">Brand Number</th>
              <th className="px-2 py-2.5">Status</th>
              <th className="w-12 px-2 py-2.5">Action</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6">
                  <EmptyState
                    variant="categories"
                    title="No categories match these filters"
                    description="Adjust search, or add a category with + Add New so vendors have a home."
                    className="border-0 bg-transparent py-8"
                  />
                </td>
              </tr>
            ) : (
              rows.map(({ category, serialNumber }) => {
                const menuOpen = openMenuId === category.id;
                return (
                  <tr
                    key={category.id}
                    className="border-t border-border/70 bg-white transition hover:bg-[#fcfbf7]"
                  >
                    <td className="px-3 py-2.5 tabular-nums text-foreground/65">
                      {serialNumber}
                    </td>
                    <td className="px-2 py-2.5 font-medium text-foreground">
                      {category.name}
                    </td>
                    <td className="max-w-[220px] px-2 py-2.5 text-muted">
                      <span className="line-clamp-2">
                        {category.description.trim() || "—"}
                      </span>
                    </td>
                    <td className="px-2 py-2.5 tabular-nums text-foreground/80">
                      {category.brandNumber.toLocaleString("en-NG")}
                    </td>
                    <td className="px-2 py-2.5">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-medium ${
                          category.isActive
                            ? "bg-[#D0F1E180] text-[#12B76A]"
                            : "bg-[#F9D1D380] text-[#E31B23]"
                        }`}
                      >
                        {category.isActive ? "Active" : "Deactivated"}
                      </span>
                    </td>
                    <td className="relative px-2 py-2.5">
                      <CategoriesRowActionsMenu
                        category={category}
                        open={menuOpen}
                        menuRef={menuOpen ? menuRef : undefined}
                        onToggle={() =>
                          setOpenMenuId((id) =>
                            id === category.id ? null : category.id,
                          )
                        }
                        onClose={() => setOpenMenuId(null)}
                        onView={() => openCategoryView(category)}
                        onEdit={() => openCategoryEdit(category)}
                        onDeactivate={() => void onDeactivate(category)}
                        onActivate={() => void onActivate(category)}
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <VendorsPagination page={page} pageSize={pageSize} total={total} />
    </div>
  );
}
