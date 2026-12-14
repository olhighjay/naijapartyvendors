/**
 * Global category view modal store (Zustand).
 * Opens with a CategoryRow; CategoryViewDialog displays read-only details.
 */
"use client";

import { create } from "zustand";
import type { CategoryViewDialogCategory } from "@/types/category-view-dialog";

type CategoryViewDialogState = {
  open: boolean;
  category: CategoryViewDialogCategory | null;
  openCategoryView: (category: CategoryViewDialogCategory) => void;
  closeCategoryView: () => void;
};

export const useCategoryViewDialogStore = create<CategoryViewDialogState>((set) => ({
  open: false,
  category: null,

  openCategoryView: (category) => set({ open: true, category }),

  closeCategoryView: () => set({ open: false, category: null }),
}));
