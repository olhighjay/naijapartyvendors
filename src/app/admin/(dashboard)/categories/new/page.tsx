/**
 * Create a new vendor category (header “+ Add New” target).
 * New categories are always active; deactivate only from the table.
 */
import Link from "next/link";
import { adminCreateCategoryFormAction } from "@/app/actions/form-wrappers";
import { CategoryDescriptionField } from "@/components/admin/CategoryDescriptionField";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { requirePermission } from "@/lib/auth";

export default async function AdminNewCategoryPage() {
  await requirePermission("categories.manage");
  return (
    <main className="mx-auto max-w-2xl">
      <h2 className="font-display text-3xl font-semibold tracking-tight">
        Add category
      </h2>
      <p className="mt-1 text-muted">
        New categories are active immediately for public browse and registration.
      </p>

      <form
        action={adminCreateCategoryFormAction}
        className="mt-8 space-y-4 rounded-2xl bg-white p-5 ring-1 ring-border"
      >
        <div>
          <Label htmlFor="name">Name</Label>
          <Input id="name" name="name" required placeholder="e.g. Catering" />
        </div>
        <div>
          <Label htmlFor="slug">Slug (optional)</Label>
          <Input id="slug" name="slug" placeholder="auto-generated if blank" />
        </div>

        <CategoryDescriptionField id="description" name="description" />

        <div className="flex flex-wrap gap-3 pt-2">
          <Button type="submit">Create category</Button>
          <Link
            href="/admin/categories"
            className="inline-flex h-10 items-center rounded-lg border border-border px-4 text-sm font-medium hover:bg-[#faf8f2]"
          >
            Cancel
          </Link>
        </div>
      </form>
    </main>
  );
}
