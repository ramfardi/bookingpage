"use client";

import { useEffect } from "react";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/react";

/*
 * Vercel Web Analytics, minus the owner's own visits.
 *
 * Open any page once with ?notrack=1 and this browser stops being counted
 * (remembered in localStorage, per browser and device). ?notrack=0 counts
 * it again. This is the opt-out Vercel documents (beforeSend + "va-disable").
 */
const KEY = "va-disable";

function excluded(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export default function SiteAnalytics() {
  useEffect(() => {
    try {
      const flag = new URLSearchParams(window.location.search).get("notrack");
      if (flag === "1") {
        window.localStorage.setItem(KEY, "1");
        console.info("Vercel Analytics: this browser is no longer counted. Visit with ?notrack=0 to undo.");
      } else if (flag === "0") {
        window.localStorage.removeItem(KEY);
        console.info("Vercel Analytics: this browser is counted again.");
      }
    } catch {
      /* storage blocked: nothing to remember */
    }
  }, []);

  return <Analytics beforeSend={(event: BeforeSendEvent) => (excluded() ? null : event)} />;
}
