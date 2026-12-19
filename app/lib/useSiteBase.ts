"use client";

import { usePathname } from "next/navigation";

/*
 * Links between a customer's pages: "" on their own site
 * ({sub}.simplebookme.com/gallery), "/site/{siteId}" in the editor and
 * previews (/site/{siteId}/gallery), like the navbar.
 */
export function useSiteBase(): string {
  const pathname = usePathname() ?? "";
  const m = /^\/site\/([^/]+)/.exec(pathname);
  return m ? `/site/${m[1]}` : "";
}
