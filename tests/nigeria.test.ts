import { describe, expect, it } from "vitest";
import {
  canonicalNigerianState,
  getLgasForState,
  isNigerianState,
  isValidLga,
  NIGERIAN_STATES,
} from "@/utils/nigeria";
import { nearestNigerianState } from "@/utils/nigeria-centroids";

describe("Nigerian states", () => {
  it("includes Lagos and FCT", () => {
    expect(NIGERIAN_STATES).toContain("Lagos");
    expect(NIGERIAN_STATES).toContain("FCT");
  });

  it("validates known states", () => {
    expect(isNigerianState("Lagos")).toBe(true);
    expect(isNigerianState("California")).toBe(false);
  });

  it("maps reverse-geocoded place names onto canonical states", () => {
    expect(canonicalNigerianState("Lagos State")).toBe("Lagos");
    expect(canonicalNigerianState("Federal Capital Territory")).toBe("FCT");
    expect(canonicalNigerianState("Abuja")).toBe("FCT");
    expect(canonicalNigerianState("California")).toBeNull();
  });

  it("picks the nearest state for a Nigerian coordinate", () => {
    expect(
      nearestNigerianState({ latitude: 6.5244, longitude: 3.3792 }),
    ).toBe("Lagos");
    expect(
      nearestNigerianState({ latitude: 51.5074, longitude: -0.1278 }),
    ).toBeNull();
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
