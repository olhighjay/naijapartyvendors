/**
 * One vendor card in the admin grid view.
 */
"use client";

import Link from "next/link";
import { VendorLogoAvatar } from "@/components/admin/VendorLogoAvatar";
import type { VendorRow } from "@/types/vendor-row";
import { truncate } from "@/utils/format";
import { vendorProcessPresentation } from "@/utils/vendor-status";

export function VendorsGridCard({ vendor }: { vendor: VendorRow }) {
  const status = vendorProcessPresentation(vendor);

  return (
    <Link
      href={`/admin/vendors/${vendor.id}`}
      className="group flex h-full flex-col overflow-hidden rounded-xl bg-white ring-1 ring-border transition hover:-translate-y-0.5 hover:shadow-md"
    >
      <div className="flex items-start gap-3 p-3.5">
        <VendorLogoAvatar
          logoPath={vendor.logoPath}
          businessName={vendor.businessName}
          size="md"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold text-foreground group-hover:text-primary">
            {vendor.businessName}
          </p>
          <p className="mt-0.5 truncate text-[14px] text-muted">{vendor.category.name}</p>
        </div>
      </div>
      <div className="flex-1 border-t border-border/60 px-3.5 py-3">
        <p className="line-clamp-2 text-[14px] leading-relaxed text-muted">
          {truncate(vendor.description, 90)}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-[14px] text-foreground/70">{vendor.state}</span>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-[14px] font-medium ${status.className}`}
          >
            {status.label}
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-border/60 bg-[#F9FAFB] px-3.5 py-2 text-[14px] text-muted">
        <span>{vendor.whatsappClickCount.toLocaleString("en-NG")} clicks</span>
        <span className="font-medium text-primary opacity-0 transition group-hover:opacity-100">
          View →
        </span>
      </div>
    </Link>
  );
}
