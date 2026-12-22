"use client";

import { useEffect } from "react";
import { initializeAnalytics, trackAnalytics } from "@/lib/analytics";

export default function PostHogInit() {
  useEffect(() => {
    if (initializeAnalytics()) {
      trackAnalytics("app_opened", { path: window.location.pathname });
    }
  }, []);

  return null;
}
