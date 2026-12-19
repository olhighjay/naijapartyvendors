/**
 * Resolve a browser location to a Nigerian state for near-me vendor search.
 */
import {
  canonicalNigerianState,
  type NigerianState,
} from "@/utils/nigeria";
import {
  isWithinNigeria,
  nearestNigerianState,
} from "@/utils/nigeria-centroids";

type MapboxContext = {
  id?: string;
  text?: string;
  short_code?: string;
};

type MapboxFeature = {
  place_type?: string[];
  text?: string;
  place_name?: string;
  properties?: { short_code?: string };
  context?: MapboxContext[];
};

type NominatimAddress = {
  state?: string;
  region?: string;
  county?: string;
  country_code?: string;
};

function countryCodeFromMapboxFeature(feature: MapboxFeature): string | null {
  const fromFeature = feature.properties?.short_code?.toLowerCase();
  if (feature.place_type?.includes("country") && fromFeature) {
    return fromFeature.split("-")[0] ?? fromFeature;
  }
  const country = (feature.context ?? []).find((item) =>
    item.id?.startsWith("country"),
  );
  const code = country?.short_code?.toLowerCase();
  return code ? (code.split("-")[0] ?? code) : null;
}

function stateFromMapboxFeature(feature: MapboxFeature): NigerianState | null {
  const candidates = [
    feature.place_type?.includes("region") ? feature.text : null,
    ...(feature.context ?? [])
      .filter((item) => item.id?.startsWith("region"))
      .map((item) => item.text),
    feature.text,
  ];
  for (const candidate of candidates) {
    const state = candidate ? canonicalNigerianState(candidate) : null;
    if (state) return state;
  }
  return null;
}

async function lookupMapbox(
  latitude: number,
  longitude: number,
  token: string,
): Promise<{ state: NigerianState | null; inNigeria: boolean | null }> {
  const url = new URL(
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${longitude},${latitude}.json`,
  );
  url.searchParams.set("access_token", token);
  url.searchParams.set("types", "country,region,place,locality");
  url.searchParams.set("limit", "5");

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });
  if (!res.ok) return { state: null, inNigeria: null };
  const body = (await res.json()) as { features?: MapboxFeature[] };
  const features = body.features ?? [];
  let country: string | null = null;
  for (const feature of features) {
    country = countryCodeFromMapboxFeature(feature);
    if (country) break;
  }
  if (country && country !== "ng") {
    return { state: null, inNigeria: false };
  }
  for (const feature of features) {
    const state = stateFromMapboxFeature(feature);
    if (state) return { state, inNigeria: country === "ng" ? true : null };
  }
  return { state: null, inNigeria: country === "ng" ? true : null };
}

async function stateFromNominatim(
  latitude: number,
  longitude: number,
): Promise<{ state: NigerianState | null; inNigeria: boolean | null }> {
  const url = new URL("https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("lat", String(latitude));
  url.searchParams.set("lon", String(longitude));
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("zoom", "8");

  const res = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      "User-Agent": "NaijaPartyVendors/1.0 (near-me state lookup)",
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) return { state: null, inNigeria: null };
  const body = (await res.json()) as { address?: NominatimAddress };
  const country = body.address?.country_code?.toLowerCase();
  const inNigeria = country ? country === "ng" : null;
  if (inNigeria === false) return { state: null, inNigeria: false };
  const raw =
    body.address?.state || body.address?.region || body.address?.county || "";
  return { state: canonicalNigerianState(raw), inNigeria };
}

/** Nigerian state for a coordinate, or null when the point is outside Nigeria. */
export async function resolveNigerianStateFromCoordinates(
  latitude: number,
  longitude: number,
): Promise<NigerianState | null> {
  const point = { latitude, longitude };
  if (!isWithinNigeria(point)) return null;

  try {
    const token = process.env.MAPBOX_ACCESS_TOKEN?.trim();
    if (token) {
      const mapbox = await lookupMapbox(latitude, longitude, token);
      if (mapbox.inNigeria === false) return null;
      if (mapbox.state) return mapbox.state;
    }
    const nominatim = await stateFromNominatim(latitude, longitude);
    if (nominatim.inNigeria === false) return null;
    if (nominatim.state) return nominatim.state;
  } catch {
    // Fall through to the offline nearest-state lookup.
  }
  return nearestNigerianState(point);
}
