import { NextResponse } from "next/server";
import { rateLimit } from "@/utils/rate-limit";
import { getClientIp } from "@/utils/request";

export type GeoSuggestItem = {
  label: string;
  latitude: number;
  longitude: number;
};

type MapboxFeature = {
  place_name?: string;
  center?: [number, number];
};

type NominatimResult = {
  display_name?: string;
  lat?: string;
  lon?: string;
};

function buildQuery(q: string, state: string) {
  return state ? `${q}, ${state}, Nigeria` : `${q}, Nigeria`;
}

async function suggestFromMapbox(
  q: string,
  state: string,
  token: string,
): Promise<GeoSuggestItem[]> {
  const proximity = "3.3792,6.5244"; // Lagos bias
  const url = new URL(
    `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(buildQuery(q, state))}.json`,
  );
  url.searchParams.set("access_token", token);
  url.searchParams.set("country", "ng");
  url.searchParams.set("types", "address,poi,place,locality,neighborhood");
  url.searchParams.set("limit", "6");
  url.searchParams.set("autocomplete", "true");
  url.searchParams.set("proximity", proximity);

  const res = await fetch(url.toString(), {
    headers: { Accept: "application/json" },
    next: { revalidate: 0 },
  });
  if (!res.ok) return [];

  const body = (await res.json()) as { features?: MapboxFeature[] };
  return (body.features ?? [])
    .map((feature) => {
      const label = feature.place_name?.trim();
      const lng = feature.center?.[0];
      const lat = feature.center?.[1];
      if (!label || lat == null || lng == null) return null;
      return { label, latitude: lat, longitude: lng };
    })
    .filter((item): item is GeoSuggestItem => item != null);
}

/** Free fallback when Mapbox token is unset (Nigeria-biased). */
async function suggestFromNominatim(q: string, state: string): Promise<GeoSuggestItem[]> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", buildQuery(q, state));
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "0");
  url.searchParams.set("limit", "6");
  url.searchParams.set("countrycodes", "ng");

  const res = await fetch(url.toString(), {
    headers: {
      Accept: "application/json",
      // Nominatim requires a identifying User-Agent
      "User-Agent": "NaijaPartyVendors/1.0 (local-dev address suggest)",
    },
    next: { revalidate: 0 },
  });
  if (!res.ok) return [];

  const body = (await res.json()) as NominatimResult[];
  if (!Array.isArray(body)) return [];

  return body
    .map((row) => {
      const label = row.display_name?.trim();
      const lat = row.lat != null ? Number(row.lat) : NaN;
      const lng = row.lon != null ? Number(row.lon) : NaN;
      if (!label || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      return { label, latitude: lat, longitude: lng };
    })
    .filter((item): item is GeoSuggestItem => item != null);
}

/**
 * Address suggestions for LocationFields (plain list UI).
 * Prefers Mapbox when MAPBOX_ACCESS_TOKEN is set; otherwise Nominatim.
 */
export async function GET(request: Request) {
  const ip = await getClientIp();
  const limit = rateLimit(`geo-suggest:${ip}`, 40, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ items: [] as GeoSuggestItem[] }, { status: 429 });
  }

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get("q") ?? "").trim();
  const state = (searchParams.get("state") ?? "").trim();
  if (q.length < 3) {
    return NextResponse.json({ items: [] as GeoSuggestItem[] });
  }

  try {
    const token = process.env.MAPBOX_ACCESS_TOKEN?.trim();
    const items = token
      ? await suggestFromMapbox(q, state, token)
      : await suggestFromNominatim(q, state);
    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ items: [] as GeoSuggestItem[] });
  }
}
