export type SendWhatsAppResult = { ok: true } | { ok: false; error: string };

function cloudApiConfigured() {
  return Boolean(
    process.env.WHATSAPP_TOKEN?.trim() && process.env.WHATSAPP_PHONE_NUMBER_ID?.trim(),
  );
}

/**
 * Send a plain-text WhatsApp message via Meta Cloud API.
 * When credentials are missing, logs the message so local/dev still works.
 */
export async function sendWhatsAppText(opts: {
  toDigits234: string;
  body: string;
}): Promise<SendWhatsAppResult> {
  const to = opts.toDigits234.replace(/\D/g, "");
  if (!to) return { ok: false, error: "Invalid WhatsApp number." };

  const token = process.env.WHATSAPP_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const apiVersion = process.env.WHATSAPP_API_VERSION?.trim() || "v21.0";

  if (!token || !phoneNumberId) {
    console.info(
      `[whatsapp] Cloud API not configured — would send to ${to}\n${opts.body}`,
    );
    return { ok: true };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to,
          type: "text",
          text: { preview_url: true, body: opts.body },
        }),
      },
    );

    if (!res.ok) {
      const detail = await res.text().catch(() => "");
      console.error("[whatsapp] send failed", res.status, detail);
      return { ok: false, error: "WhatsApp message could not be sent." };
    }
    return { ok: true };
  } catch (err) {
    console.error(err);
    return {
      ok: false,
      error: err instanceof Error ? err.message : "WhatsApp message could not be sent.",
    };
  }
}

export function isWhatsAppCloudConfigured() {
  return cloudApiConfigured();
}
