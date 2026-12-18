export function AdminNavBadge({
  count,
  collapsed,
}: {
  count: number;
  collapsed?: boolean;
}) {
  if (count <= 0) return null;
  const label = count > 9 ? "9+" : String(count);
  if (collapsed) {
    return (
      <span
        className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-[#E31B23] ring-2 ring-[#fff9ef]"
        aria-label={`${count} pending`}
      />
    );
  }
  return (
    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E31B23] px-1.5 text-[10px] font-semibold text-white">
      {label}
    </span>
  );
}
