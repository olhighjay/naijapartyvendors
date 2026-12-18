/**
 * Server Actions for admin login / logout.
 *
 * `"use server"` means every exported function here runs only on the server
 * and can be called from Client Components (e.g. LoginForm).
 */
"use server";

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";
import { getCurrentAdmin } from "@/lib/auth";
import { logAudit } from "@/services/audit";
import { getClientIp, safeAdminRedirect } from "@/utils/request";
import {
  failure,
  success,
  toFailure,
  validationFailure,
  type ActionResult,
} from "@/utils/action-result";
import { AuditActions } from "@/utils/audit-actions";
import { rateLimit, resetRateLimit } from "@/utils/rate-limit";
import { loginSchema } from "@/utils/validation";

/** Rate-limit window: 15 minutes in milliseconds */
const WINDOW_MS = 15 * 60 * 1000;

/**
 * Generic message for failed logins.
 * Intentionally vague so attackers cannot tell “bad email” from “bad password”.
 */
const GENERIC_ERROR = "Incorrect email or password.";

/**
 * Attempt admin sign-in with email + password.
 *
 * Rate limits:
 * - 20 attempts per IP per 15 minutes
 * - 5 attempts per email per 15 minutes
 *
 * @param email    - Admin email from the login form
 * @param password - Plain-text password (checked against bcrypt hash server-side)
 * @param next     - Optional path to open after login (must be under `/admin`)
 * @returns ActionResult with `{ redirectTo }` on success, or an error message
 */
export async function login(
  email: string,
  password: string,
  next?: string,
): Promise<ActionResult<{ redirectTo: string }>> {
  try {
    // Validate shape/format with Zod before doing any auth work
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) return validationFailure(parsed.error);

    // Identify the caller for IP-based rate limiting
    const ip = await getClientIp();
    const ipKey = `login:ip:${ip}`;
    const emailKey = `login:email:${parsed.data.email}`;

    // Enforce both limits; if either fails, block the attempt
    const ipLimit = rateLimit(ipKey, 20, WINDOW_MS);
    const emailLimit = rateLimit(emailKey, 5, WINDOW_MS);
    if (!ipLimit.ok || !emailLimit.ok) {
      // Use the longer remaining wait of the two limits
      const wait = Math.max(ipLimit.retryAfterSeconds, emailLimit.retryAfterSeconds);
      return failure(
        `Too many sign-in attempts. Try again in ${Math.ceil(wait / 60)} minute(s).`,
      );
    }

    /**
     * NextAuth Credentials sign-in.
     * `redirect: false` means we handle navigation ourselves on the client
     * instead of NextAuth issuing an HTTP redirect.
     */
    await signIn("credentials", {
      email: parsed.data.email,
      password: parsed.data.password,
      redirect: false,
    });

    // Successful login — clear the per-email counter so a typo streak doesn’t stick
    resetRateLimit(emailKey);

    const admin = await getCurrentAdmin();
    await logAudit({
      action: AuditActions.AUTH_LOGIN,
      actorType: "ADMIN",
      actorAdminId: admin?.id,
      actorLabel: admin ? `${admin.name} <${admin.email}>` : parsed.data.email,
      whatChanged: "Admin signed in",
      metadata: { email: parsed.data.email },
      ip,
    });

    // Tell the client where to navigate (defaults to /admin if `next` is unsafe/missing)
    return success({ redirectTo: safeAdminRedirect(next) });
  } catch (error) {
    // Wrong password / authorize returned null → AuthError
    if (error instanceof AuthError) {
      await logAudit({
        action: AuditActions.AUTH_LOGIN_FAILED,
        actorType: "PUBLIC",
        actorLabel: email,
        whatChanged: "Failed admin sign-in attempt",
        metadata: { email },
      });
      return failure(GENERIC_ERROR);
    }
    // Unexpected errors (DB down, etc.)
    return toFailure(error);
  }
}

/**
 * Destroy the NextAuth session cookie and send the browser to the login page.
 */
export async function logout(opts?: { reason?: "idle" }): Promise<void> {
  const admin = await getCurrentAdmin();
  if (admin) {
    await logAudit({
      action: AuditActions.AUTH_LOGOUT,
      actorType: "ADMIN",
      actorAdminId: admin.id,
      actorLabel: `${admin.name} <${admin.email}>`,
      whatChanged:
        opts?.reason === "idle"
          ? "Admin signed out (idle timeout)"
          : "Admin signed out",
      metadata: opts?.reason ? { reason: opts.reason } : undefined,
    });
  }
  const redirectTo =
    opts?.reason === "idle" ? "/admin/login?reason=idle" : "/admin/login";
  await signOut({ redirectTo });
}
