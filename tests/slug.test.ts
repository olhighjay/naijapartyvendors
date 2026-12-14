import { describe, expect, it } from "vitest";
import { slugify } from "@/utils/slug";

describe("slugify", () => {
  it("turns business names into URL-safe slugs", () => {
    expect(slugify("Glow & Co. Decor!")).toBe("glow-co-decor");
  });

  it("collapses whitespace and punctuation", () => {
    expect(slugify("  Lagos   Lights  ")).toBe("lagos-lights");
  });
});
