/**
 * Verify Google Identity Services ID tokens for public review submission.
 */
import { OAuth2Client } from "google-auth-library";
import { DomainError } from "@/utils/errors";

export type GoogleIdentity = {
  email: string;
  name: string;
  googleSub: string;
};

function googleClientId(): string {
  const id =
    process.env.GOOGLE_CLIENT_ID?.trim() ||
    process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ||
    "";
  return id;
}

export function isGoogleSignInConfigured(): boolean {
  return Boolean(googleClientId());
}

export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity> {
  const clientId = googleClientId();
  if (!clientId) {
    throw new DomainError(
      "Reviews aren’t available right now. Please try again later.",
    );
  }

  const token = idToken.trim();
  if (!token) {
    throw new DomainError("Sign in with Google to submit your review.", "idToken");
  }

  const client = new OAuth2Client(clientId);
  let payload;
  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: clientId,
    });
    payload = ticket.getPayload();
  } catch {
    throw new DomainError(
      "Google sign-in expired. Please sign in again and resubmit.",
      "idToken",
    );
  }

  if (!payload?.sub || !payload.email) {
    throw new DomainError(
      "Google sign-in expired. Please sign in again and resubmit.",
      "idToken",
    );
  }

  if (payload.email_verified === false) {
    throw new DomainError(
      "Use a Google account with a verified email to leave a review.",
      "idToken",
    );
  }

  const name = (payload.name || payload.email.split("@")[0] || "Reviewer").trim();
  return {
    email: payload.email.trim().toLowerCase(),
    name: name.slice(0, 100),
    googleSub: payload.sub,
  };
}
