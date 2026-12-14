/**
 * One labelled value in the shop contact/details grid.
 */
export function VendorShopDetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium tracking-wide text-muted sm:text-sm">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-foreground sm:text-base">{value}</p>
    </div>
  );
}
