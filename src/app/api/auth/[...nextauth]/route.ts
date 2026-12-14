/**
 * NextAuth HTTP catch-all route.
 *
 * URL pattern: `/api/auth/*` (sign-in, sign-out, session, CSRF, etc.)
 * `[...nextauth]` means “match any path segments after /api/auth/”.
 *
 * We re-export GET and POST handlers from our NextAuth config in `@/auth`.
 * You normally do not call this file yourself — NextAuth / the browser do.
 */
import { handlers } from "@/auth";

export const { GET, POST } = handlers;
