/**
 * Modal form to edit a category (name, slug, description).
 * Active/deactivated status is only changed from the table actions.
 */
"use client";

import { useEffect, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { updateCategoryAction } from "@/app/actions/categories-admin";
import { CategoryDescriptionField } from "@/components/admin/CategoryDescriptionField";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useCategoryEditDialogStore } from "@/stores/category-edit-dialog-store";
import { useToastStore } from "@/stores/toast-store";

export function CategoryEditDialog() {
  const router = useRouter();
  const showToast = useToastStore((state) => state.showToast);
  const open = useCategoryEditDialogStore((state) => state.open);
  const category = useCategoryEditDialogStore((state) => state.category);
  const closeCategoryEdit = useCategoryEditDialogStore(
    (state) => state.closeCategoryEdit,
  );

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [pending, startTransition] = useTransition();

  // Sync local fields whenever a new category is opened
  useEffect(() => {
    if (!open || !category) return;
    setName(category.name);
    setSlug(category.slug);
    setDescription(category.description);
  }, [open, category]);

  if (!open || !category) return null;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!category) return;

    startTransition(async () => {
      // Do not touch isActive here — activate/deactivate only from the table
      const result = await updateCategoryAction(category.id, {
        name,
        slug,
        description,
      });

      if (!result.ok) {
        showToast(result.error ?? "Could not save category.", "error");
        return;
      }

      showToast(`“${name.trim() || category.name}” was updated.`, "success");
      closeCategoryEdit();
      router.refresh();
    });
  }

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Dismiss dialog"
        disabled={pending}
        onClick={() => closeCategoryEdit()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-edit-title"
        className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ring-1 ring-border"
      >
        <h2
          id="category-edit-title"
          className="text-lg font-semibold text-foreground"
        >
          Edit category
        </h2>
        <p className="mt-1 text-sm text-muted">{category.name}</p>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <div>
            <Label htmlFor="category-edit-name">Name</Label>
            <Input
              id="category-edit-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              disabled={pending}
            />
          </div>
          <div>
            <Label htmlFor="category-edit-slug">Slug</Label>
            <Input
              id="category-edit-slug"
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              disabled={pending}
            />
          </div>

          <CategoryDescriptionField
            id="category-edit-description"
            value={description}
            onChange={setDescription}
            disabled={pending}
          />

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => closeCategoryEdit()}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? "Saving…" : "Save changes"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
