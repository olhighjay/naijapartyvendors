/**
 * NextAuth.js configuration for admin sign-in.
 *
 * This file is the single source of truth for authentication:
 * - `handlers` → wired to `/api/auth/[...nextauth]` (HTTP routes NextAuth needs)
 * - `auth`     → read the current session on the server (layouts, pages, helpers)
 * - `signIn`   → create a session after a successful login
 * - `signOut`  → destroy the session on logout
 *
 * We use the Credentials provider (email + password) against our AdminUser table,
 * not Google/GitHub OAuth.
 */
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { verifyPassword } from "@/services/admins";
import type { AdminRole } from "@/types/auth";
import {
  ADMIN_IDLE_TIMEOUT_MS,
  ADMIN_SESSION_UPDATE_AGE_SEC,
} from "@/utils/constants";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    /**
     * Credentials provider: the login form submits email + password.
     * `authorize` runs on the server; return a user object on success, or `null` to fail.
     */
    Credentials({
      // Field definitions (used by NextAuth’s built-in UI; our custom LoginForm posts the same names)
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      /**
       * @param credentials - Raw values from the sign-in form (`email`, `password`)
       * @returns A user object that becomes part of the JWT, or `null` if login fails
       */
      authorize: async (credentials) => {
        // Coerce unknown form values to strings; empty string if missing
        const email = String(credentials?.email ?? "");
        const password = String(credentials?.password ?? "");

        // Reject blank submissions early (do not hit the database)
        if (!email || !password) return null;

        // Check email/password against bcrypt hash in AdminUser
        const admin = await verifyPassword(email, password);
        if (!admin) return null; // wrong password, unknown email, or disabled account

        // Whatever we return here is available as `user` in the jwt callback below
        return {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role as AdminRole, // SUPER_ADMIN | ADMIN
        };
      },
    }),
  ],

  session: {
    // JWT strategy: session lives in an encrypted cookie (no Session table in Postgres)
    strategy: "jwt",
    // Sliding window: idle longer than this without a session refresh → signed out
    maxAge: ADMIN_IDLE_TIMEOUT_MS / 1000,
    // Refresh the expiry at most once per minute while the admin is active
    updateAge: ADMIN_SESSION_UPDATE_AGE_SEC,
  },

  pages: {
    // When NextAuth needs a login page, send users to our admin login UI
    signIn: "/admin/login",
  },

  callbacks: {
    /**
     * Runs whenever a JWT is created or updated.
     * On first login, `user` is set — copy id/role onto the token so later requests can read them.
     *
     * @param token - The JWT payload NextAuth will encrypt into the cookie
     * @param user  - Present only right after a successful `authorize`
     */
    jwt({ token, user }) {
      if (user) {
        // Persist custom fields on the token (default JWT only has name/email/picture)
        token.id = user.id!;
        token.role = user.role;
      }
      return token;
    },

    /**
     * Shapes what `auth()` / `useSession()` expose as `session.user`.
     * Pull id + role from the JWT onto the session object.
     *
     * @param session - Session object returned to the app
     * @param token   - Decoded JWT from the cookie
     */
    session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? "");
        session.user.role = token.role as AdminRole;
      }
      return session;
    },
  },

  // Allow NextAuth to trust the Host header (needed behind Docker / reverse proxies)
  trustHost: true,
});
