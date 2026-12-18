/**
 * Admin categories directory — table UI matching the design
 * (search, filter, export, Brand Number, row actions).
 */
import { Suspense } from "react";
import { CategoriesTable } from "@/components/admin/CategoriesTable";
import { CategoriesToolbar } from "@/components/admin/CategoriesToolbar";
import { requirePermission } from "@/lib/auth";
import { listAdminCategories } from "@/services/categories";
import { hasPermission } from "@/utils/admin-permissions";

type PageProps = {
  searchParams: Promise<{
    search?: string;
    status?: string;
    page?: string;
  }>;
};

async function CategoriesContent({
  searchParams,
}: {
  searchParams: PageProps["searchParams"];
}) {
  const admin = await requirePermission("categories.manage");
  const canExport = hasPermission(admin.role, "data.export");
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = 10;

  const categoriesResult = await listAdminCategories({
    search: params.search || undefined,
    status: params.status || undefined,
    page,
    pageSize,
  });

  const categoryRows = categoriesResult.items.map((category) => ({
    id: category.id,
    name: category.name,
    slug: category.slug,
    description: category.description,
    isActive: category.isActive,
    brandNumber: category.vendorCount,
  }));

  const exportRows = categoryRows.map((category, index) => ({
    sn: (categoriesResult.page - 1) * categoriesResult.pageSize + index + 1,
    name: category.name,
    description: category.description,
    brandNumber: category.brandNumber,
    status: category.isActive ? "Active" : "Deactivated",
    slug: category.slug,
  }));

  return (
    <main>
      <div>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Categories
        </h2>
        <p className="mt-1 text-muted">
          Manage listing categories for the public directory.
        </p>
      </div>

      <h3 className="mt-8 text-lg font-semibold text-foreground">All Categories</h3>

      <CategoriesToolbar
        params={params}
        categoriesForExport={exportRows}
        canExport={canExport}
      />

      <div className="mt-4">
        <CategoriesTable
          categories={categoryRows}
          page={categoriesResult.page}
          pageSize={categoriesResult.pageSize}
          total={categoriesResult.total}
        />
      </div>
    </main>
  );
}

export default function AdminCategoriesPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<p className="p-6 text-muted">Loading categories…</p>}>
      <CategoriesContent searchParams={searchParams} />
    </Suspense>
  );
}
