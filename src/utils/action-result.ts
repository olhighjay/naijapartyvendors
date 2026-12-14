/**
 * Standard return shape for Server Actions that talk to forms / client UI.
 *
 * Why a wrapper instead of throwing always?
 * - Client components can branch on `result.ok` without try/catch for expected failures
 * - `fieldErrors` maps input names → messages for inline FieldError components
 */
import { z } from "zod";
import { DomainError } from "@/utils/errors";

/**
 * @template T - Optional success payload type (defaults to undefined)
 * @property ok          - true = success, false = failure
 * @property error       - Human-readable summary error (toasts / banners)
 * @property fieldErrors - Per-field messages keyed by form field name
 * @property data        - Success payload (id, redirectTo, etc.)
 */
export type ActionResult<T = undefined> = {
  ok: boolean;
  error?: string;
  /** field name -> first error message */
  fieldErrors?: Record<string, string>;
  data?: T;
};

/**
 * Build a successful ActionResult.
 * @param data - Optional payload; omit for a bare `{ ok: true }`
 */
export function success<T = undefined>(data?: T): ActionResult<T> {
  return data === undefined ? { ok: true } : { ok: true, data };
}

/**
 * Build a failed ActionResult.
 * @param error       - Summary message
 * @param fieldErrors - Optional map of field → message
 */
export function failure<T = undefined>(
  error: string,
  fieldErrors?: Record<string, string>,
): ActionResult<T> {
  return fieldErrors && Object.keys(fieldErrors).length > 0
    ? { ok: false, error, fieldErrors }
    : { ok: false, error };
}

/**
 * Turn a Zod validation error into `{ fieldName: message }`.
 * Only the first message per field is kept.
 *
 * @param error - ZodError from `schema.safeParse(...).error`
 */
export function zodFieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    // path like ["email"] → "email"; empty path → "_form"
    const key = issue.path.length > 0 ? issue.path.join(".") : "_form";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}

/**
 * Convenience: Zod failure → ActionResult with fieldErrors filled in.
 */
export function validationFailure<T = undefined>(
  error: z.ZodError,
  message = "Please fix the highlighted fields.",
): ActionResult<T> {
  return failure<T>(message, zodFieldErrors(error));
}

/**
 * Convert anything thrown inside an action into an ActionResult.
 * DomainError → user-facing failure; Next.js redirect/notFound → rethrow;
 * anything else → generic message + console.error.
 *
 * @param err - Caught unknown value from try/catch
 */
export function toFailure<T = undefined>(err: unknown): ActionResult<T> {
  if (err instanceof DomainError) {
    return failure<T>(
      err.message,
      err.field ? { [err.field]: err.message } : undefined,
    );
  }
  // Re-throw Next.js control-flow errors (redirect / notFound).
  // Swallowing these would break navigation.
  if (
    typeof err === "object" &&
    err !== null &&
    "digest" in err &&
    typeof (err as { digest: unknown }).digest === "string" &&
    /^NEXT_(REDIRECT|HTTP_ERROR_FALLBACK|NOT_FOUND)/.test(
      (err as { digest: string }).digest,
    )
  ) {
    throw err;
  }
  console.error(err);
  return failure<T>("Something went wrong. Please try again.");
}

/**
 * Flatten FormData (or a plain object) into `{ [key]: string }` for Zod parsing.
 * File entries are skipped (handled separately via filesFromFormData).
 *
 * @param input - FormData from a form submit, or an already-plain object
 */
export function toRawObject(
  input: FormData | Record<string, unknown>,
): Record<string, unknown> {
  if (input instanceof FormData) {
    const out: Record<string, unknown> = {};
    for (const [key, value] of input.entries()) {
      if (typeof value === "string") out[key] = value;
    }
    return out;
  }
  return input;
}
