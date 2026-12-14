"use client";

import { useEffect, useState } from "react";
import {
  getIndustry,
  industryFromPath,
  type Industry,
} from "@/app/lib/industries";

/*
 * Which industry landing page the visitor came from, so the navbar and
 * footer keep pointing Pricing / Get started at that industry while
 * they browse shared pages (/tools, /guide, /about...).
 *
 * Remembered for the browser tab (sessionStorage). Visiting the main
 * homepage or another industry page resets it.
 */

const STORAGE_KEY = "sbm_industry";

/* Pages that belong to the generic product, not an industry. */
const GENERIC_ENTRY_PAGES = ["/", "/cleaning", "/beauty", "/home_services"];

function readStored(): Industry | null {
  try {
    return getIndustry(window.sessionStorage.getItem(STORAGE_KEY));
  } catch {
    return null;
  }
}

function writeStored(slug: string | null) {
  try {
    if (slug) window.sessionStorage.setItem(STORAGE_KEY, slug);
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage blocked (private mode etc.): fall back to the URL only.
  }
}

export function useIndustryContext(pathname: string): Industry | null {
  const fromPath = industryFromPath(pathname);

  // The URL alone on the first render, so server and client HTML match.
  const [remembered, setRemembered] = useState<Industry | null>(null);

  useEffect(() => {
    if (fromPath) {
      writeStored(fromPath.slug);
      setRemembered(fromPath);
    } else if (GENERIC_ENTRY_PAGES.includes(pathname)) {
      writeStored(null);
      setRemembered(null);
    } else {
      setRemembered(readStored());
    }
  }, [pathname, fromPath]);

  return fromPath ?? remembered;
}
