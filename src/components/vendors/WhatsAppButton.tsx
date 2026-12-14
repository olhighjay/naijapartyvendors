"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { trackWhatsappClick } from "@/app/actions/whatsapp";
import { trackEvent } from "@/utils/analytics";

export function WhatsAppButton({
  vendorId,
  businessName,
  className = "",
}: {
  vendorId: string;
  businessName: string;
  className?: string;
}) {
  const [pending, startTransition] = useTransition();

  return (
    <Button
      className={className}
      disabled={pending}
      onClick={() => {
        startTransition(async () => {
          const result = await trackWhatsappClick(vendorId);
          if (result.ok && result.data?.url) {
            trackEvent("whatsapp_enquiry_click", { vendor_id: vendorId });
            window.location.href = result.data.url;
          }
        });
      }}
    >
      {pending ? "Opening…" : `WhatsApp ${businessName}`}
    </Button>
  );
}
