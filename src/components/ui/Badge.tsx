import {
  vendorProcessPresentation,
  type VendorStatusFields,
} from "@/utils/vendor-status";

/** Status words match SDD 6 and 15: Pending, Approved, Rejected, Suspended. */
const styles: Record<string, string> = {
  PENDING: "bg-[#FDE9CE80] text-[#F79009]",
  APPROVED: "bg-[#D0F1E180] text-[#12B76A]",
  REJECTED: "bg-[#F9D1D380] text-[#E31B23]",
  SUSPENDED: "bg-[#F9D1D380] text-[#E31B23]",
  PUBLISHED: "bg-[#D0F1E180] text-[#12B76A]",
  FLAGGED: "bg-amber-100 text-amber-900",
  DELETED: "bg-zinc-200 text-zinc-700",
  HIDDEN: "bg-zinc-200 text-zinc-700",
  ACTIVE: "bg-[#D0F1E180] text-[#12B76A]",
  DISABLED: "bg-zinc-200 text-zinc-700",
  BANNED: "bg-[#F9D1D380] text-[#E31B23]",
  OPEN: "bg-[#D8EFFF] text-[#1C5B4E]",
  AWAITING_CUSTOMER: "bg-[#FDE9CE80] text-[#F79009]",
  AWAITING_SUPPORT: "bg-[#D0F1E180] text-[#12B76A]",
  CLOSED: "bg-zinc-200 text-zinc-700",
};

function toLabel(status: string) {
  return (
    status.charAt(0).toUpperCase() +
    status.slice(1).toLowerCase().replaceAll("_", " ")
  );
}

type BadgeProps = {
  /** Vendor, rating, or admin status, e.g. "PENDING". */
  status: string;
  label?: string;
  className?: string;
  /** When set, badge shows the verification process stage. */
  vendor?: VendorStatusFields;
};

export function Badge({ status, label, className = "", vendor }: BadgeProps) {
  if (vendor) {
    const process = vendorProcessPresentation(vendor);
    return (
      <span
        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${process.className} ${className}`.trim()}
      >
        {label ?? process.label}
      </span>
    );
  }

  const key = status.toUpperCase();

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[key] ?? "bg-zinc-100 text-zinc-800"} ${className}`.trim()}
    >
      {label ?? toLabel(status)}
    </span>
  );
}
