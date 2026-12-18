"use server";

import { revalidatePath } from "next/cache";
import { requirePermissionAction } from "@/lib/auth";
import { adminAuditActor, logAudit } from "@/services/audit";
import {
  failure,
  success,
  toFailure,
  toRawObject,
  validationFailure,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";
import { categorySchema } from "@/utils/validation";
import {
  createCategory,
  reactivateCategory,
  reorderCategories,
  retireCategory,
  updateCategory,
} from "@/services/categories";

function refresh(categoryId?: string) {
  revalidatePath("/");
  revalidatePath("/vendors");
  revalidatePath("/register");
  revalidatePath("/categories/[slug]", "page");
  revalidatePath("/admin/categories");
  revalidatePath("/admin");
  if (categoryId) {
    revalidatePath(`/admin/categories/${categoryId}`);
    revalidatePath(`/admin/categories/${categoryId}/edit`);
  }
}

type Input = FormData | Record<string, unknown>;

export async function createCategoryAction(
  input: Input,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const admin = await requirePermissionAction("categories.manage");
  try {
    const parsed = categorySchema.safeParse(toRawObject(input));
    if (!parsed.success) return validationFailure(parsed.error);
    const category = await createCategory(parsed.data);
    refresh(category.id);
    await logAudit({
      action: AuditActions.CATEGORY_CREATE,
      ...adminAuditActor(admin),
      entityType: "Category",
      entityId: category.id,
      whatChanged: `Created category ${category.name}`,
      metadata: { slug: category.slug },
    });
    return success({ id: category.id, slug: category.slug });
  } catch (err) {
    return toFailure(err);
  }
}

export async function updateCategoryAction(
  id: string,
  input: Input,
): Promise<ActionResult<{ id: string; slug: string }>> {
  const admin = await requirePermissionAction("categories.manage");
  try {
    const parsed = categorySchema.partial().safeParse(toRawObject(input));
    if (!parsed.success) return validationFailure(parsed.error);
    const category = await updateCategory(id, parsed.data);
    refresh(category.id);
    await logAudit({
      action: AuditActions.CATEGORY_UPDATE,
      ...adminAuditActor(admin),
      entityType: "Category",
      entityId: category.id,
      whatChanged: `Updated category ${category.name}`,
      metadata: { slug: category.slug },
    });
    return success({ id: category.id, slug: category.slug });
  } catch (err) {
    return toFailure(err);
  }
}

/** `orderedIds[0]` is shown first in the public grid. */
export async function reorderCategoriesAction(orderedIds: string[]): Promise<ActionResult> {
  const admin = await requirePermissionAction("categories.manage");
  try {
    if (!Array.isArray(orderedIds) || orderedIds.some((i) => typeof i !== "string")) {
      return failure("Invalid category order.");
    }
    await reorderCategories(orderedIds);
    refresh();
    await logAudit({
      action: AuditActions.CATEGORY_REORDER,
      ...adminAuditActor(admin),
      entityType: "Category",
      whatChanged: `Reordered ${orderedIds.length} categories`,
      metadata: { count: orderedIds.length },
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}

/** Retire a category; returns how many vendors remain attached (SDD 7.8). */
export async function retireCategoryAction(
  id: string,
): Promise<ActionResult<{ attachedVendors: number }>> {
  const admin = await requirePermissionAction("categories.manage");
  try {
    const { attachedVendors } = await retireCategory(id);
    refresh(id);
    await logAudit({
      action: AuditActions.CATEGORY_RETIRE,
      ...adminAuditActor(admin),
      entityType: "Category",
      entityId: id,
      whatChanged: "Category status",
      from: "ACTIVE",
      to: "RETIRED",
      metadata: { attachedVendors },
    });
    return success({ attachedVendors });
  } catch (err) {
    return toFailure(err);
  }
}

export async function reactivateCategoryAction(id: string): Promise<ActionResult> {
  const admin = await requirePermissionAction("categories.manage");
  try {
    await reactivateCategory(id);
    refresh(id);
    await logAudit({
      action: AuditActions.CATEGORY_REACTIVATE,
      ...adminAuditActor(admin),
      entityType: "Category",
      entityId: id,
      whatChanged: "Category status",
      from: "RETIRED",
      to: "ACTIVE",
    });
    return success();
  } catch (err) {
    return toFailure(err);
  }
}
