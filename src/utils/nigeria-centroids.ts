/**
 * Approximate coordinates for Nigerian states / LGAs.
 * Precise street coords come from address suggestion picks;
 * this is the offline fallback when the user does not pick one.
 */
import { NIGERIAN_STATES, getLgasForState, type NigerianState } from "@/utils/nigeria";
import { haversineKm, type LatLng } from "@/utils/geo";

/** State / FCT administrative centres (approx). */
const STATE_CENTROIDS: Record<NigerianState, LatLng> = {
  Abia: { latitude: 5.4527, longitude: 7.5248 },
  Adamawa: { latitude: 9.3265, longitude: 12.3984 },
  "Akwa Ibom": { latitude: 5.0377, longitude: 7.9128 },
  Anambra: { latitude: 6.2209, longitude: 7.0723 },
  Bauchi: { latitude: 10.3158, longitude: 9.8442 },
  Bayelsa: { latitude: 4.7719, longitude: 6.0699 },
  Benue: { latitude: 7.7322, longitude: 8.5391 },
  Borno: { latitude: 11.8333, longitude: 13.15 },
  "Cross River": { latitude: 4.9757, longitude: 8.3417 },
  Delta: { latitude: 5.704, longitude: 5.933 },
  Ebonyi: { latitude: 6.2649, longitude: 8.0137 },
  Edo: { latitude: 6.335, longitude: 5.6037 },
  Ekiti: { latitude: 7.6211, longitude: 5.2214 },
  Enugu: { latitude: 6.4584, longitude: 7.5464 },
  FCT: { latitude: 9.0765, longitude: 7.3986 },
  Gombe: { latitude: 10.2897, longitude: 11.171 },
  Imo: { latitude: 5.485, longitude: 7.035 },
  Jigawa: { latitude: 12.45, longitude: 9.5167 },
  Kaduna: { latitude: 10.51, longitude: 7.4167 },
  Kano: { latitude: 12.0022, longitude: 8.592 },
  Katsina: { latitude: 12.9908, longitude: 7.601 },
  Kebbi: { latitude: 12.4539, longitude: 4.1975 },
  Kogi: { latitude: 7.8, longitude: 6.7333 },
  Kwara: { latitude: 8.5, longitude: 4.55 },
  Lagos: { latitude: 6.5244, longitude: 3.3792 },
  Nasarawa: { latitude: 8.5, longitude: 8.2 },
  Niger: { latitude: 9.6, longitude: 6.55 },
  Ogun: { latitude: 7.15, longitude: 3.35 },
  Ondo: { latitude: 7.25, longitude: 5.2 },
  Osun: { latitude: 7.7667, longitude: 4.5667 },
  Oyo: { latitude: 7.3775, longitude: 3.947 },
  Plateau: { latitude: 9.8965, longitude: 8.8583 },
  Rivers: { latitude: 4.8156, longitude: 7.0498 },
  Sokoto: { latitude: 13.0622, longitude: 5.243 },
  Taraba: { latitude: 8.9, longitude: 11.3667 },
  Yobe: { latitude: 11.75, longitude: 11.9667 },
  Zamfara: { latitude: 12.1667, longitude: 6.25 },
};

