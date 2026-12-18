import { describe, expect, it } from "vitest";
import { VERIFICATION_TTL_MS, isFullyVerified } from "@/utils/verification";

describe("verification helpers", () => {
  it("uses a 24-hour expiry window", () => {
    expect(VERIFICATION_TTL_MS).toBe(24 * 60 * 60 * 1000);
  });

  it("requires email verification only", () => {
    expect(
      isFullyVerified({
        emailVerifiedAt: null,
      }),
    ).toBe(false);
    expect(
      isFullyVerified({
        emailVerifiedAt: new Date(),
      }),
    ).toBe(true);
    expect(
      isFullyVerified({
        emailVerifiedAt: new Date(),
        whatsappVerifiedAt: null,
      }),
    ).toBe(true);
  });
});
