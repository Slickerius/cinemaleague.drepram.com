import posthog from "posthog-js";

let initializedKey: string | null = null;

export type AnalyticsProperties = Record<string, string | number | boolean>;

export function initializeAnalytics() {
  if (typeof window === "undefined") return false;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY?.trim();
  if (!key) return false;
  if (initializedKey === key) return true;

  posthog.init(key, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com",
    autocapture: false,
    capture_pageview: false,
    capture_pageleave: false,
    disable_session_recording: true,
    person_profiles: "identified_only",
    persistence: "localStorage+cookie",
    respect_dnt: true,
  });
  initializedKey = key;
  return true;
}

export function trackAnalytics(event: string, properties: AnalyticsProperties = {}) {
  if (!initializedKey) return;
  posthog.capture(event, { app: "cinema-league", ...properties });
}
