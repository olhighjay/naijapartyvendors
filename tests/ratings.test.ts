import { describe, expect, it } from "vitest";
import { averageFromScores, starSplit } from "@/utils/ratings";

describe("ratings helpers", () => {
  it("averages to one decimal", () => {
    expect(averageFromScores([5, 4, 5])).toBe(4.7);
  });

  it("splits stars", () => {
    expect(starSplit([5, 5, 3, 1])).toEqual({ 1: 1, 2: 0, 3: 1, 4: 0, 5: 2 });
  });
});