/** Well-known LGA centres (key: `${state}|${lga}` lowercased). */
const LGA_CENTROIDS: Record<string, LatLng> = {
  "lagos|ikeja": { latitude: 6.6018, longitude: 3.3515 },
  "lagos|eti-osa": { latitude: 6.4589, longitude: 3.6015 },
  "lagos|alimosho": { latitude: 6.6101, longitude: 3.2959 },
  "lagos|osurulere": { latitude: 6.4969, longitude: 3.356 },
  "lagos|surulere": { latitude: 6.4969, longitude: 3.356 },
  "lagos|oshodi-isolo": { latitude: 6.55, longitude: 3.3333 },
  "lagos|kosofe": { latitude: 6.59, longitude: 3.4 },
  "lagos|mushin": { latitude: 6.5333, longitude: 3.35 },
  "lagos|lagos island": { latitude: 6.4541, longitude: 3.3947 },
  "lagos|lagos mainland": { latitude: 6.5, longitude: 3.38 },
  "lagos|amuwo-odofin": { latitude: 6.45, longitude: 3.28 },
  "lagos|apsoapa": { latitude: 6.45, longitude: 3.4 },
  "lagos|apapa": { latitude: 6.45, longitude: 3.36 },
  "lagos|agege": { latitude: 6.62, longitude: 3.32 },
  "lagos|ifako-ijaiye": { latitude: 6.68, longitude: 3.3 },
  "lagos|shomolu": { latitude: 6.54, longitude: 3.38 },
  "lagos|somolu": { latitude: 6.54, longitude: 3.38 },
  "lagos|badagry": { latitude: 6.4167, longitude: 2.8833 },
  "lagos|epe": { latitude: 6.5833, longitude: 3.9833 },
  "lagos|ibeju-lekki": { latitude: 6.45, longitude: 3.9 },
  "lagos|ikorodu": { latitude: 6.6194, longitude: 3.5105 },
  "fct|municipal area council": { latitude: 9.0765, longitude: 7.3986 },
  "fct|abuja municipal": { latitude: 9.0765, longitude: 7.3986 },
  "fct|bwari": { latitude: 9.28, longitude: 7.38 },
  "fct|gwagwalada": { latitude: 8.94, longitude: 7.08 },
  "fct|kuje": { latitude: 8.88, longitude: 7.23 },
  "fct|kwali": { latitude: 8.83, longitude: 7.05 },
  "fct|abaji": { latitude: 8.47, longitude: 6.94 },
  "rivers|port harcourt": { latitude: 4.8156, longitude: 7.0498 },
  "oyo|ibadan north": { latitude: 7.43, longitude: 3.9 },
  "oyo|ibadan south-west": { latitude: 7.36, longitude: 3.86 },
  "ogun|abeokuta south": { latitude: 7.15, longitude: 3.35 },
  "ogun|abeokuta north": { latitude: 7.2, longitude: 3.33 },
};

function normKey(state: string, lga: string) {
  return `${state.trim().toLowerCase()}|${lga.trim().toLowerCase()}`;
}

/** Stable tiny offset so unknown LGAs in one state are not identical points. */
function offsetFromName(base: LatLng, name: string): LatLng {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  const angle = ((hash % 360) + 360) % 360;
  const rad = (angle * Math.PI) / 180;
  const dist = 0.04 + ((Math.abs(hash) % 50) / 50) * 0.08; // ~4–12 km
  return {
    latitude: base.latitude + dist * Math.cos(rad),
    longitude: base.longitude + dist * Math.sin(rad),
  };
}

/**
 * Resolve approximate coordinates for a vendor's administrative location.
 * Prefers known LGA centres, else a small offset from the state centre.
 */
export function resolveLgaCentroid(state: string, lga: string): LatLng | null {
  const stateName = state.trim();
  if (!(NIGERIAN_STATES as readonly string[]).includes(stateName)) return null;
  const base = STATE_CENTROIDS[stateName as NigerianState];
  if (!base) return null;

  const lgaName = lga.trim();
  if (!lgaName) return { ...base };

  const known = LGA_CENTROIDS[normKey(stateName, lgaName)];
  if (known) return { ...known };

  // Prefer package LGA spelling match for known-key lookup
  const packageMatch = getLgasForState(stateName).find(
    (name) => name.toLowerCase() === lgaName.toLowerCase(),
  );
  if (packageMatch) {
    const again = LGA_CENTROIDS[normKey(stateName, packageMatch)];
    if (again) return { ...again };
    return offsetFromName(base, packageMatch);
  }

  return offsetFromName(base, lgaName);
}

/** Rough Nigeria bounding box, used when reverse geocoding is unavailable. */
export function isWithinNigeria(point: LatLng) {
  return (
    point.latitude >= 4 &&
    point.latitude <= 14.1 &&
    point.longitude >= 2.6 &&
    point.longitude <= 14.7
  );
}

/** Nearest state administrative centre. Used only as an offline fallback. */
export function nearestNigerianState(point: LatLng): NigerianState | null {
  if (!isWithinNigeria(point)) return null;
  let best: NigerianState | null = null;
  let bestKm = Number.POSITIVE_INFINITY;
  for (const state of NIGERIAN_STATES) {
    const km = haversineKm(point, STATE_CENTROIDS[state]);
    if (km < bestKm) {
      best = state;
      bestKm = km;
    }
  }
  return best;
}

export function resolveVendorCoordinates(input: {
  state: string;
  lga: string;
  latitude?: number | null;
  longitude?: number | null;
}): LatLng | null {
  if (
    input.latitude != null &&
    input.longitude != null &&
    Number.isFinite(input.latitude) &&
    Number.isFinite(input.longitude)
  ) {
    return { latitude: input.latitude, longitude: input.longitude };
  }
  return resolveLgaCentroid(input.state, input.lga);
}
