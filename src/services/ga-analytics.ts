/**
 * Google Analytics Data API (GA4) client for the admin Analytics page.
 * Env: GA_PROPERTY_ID, GA_SERVICE_ACCOUNT_JSON, NEXT_PUBLIC_GA_MEASUREMENT_ID.
 */
import { BetaAnalyticsDataClient } from "@google-analytics/data";

export function getGaMeasurementId(): string {
  return (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "").trim();
}

export function getGaPropertyId(): string {
  return (process.env.GA_PROPERTY_ID ?? "").trim();
}

export type GaTrafficTotals = {
  sessions: number;
  users: number;
  pageViews: number;
  bounceRate: number;
  avgSessionDurationSec: number;
};

export type GaDailyPoint = {
  date: string; // YYYY-MM-DD
  sessions: number;
  pageViews: number;
};

export type GaEventCount = {
  name: string;
  count: number;
};

export type GaRankedItem = {
  label: string;
  value: number;
};

export type GaReport = {
  configured: boolean;
  error?: string;
  totals: GaTrafficTotals;
  daily: GaDailyPoint[];
  events: GaEventCount[];
  topPages: GaRankedItem[];
  topCountries: GaRankedItem[];
  topSources: GaRankedItem[];
  topCities: GaRankedItem[];
};

function parseServiceAccount():
  | { client_email: string; private_key: string }
  | null {
  const raw = process.env.GA_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      client_email?: string;
      private_key?: string;
    };
    if (!parsed.client_email || !parsed.private_key) return null;
    return {
      client_email: parsed.client_email,
      private_key: parsed.private_key.replace(/\\n/g, "\n"),
    };
  } catch {
    return null;
  }
}

export function isGaDataApiConfigured(): boolean {
  return Boolean(getGaPropertyId() && parseServiceAccount());
}

function metricValue(
  row: { metricValues?: Array<{ value?: string | null }> | null } | undefined,
  index: number,
): number {
  const raw = row?.metricValues?.[index]?.value;
  const n = Number(raw ?? 0);
  return Number.isFinite(n) ? n : 0;
}

function dimensionValue(
  row: { dimensionValues?: Array<{ value?: string | null }> | null } | undefined,
  index: number,
): string {
  return (row?.dimensionValues?.[index]?.value ?? "").trim() || "(not set)";
}

