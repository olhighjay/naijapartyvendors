import { describe, expect, it } from "vitest";
import {
  extractInboundSupportMessages,
  inboundSupportBody,
  inboundSupportFromEmail,
} from "@/utils/support-inbound";

describe("extractInboundSupportMessages", () => {
  it("reads a flat provider payload", () => {
    const [message] = extractInboundSupportMessages({
      to: "Support <support+TicketToken123@reply.example.com>",
      from: "Ada <ada@example.com>",
      text: "Please help with my listing.",
    });

    expect(message?.token).toBe("TicketToken123");
    expect(inboundSupportFromEmail(message!.from)).toBe("ada@example.com");
    expect(inboundSupportBody(message!)).toBe("Please help with my listing.");
  });

  it("reads a Brevo inbound parsing payload", () => {
    const [message] = extractInboundSupportMessages({
      items: [
        {
          From: { Name: "Ada", Address: "ada@example.com" },
          To: [
            {
              Name: "Support",
              Address: "support+BrevoToken_9@reply.naijapartyvendors.com",
            },
          ],
          Recipients: [
            { Address: "support+BrevoToken_9@reply.naijapartyvendors.com" },
          ],
          ExtractedMarkdownMessage: "The photos uploaded twice.",
          RawTextBody: "The photos uploaded twice.\n\nOn Sunday Ada wrote:",
          RawHtmlBody: "<p>The photos uploaded twice.</p>",
        },
      ],
    });

    expect(message?.token).toBe("BrevoToken_9");
    expect(inboundSupportFromEmail(message!.from)).toBe("ada@example.com");
    expect(inboundSupportBody(message!)).toBe("The photos uploaded twice.");
  });

  it("falls back to Brevo raw HTML when no text body is present", () => {
    const [message] = extractInboundSupportMessages({
      items: [
        {
          From: { Address: "ada@example.com" },
          Recipients: [
            { Address: "support+HtmlOnly@reply.naijapartyvendors.com" },
          ],
          RawHtmlBody: "<p>Need a callback.</p>",
        },
      ],
    });

    expect(message?.token).toBe("HtmlOnly");
    expect(inboundSupportBody(message!)).toBe("Need a callback.");
  });
});
