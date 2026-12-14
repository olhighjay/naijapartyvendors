/**
 * Long-form business description (HTML from the rich-text editor, sanitized).
 */
import { sanitizeHtml } from "@/utils/html";

export function VendorShopDescription({ description }: { description: string }) {
  return (
    <div
      className="rich-text-content max-w-prose text-[15px] leading-7 text-[#4b5563] sm:text-base sm:leading-8"
      dangerouslySetInnerHTML={{ __html: sanitizeHtml(description) }}
    />
  );
}
