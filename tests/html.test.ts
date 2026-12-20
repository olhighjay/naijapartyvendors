import { describe, expect, it } from "vitest";
import { truncate } from "@/utils/format";
import { stripHtml } from "@/utils/html";

describe("stripHtml", () => {
  it("removes tags and decodes entities used in vendor descriptions", () => {
    expect(
      stripHtml(
        "<p>&nbsp; D_groovy2unes band is a <strong>collective</strong> of musicians.</p>",
      ),
    ).toBe("D_groovy2unes band is a collective of musicians.");
  });

  it("keeps plain text unchanged", () => {
    expect(stripHtml("Fresh small chops for parties.")).toBe(
      "Fresh small chops for parties.",
    );
  });
});

describe("truncate", () => {
  it("previews rich-text descriptions without HTML", () => {
    expect(
      truncate("<p>&nbsp;Live band for weddings and corporate events.</p>", 24),
    ).toBe("Live band for weddings…");
  });
});
