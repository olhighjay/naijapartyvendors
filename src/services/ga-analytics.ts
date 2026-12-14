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

export type GaReport = {
  configured: boolean;
  error?: string;
  totals: GaTrafficTotals;
  daily: GaDailyPoint[];
  events: GaEventCount[];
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

function formatGaDate(yyyymmdd: string): string {
  if (yyyymmdd.length !== 8) return yyyymmdd;
  return `${yyyymmdd.slice(0, 4)}-${yyyymmdd.slice(4, 6)}-${yyyymmdd.slice(6, 8)}`;
}

/**
 * Fetch last-N-days traffic + key custom events from GA4.
 */
export async function fetchGaAnalyticsReport(days = 28): Promise<GaReport> {
  const empty: GaReport = {
    configured: false,
    totals: { sessions: 0, users: 0, pageViews: 0 },
    daily: [],
    events: [],
  };

  const propertyId = getGaPropertyId();
  const credentials = parseServiceAccount();
  if (!propertyId || !credentials) {
    const missing: string[] = [];
    if (!propertyId) missing.push("GA_PROPERTY_ID");
    if (!credentials) missing.push("GA_SERVICE_ACCOUNT_JSON");
    return {
      ...empty,
      error: `Set ${missing.join(" and ")} in the environment to connect the Analytics Data API.`,
    };
  }

  const client = new BetaAnalyticsDataClient({ credentials });
  const property = `properties/${propertyId}`;
  const startDate = `${days}daysAgo`;
  const endDate = "today";

  try {
    const [[totalsRes], [dailyRes], [eventsRes]] = await Promise.all([
      client.runReport({
        property,
        dateRanges: [{ startDate, endDate }],
        metrics: [
          { name: "sessions" },
          { name: "totalUsers" },
          { name: "screenPageViews" },
        ],
      }),
      client.runReport({
        property,
        dateRanges: [{ startDate, endDate }],
        dimensions: [{ name: "date" }],
        metrics: [{ name: "sessions" }, { name: "screenPageViews" }],
        orderBys: [{ dimension: { dimensionName: "date" } }],
      }),
      client.runReport({
        property,
        dateRanges: [{ startDate, endDate }],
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
    };

    const daily: GaDailyPoint[] = (dailyRes.rows ?? []).map((row) => ({
      date: formatGaDate(row.dimensionValues?.[0]?.value ?? ""),
      sessions: metricValue(row, 0),
      pageViews: metricValue(row, 1),
    }));

    const events: GaEventCount[] = (eventsRes.rows ?? []).map((row) => ({
      name: row.dimensionValues?.[0]?.value ?? "unknown",
      count: metricValue(row, 0),
    }));

    return { configured: true, totals, daily, events };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Could not load Google Analytics data.";
    console.error("[ga-analytics]", err);
    return {
      ...empty,
      configured: true,
      error: message,
    };
  }
}
