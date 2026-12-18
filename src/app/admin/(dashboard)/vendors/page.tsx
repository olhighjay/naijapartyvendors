import { Suspense } from "react";
import { VendorsGrid } from "@/components/admin/VendorsGrid";
import { VendorsTable } from "@/components/admin/VendorsTable";
import { VendorsToolbar } from "@/components/admin/VendorsToolbar";
import { truncate } from "@/utils/format";
import { requirePermission } from "@/lib/auth";
import { parsePageSize } from "@/utils/pagination";
import { hasPermission } from "@/utils/admin-permissions";
import { vendorProcessPresentation } from "@/utils/vendor-status";
import { parseVendorsViewMode } from "@/utils/vendors-view";
import { listAllCategories } from "@/services/categories";
import { listAdminVendors } from "@/services/vendors";

type PageProps = {
  searchParams: Promise<{
    status?: string;
    categoryId?: string;
    state?: string;
    search?: string;
    page?: string;
    pageSize?: string;
    view?: string;
  }>;
};

function contactName(email: string | null, businessName: string) {
  if (email?.trim()) {
    const local = email.split("@")[0] ?? "";
    if (local) {
      return local
        .replace(/[._-]+/g, " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
    }
  }
  return businessName.split(/\s+/)[0] || "—";
}

async function VendorsContent({
  searchParams,
}: {
  searchParams: PageProps["searchParams"];
}) {
  const admin = await requirePermission("vendors.read");
  const canWrite = hasPermission(admin.role, "vendors.write");
  const canExport = hasPermission(admin.role, "data.export");
  const params = await searchParams;
  const page = Math.max(1, Number(params.page) || 1);
  const pageSize = parsePageSize(params.pageSize);
  const view = parseVendorsViewMode(params.view);

  const [categories, vendorsResult] = await Promise.all([
    listAllCategories(),
    listAdminVendors({
      status: params.status || undefined,
      categoryId: params.categoryId || undefined,
      state: params.state || undefined,
      search: params.search || undefined,
      page,
      pageSize,
    }),
  ]);

  const exportRows = vendorsResult.items.map((vendor, index) => ({
    sn: (vendorsResult.page - 1) * vendorsResult.pageSize + index + 1,
    contactName: contactName(vendor.email, vendor.businessName),
    businessName: vendor.businessName,
    description: truncate(vendor.description, 80),
    state: vendor.state,
    clicks: vendor.whatsappClickCount,
    category: vendor.category.name,
    status: vendorProcessPresentation(vendor).label,
  }));

  const vendorRows = vendorsResult.items.map((vendor) => ({
    id: vendor.id,
    businessName: vendor.businessName,
    description: vendor.description,
    email: vendor.email,
    state: vendor.state,
    status: vendor.status,
    logoPath: vendor.logoPath,
    emailVerifiedAt: vendor.emailVerifiedAt?.toISOString() ?? null,
    whatsappVerifiedAt: vendor.whatsappVerifiedAt?.toISOString() ?? null,
    whatsappClickCount: vendor.whatsappClickCount,
    category: { name: vendor.category.name },
  }));

  return (
    <main>
      <div>
        <h2 className="font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          Vendors
        </h2>
        <p className="mt-1 text-muted">
          {canWrite
            ? "Review, approve, and manage vendor listings."
            : "Browse vendor listings (read-only)."}
        </p>
      </div>

      <h3 className="mt-8 text-lg font-semibold text-foreground">All Vendors</h3>

      <VendorsToolbar
        categories={categories.map((category) => ({
          id: category.id,
          name: category.name,
        }))}
        params={params}
        view={view}
        vendorsForExport={exportRows}
        canExport={canExport}
      />

      <div className="mt-4">
        {view === "grid" ? (
          <VendorsGrid
            vendors={vendorRows}
            page={vendorsResult.page}
            pageSize={vendorsResult.pageSize}
            total={vendorsResult.total}
          />
        ) : (
          <VendorsTable
            vendors={vendorRows}
            page={vendorsResult.page}
            pageSize={vendorsResult.pageSize}
            total={vendorsResult.total}
            canWrite={canWrite}
          />
        )}
      </div>
    </main>
  );
}

export default function AdminVendorsPage({ searchParams }: PageProps) {
  return (
    <Suspense fallback={<p className="p-6 text-muted">Loading vendors…</p>}>
      <VendorsContent searchParams={searchParams} />
    </Suspense>
  );
}
