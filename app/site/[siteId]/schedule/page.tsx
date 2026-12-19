import type { Metadata } from "next";
import SchedulePage from "@/app/schedule/SchedulePageClient";

/*
 * Schedule inside the editor / preview (/site/{siteId}/schedule). The page
 * loads the site from the path (useHostConfig). Never indexed: the real
 * page is {sub}.simplebookme.com/schedule.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <SchedulePage />;
}
