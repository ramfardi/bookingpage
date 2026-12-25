import type { Metadata } from "next";
import StaffDayClient from "./StaffDayClient";

/* A groomer's private "My day" page (teams, app/lib/staffDay.ts). Never indexed; the link is the key. */
export const metadata: Metadata = {
  title: "My day",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function Page({ params }: { params: Promise<{ siteId: string; staffId: string }> }) {
  const { siteId, staffId } = await params;
  return <StaffDayClient siteId={decodeURIComponent(siteId)} staffId={decodeURIComponent(staffId)} />;
}
