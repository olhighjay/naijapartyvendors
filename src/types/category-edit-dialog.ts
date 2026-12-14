/**
 * Payload for the admin category edit modal.
 * Reuses CategoryRow so the table can open the dialog with the selected row.
 */
import type { CategoryRow } from "@/types/category-row";

export type CategoryEditDialogCategory = CategoryRow;
