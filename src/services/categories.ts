import { prisma } from "@/services/db";
import { DomainError } from "@/utils/errors";
import { ensureUniqueSlug, slugify } from "@/utils/slug";

const withCounts = {
  _count: {
    select: {
      vendors: true,
    },
  },
} as const;

async function decorate<
  T extends { id: string; _count: { vendors: number } },
>(rows: T[]) {
  if (rows.length === 0) return [];
  const approved = await prisma.vendor.groupBy({
    by: ["categoryId"],
    where: { status: "APPROVED", categoryId: { in: rows.map((r) => r.id) } },
    _count: { _all: true },
  });
  const approvedMap = new Map(approved.map((a) => [a.categoryId, a._count._all]));

  return rows.map((row) => ({
    ...row,
    _count: row._count,
    /** every vendor record attached, any status (shown on the admin screen) */
    vendorCount: row._count.vendors,
    /** approved vendors only — what the public grid shows */
    approvedVendorCount: approvedMap.get(row.id) ?? 0,
  }));
}

export type CategoryWithCounts = Awaited<
  ReturnType<typeof listAllCategories>
>[number];

const order = [{ sortOrder: "asc" as const }, { name: "asc" as const }];

/** Public grid / registration form: active categories only. */
export async function listActiveCategories() {
  const rows = await prisma.category.findMany({
    where: { isActive: true },
    orderBy: order,
    include: withCounts,
  });
  return decorate(rows);
}

/** Admin screen: every category, including retired ones. */
export async function listAllCategories() {
  const rows = await prisma.category.findMany({
    orderBy: order,
    include: withCounts,
  });
  return decorate(rows);
}

export type AdminCategoryFilters = {
  search?: string;
  /** `active` | `inactive` — omit for all */
  status?: string;
  page?: number;
  pageSize?: number;
};

/**
 * Paginated admin categories list with optional search + active/inactive filter.
 * Brand Number on the table is the total attached vendor count.
 */
export async function listAdminCategories(filters: AdminCategoryFilters = {}) {
  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, filters.pageSize ?? 10));
  const search = filters.search?.trim();

  const where = {
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: "insensitive" as const } },
            { slug: { contains: search, mode: "insensitive" as const } },
            { description: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
    ...(filters.status === "active"
      ? { isActive: true }
      : filters.status === "inactive"
        ? { isActive: false }
        : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.category.count({ where }),
    prisma.category.findMany({
      where,
      orderBy: order,
      include: withCounts,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const items = await decorate(rows);
  return { items, total, page, pageSize };
}

export async function getCategoryBySlug(
  slug: string,
  options: { activeOnly?: boolean } = {},
) {
  const row = await prisma.category.findUnique({
    where: { slug },
    include: withCounts,
  });
  if (!row || (options.activeOnly && !row.isActive)) return null;
  return (await decorate([row]))[0];
}

export async function getCategoryById(id: string) {
  const row = await prisma.category.findUnique({
    where: { id },
    include: withCounts,
  });
  return row ? (await decorate([row]))[0] : null;
}

export type CategoryInput = {
  name: string;
  slug?: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
};

async function slugTaken(slug: string, exceptId?: string) {
  const hit = await prisma.category.findUnique({
    where: { slug },
    select: { id: true },
  });
  return !!hit && hit.id !== exceptId;
}

export async function createCategory(input: CategoryInput) {
  const name = input.name.trim();
  if (!name) throw new DomainError("Category name is required.", "name");

  let slug: string;
  if (input.slug?.trim()) {
    slug = slugify(input.slug);
    if (!slug) throw new DomainError("Enter a valid slug.", "slug");
    if (await slugTaken(slug)) {
      throw new DomainError("That slug is already used by another category.", "slug");
    }
  } else {
    slug = await ensureUniqueSlug(name, (s) => slugTaken(s));
  }

  let sortOrder = input.sortOrder;
  if (sortOrder === undefined) {
    const max = await prisma.category.aggregate({ _max: { sortOrder: true } });
    sortOrder = (max._max.sortOrder ?? 0) + 1;
  }

  return prisma.category.create({
    data: {
      name,
      slug,
      description: input.description?.trim() ?? "",
      sortOrder,
      // Always start active; admins deactivate from the categories table
      isActive: true,
    },
  });
}

export async function updateCategory(
  id: string,
  input: Partial<CategoryInput>,
) {
  const existing = await prisma.category.findUnique({ where: { id } });
  if (!existing) throw new DomainError("Category not found.");

  const data: {
    name?: string;
    slug?: string;
    description?: string;
    sortOrder?: number;
    isActive?: boolean;
  } = {};

  if (input.name !== undefined) {
    const name = input.name.trim();
    if (!name) throw new DomainError("Category name is required.", "name");
    data.name = name;
  }
  if (input.slug !== undefined && input.slug.trim()) {
    const slug = slugify(input.slug);
    if (!slug) throw new DomainError("Enter a valid slug.", "slug");
    if (slug !== existing.slug) {
      if (await slugTaken(slug, id)) {
        throw new DomainError(
          "That slug is already used by another category.",
          "slug",
        );
      }
      data.slug = slug;
    }
  }
  if (input.description !== undefined) data.description = input.description.trim();
  if (input.sortOrder !== undefined) data.sortOrder = input.sortOrder;
  if (input.isActive !== undefined) data.isActive = input.isActive;

  return prisma.category.update({ where: { id }, data });
}

/** Persist a new order: ids[0] gets sortOrder 1, and so on. */
export async function reorderCategories(orderedIds: string[]) {
  if (new Set(orderedIds).size !== orderedIds.length) {
    throw new DomainError("Duplicate categories in the new order.");
  }
  const count = await prisma.category.count({ where: { id: { in: orderedIds } } });
  if (count !== orderedIds.length) throw new DomainError("Unknown category in order.");

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.category.update({ where: { id }, data: { sortOrder: index + 1 } }),
    ),
  );
}

/**
 * Retire a category (SDD 7.8): it stays on existing vendors but disappears
 * from the public grid and registration form. Returns how many vendors are
 * still attached so the UI can warn.
 */
export async function retireCategory(id: string) {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw new DomainError("Category not found.");
  const updated = await prisma.category.update({
    where: { id },
    data: { isActive: false },
  });
  const attachedVendors = await prisma.vendor.count({ where: { categoryId: id } });
  return { category: updated, attachedVendors };
}

export async function reactivateCategory(id: string) {
  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) throw new DomainError("Category not found.");
  return prisma.category.update({ where: { id }, data: { isActive: true } });
}
