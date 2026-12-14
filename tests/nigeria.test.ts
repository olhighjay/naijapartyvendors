import { describe, expect, it } from "vitest";
import {
  getLgasForState,
  isNigerianState,
  isValidLga,
  NIGERIAN_STATES,
} from "@/utils/nigeria";

describe("Nigerian states", () => {
  it("includes Lagos and FCT", () => {
    expect(NIGERIAN_STATES).toContain("Lagos");
    expect(NIGERIAN_STATES).toContain("FCT");
  });

  it("validates known states", () => {
    expect(isNigerianState("Lagos")).toBe(true);
    expect(isNigerianState("California")).toBe(false);
  });
});

describe("LGAs", () => {
  it("loads LGAs after a state is chosen", () => {
    const lagos = getLgasForState("Lagos");
    expect(lagos.length).toBeGreaterThan(5);
    expect(lagos).toContain("Ikeja");
  });

  it("maps FCT and Katsina package aliases", () => {
    expect(getLgasForState("FCT").length).toBeGreaterThan(0);
    expect(getLgasForState("Katsina").length).toBeGreaterThan(0);
  });

  it("validates LGA against state", () => {
    expect(isValidLga("Lagos", "Ikeja")).toBe(true);
    expect(isValidLga("Lagos", "Not A Real LGA")).toBe(false);
    expect(isValidLga("", "Ikeja")).toBe(false);
  });
});
