import { describe, expect, it } from "vitest";
import { normalizePhone } from "@/utils/phone";

describe("normalizePhone", () => {
  it("accepts local 080 numbers", () => {
    expect(normalizePhone("08012345678")).toBe("2348012345678");
  });

  it("accepts international +234 numbers", () => {
    expect(normalizePhone("+2348012345678")).toBe("2348012345678");
  });

  it("rejects incomplete numbers", () => {
    expect(normalizePhone("08012")).toBeNull();
  });
});
