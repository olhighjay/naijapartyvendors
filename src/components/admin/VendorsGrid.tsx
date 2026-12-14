/**
 * Admin vendors directory — card/grid layout.
 */
import { VendorsGridCard } from "@/components/admin/VendorsGridCard";
import { VendorsPagination } from "@/components/admin/VendorsPagination";
import { EmptyState } from "@/components/ui/EmptyState";
import type { VendorRow } from "@/types/vendor-row";

export function VendorsGrid({
  vendors,
  page,
  pageSize,
  total,
}: {
  vendors: VendorRow[];
  page: number;
  pageSize: number;
  total: number;
}) {
  if (vendors.length === 0) {
    return (
      <div>
        <EmptyState
          variant="search"
          title="No vendors match these filters"
          description="Try clearing filters or search — new listings will appear here as they’re submitted."
        />
        <VendorsPagination page={page} pageSize={pageSize} total={total} />
      </div>
    );
  }

  return (
    <div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {vendors.map((vendor) => (
          <VendorsGridCard key={vendor.id} vendor={vendor} />
        ))}
      </div>
      <VendorsPagination page={page} pageSize={pageSize} total={total} />
    </div>
  );
}
