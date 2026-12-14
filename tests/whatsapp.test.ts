import { describe, expect, it } from "vitest";
import { buildWhatsAppUrl, renderWhatsAppMessage } from "@/utils/whatsapp";

describe("whatsapp helpers", () => {
  it("fills the business name placeholder", () => {
    expect(
      renderWhatsAppMessage("Hello {business name}", "Glow Decor"),
    ).toBe("Hello Glow Decor");
  });

  it("builds a wa.me link with encoded text", () => {
    const url = buildWhatsAppUrl(
      "2348012345678",
      "Hi {business name}",
      "Glow Decor",
    );
    expect(url).toBe(
      `https://wa.me/2348012345678?text=${encodeURIComponent("Hi Glow Decor")}`,
    );
  });
});
