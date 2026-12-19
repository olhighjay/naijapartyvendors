/**
 * Full-width “Contact Vendor” CTA → WhatsApp in a new tab (tracks click server-side).
 */
"use client";

import { useTransition } from "react";
import { trackWhatsappClick } from "@/app/actions/whatsapp";
import { trackEvent } from "@/utils/analytics";

export function ContactVendorButton({
  vendorId,
  className = "",
}: {
  vendorId: string;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      className={`inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50 ${className}`.trim()}
      onClick={() => {
        if (pending) return;
        // Open immediately so the later async redirect is not blocked as a popup.
        const popup = window.open("about:blank", "_blank");

        startTransition(async () => {
          const result = await trackWhatsappClick(vendorId);
          if (!result.ok || !result.data?.url) {
            popup?.close();
            return;
          }

          trackEvent("whatsapp_enquiry_click", { vendor_id: vendorId });
          const url = result.data.url;
          if (popup) {
            popup.location.replace(url);
            return;
          }
          window.open(url, "_blank");
        });
      }}
    >
      {pending ? "Opening WhatsApp…" : "Contact Vendor"}
    </button>
  );
}
