/**
 * Combined admin Analytics dashboard: GA4 Data API + vendor engagement.
 */
import {
  getActivityOverview,
  getTopVendorsByActivity,
  getTopVendorsByWhatsappClicks,
} from "@/services/activity";
import {
  fetchGaAnalyticsReport,
  getGaMeasurementId,
  getGaPropertyId,
} from "@/services/ga-analytics";
import {
  getTopVendorsByRatingAverage,
  getTopVendorsByRatingCount,
} from "@/services/ratings";

const DEFAULT_DAYS = 28;
const VENDOR_CHART_TAKE = 10;

export async function getAnalyticsDashboard(days = DEFAULT_DAYS) {
  const measurementId = getGaMeasurementId();
  const propertyId = getGaPropertyId();
  const [
    ga,
    activity,
    topByProfileViews,
    topByWhatsapp,
    topByRatingCount,
    topByRatingAverage,
  ] = await Promise.all([
    fetchGaAnalyticsReport(days),
    getActivityOverview(days),
    getTopVendorsByActivity(days, VENDOR_CHART_TAKE),
    getTopVendorsByWhatsappClicks(days, VENDOR_CHART_TAKE),
    getTopVendorsByRatingCount(3),
    getTopVendorsByRatingAverage(3),
  ]);

  return {
    days,
    measurementId,
    propertyId,
    ga,
    vendors: {
      profileViewsTotal: activity.profileViews,
      whatsappClicksTotal: activity.whatsappClicks,
      allTimeProfileViews: activity.allTimeProfileViews,
      allTimeWhatsappClicks: activity.allTimeWhatsappClicks,
      topByProfileViews,
      topByWhatsapp,
    },
    ratings: {
      topByCount: topByRatingCount,
      topByAverage: topByRatingAverage,
    },
  };
}

export type AnalyticsDashboard = Awaited<ReturnType<typeof getAnalyticsDashboard>>;