function formatGaDate(yyyymmdd: string): string {
  if (yyyymmdd.length !== 8) return yyyymmdd;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

function toIsoDateUTC(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** GA only returns days with traffic — fill the full window so charts stay readable. */
function fillDailySeries(rows: GaDailyPoint[], days: number): GaDailyPoint[] {
  const byDate = new Map(rows.map((row) => [row.date, row]));
  const filled: GaDailyPoint[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(today);
    day.setUTCDate(today.getUTCDate() - i);
    const date = toIsoDateUTC(day);
    const existing = byDate.get(date);
    filled.push(existing ?? { date, sessions: 0, pageViews: 0 });
  }
  return filled;
}

function mapRankedRows(
  rows:
    | Array<{
        dimensionValues?: Array<{ value?: string | null }> | null;
        metricValues?: Array<{ value?: string | null }> | null;
      }>
    | null
    | undefined,
  metricIndex = 0,
): GaRankedItem[] {
  return (rows ?? [])
    .map((row) => ({
      label: dimensionValue(row, 0),
      value: metricValue(row, metricIndex),
    }))
    .filter((row) => row.value > 0);
}

function emptyTotals(): GaTrafficTotals {
  return {
    sessions: 0,
    users: 0,
    pageViews: 0,
    bounceRate: 0,
    avgSessionDurationSec: 0,
  };
}

function emptyReport(partial?: Partial<GaReport>): GaReport {
  return {
    configured: false,
    totals: emptyTotals(),
    daily: [],
    events: [],
    topPages: [],
    topCountries: [],
    topSources: [],
    topCities: [],
    ...partial,
  };
}

/**
 * Fetch last-N-days traffic breakdown from GA4.
 */
export async function fetchGaAnalyticsReport(days = 28): Promise<GaReport> {
  const propertyId = getGaPropertyId();
  const credentials = parseServiceAccount();
  if (!propertyId || !credentials) {
    const missing: string[] = [];
    if (!propertyId) missing.push("GA_PROPERTY_ID");
    if (!credentials) missing.push("GA_SERVICE_ACCOUNT_JSON");
    return emptyReport({
      error: `Set ${missing.join(" and ")} in the environment to connect the Analytics Data API.`,
    });
  }

  const client = new BetaAnalyticsDataClient({ credentials });
  const property = `properties/${propertyId}`;
  const dateRanges = [{ startDate: `${days}daysAgo`, endDate: "today" }];

  try {
    const [
      [totalsRes],
      [dailyRes],
      [pagesRes],
      [countriesRes],
      [sourcesRes],
      [citiesRes],
      [eventsRes],
    ] = await Promise.all([
      client.runReport({
        property,
        dateRanges,
        metrics: [
          { name: "sessions" },
          { name: "totalUsers" },
          { name: "screenPageViews" },
          { name: "bounceRate" },
          { name: "averageSessionDuration" },
        ],
      }),
      client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: "date" }],
        metrics: [{ name: "sessions" }, { name: "screenPageViews" }],
        orderBys: [{ dimension: { dimensionName: "date" } }],
      }),
      client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: "pagePath" }],
        metrics: [{ name: "screenPageViews" }, { name: "totalUsers" }],
        orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }],
        limit: 10,
      }),
      client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: "country" }],
        metrics: [{ name: "sessions" }],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
        limit: 10,
      }),
      client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: "sessionDefaultChannelGroup" }],
        metrics: [{ name: "sessions" }],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
        limit: 10,
      }),
      client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: "city" }],
        metrics: [{ name: "sessions" }],
        orderBys: [{ metric: { metricName: "sessions" }, desc: true }],
        limit: 10,
      }),
      client.runReport({
        property,
        dateRanges,
        dimensions: [{ name: "eventName" }],
        metrics: [{ name: "eventCount" }],
        dimensionFilter: {
          filter: {
            fieldName: "eventName",
            inListFilter: {
              values: [
                "whatsapp_enquiry_click",
                "view_vendor_profile",
                "search",
                "vendor_registration_submit",
                "rating_submit",
                "page_view",
              ],
            },
          },
        },
        orderBys: [{ metric: { metricName: "eventCount" }, desc: true }],
        limit: 20,
      }),
    ]);

    const totalsRow = totalsRes.rows?.[0];
    const totals: GaTrafficTotals = {
      sessions: metricValue(totalsRow, 0),
      users: metricValue(totalsRow, 1),
      pageViews: metricValue(totalsRow, 2),
      bounceRate: metricValue(totalsRow, 3),
      avgSessionDurationSec: metricValue(totalsRow, 4),
    };

    const dailyRaw: GaDailyPoint[] = (dailyRes.rows ?? []).map((row) => ({
      date: formatGaDate(row.dimensionValues?.[0]?.value ?? ""),
      sessions: metricValue(row, 0),
      pageViews: metricValue(row, 1),
    }));

    return {
      configured: true,
      totals,
      daily: fillDailySeries(dailyRaw, days),
      events: mapRankedRows(eventsRes.rows).map((row) => ({
        name: row.label,
        count: row.value,
      })),
      topPages: mapRankedRows(pagesRes.rows),
      topCountries: mapRankedRows(countriesRes.rows),
      topSources: mapRankedRows(sourcesRes.rows),
      topCities: mapRankedRows(citiesRes.rows),
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not load Google Analytics data.";
    console.error("[ga-analytics]", err);
    return emptyReport({
      configured: true,
      error: message,
    });
  }
}
