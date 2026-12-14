/**
 * Global category edit modal store (Zustand).
 * Opens with a CategoryRow; CategoryEditDialog reads it and posts updates.
 */
"use client";

import { create } from "zustand";
import type { CategoryEditDialogCategory } from "@/types/category-edit-dialog";

type CategoryEditDialogState = {
  open: boolean;
  category: CategoryEditDialogCategory | null;
  openCategoryEdit: (category: CategoryEditDialogCategory) => void;
  closeCategoryEdit: () => void;
};

export const useCategoryEditDialogStore = create<CategoryEditDialogState>((set) => ({
  open: false,
  category: null,

  openCategoryEdit: (category) => set({ open: true, category }),

  closeCategoryEdit: () => set({ open: false, category: null }),
}));
