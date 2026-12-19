import { describe, expect, it } from "vitest";
import {
  clampPrice,
  normalizePriceBounds,
  parsePriceBound,
  priceRangeStep,
} from "@/utils/search";

describe("price range helpers", () => {
  it("parses whole-naira query values", () => {
    expect(parsePriceBound("45000")).toBe(45000);
    expect(parsePriceBound("")).toBeUndefined();
    expect(parsePriceBound("-1")).toBeUndefined();
  });

  it("uses the lowest and highest vendor minimum prices as bounds", () => {
    expect(normalizePriceBounds(2000, 400000)).toEqual({
      min: 2000,
      max: 400000,
    });
    expect(normalizePriceBounds(2500, 87500)).toEqual({
      min: 2500,
      max: 87500,
    });
  });

  it("steps by thousands only when both bounds land on thousands", () => {
    expect(priceRangeStep({ min: 2000, max: 400000 })).toBe(1000);
    expect(priceRangeStep({ min: 2500, max: 87500 })).toBe(1);
  });

  it("clamps a selected price into the slider bounds", () => {
    expect(clampPrice(1500, { min: 2000, max: 400000 })).toBe(2000);
    expect(clampPrice(900000, { min: 2000, max: 400000 })).toBe(400000);
  });
});
