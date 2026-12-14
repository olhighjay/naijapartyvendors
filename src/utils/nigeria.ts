import { lgas as packageLgas, states as packageStates } from "nigerian-states-and-lgas";

/** Nigerian states and the FCT —(canonical display names). */
export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
] as const;

export type NigerianState = (typeof NIGERIAN_STATES)[number];

/**
 * Map our display names to keys used by `nigerian-states-and-lgas`
 * (package uses "Kastina" and "Federal Capital Territory").
 */
const PACKAGE_STATE_KEY: Record<NigerianState, string> = {
  Abia: "Abia",
  Adamawa: "Adamawa",
  "Akwa Ibom": "Akwa Ibom",
  Anambra: "Anambra",
  Bauchi: "Bauchi",
  Bayelsa: "Bayelsa",
  Benue: "Benue",
  Borno: "Borno",
  "Cross River": "Cross River",
  Delta: "Delta",
  Ebonyi: "Ebonyi",
  Edo: "Edo",
  Ekiti: "Ekiti",
  Enugu: "Enugu",
  FCT: "Federal Capital Territory",
  Gombe: "Gombe",
  Imo: "Imo",
  Jigawa: "Jigawa",
  Kaduna: "Kaduna",
  Kano: "Kano",
  Katsina: "Kastina",
  Kebbi: "Kebbi",
  Kogi: "Kogi",
  Kwara: "Kwara",
  Lagos: "Lagos",
  Nasarawa: "Nasarawa",
  Niger: "Niger",
  Ogun: "Ogun",
  Ondo: "Ondo",
  Osun: "Osun",
  Oyo: "Oyo",
  Plateau: "Plateau",
  Rivers: "Rivers",
  Sokoto: "Sokoto",
  Taraba: "Taraba",
  Yobe: "Yobe",
  Zamfara: "Zamfara",
};

export function isNigerianState(value: string): value is NigerianState {
  return (NIGERIAN_STATES as readonly string[]).includes(value);
}

/** LGAs for a canonical state name, sorted alphabetically. */
export function getLgasForState(state: string): string[] {
  if (!isNigerianState(state)) return [];
  const key = PACKAGE_STATE_KEY[state];
  try {
    const list = packageLgas(key);
    return Array.isArray(list) ? [...list].sort((a, b) => a.localeCompare(b)) : [];
  } catch {
    return [];
  }
}

export function isValidLga(state: string, lga: string): boolean {
  const needle = lga.trim().toLowerCase();
  if (!needle) return false;
  return getLgasForState(state).some((name) => name.toLowerCase() === needle);
}

/** Sanity check used in tests — package still exposes 37 regions. */
export function packageStateCount(): number {
  return packageStates().length;
}
