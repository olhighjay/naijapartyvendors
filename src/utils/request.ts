import { headers } from "next/headers";

/** Best-effort client network address, for rate limiting. */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}

/** Only same-site /admin paths may be used as a post-login destination. */
export function safeAdminRedirect(next?: string | null): string {
  if (next && next.startsWith("/admin") && !next.startsWith("//")) return next;
  return "/admin";
}
