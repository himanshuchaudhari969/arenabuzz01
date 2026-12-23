"use client";

import { Analytics } from "@vercel/analytics/next";
import { keepAnalyticsEvent } from "@/lib/analytics";

// Visitor counts in the Vercel dashboard (no cookies). Admin pages are not counted.
export default function SiteAnalytics() {
  return <Analytics beforeSend={keepAnalyticsEvent} />;
}
