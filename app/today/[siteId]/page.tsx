import type { Metadata, Viewport } from "next";
import TodayClient from "./TodayClient";

/* The groomer's Today screen (Pro): works without signal once saved on the phone. Private: never indexed. */
export async function generateMetadata({ params }: { params: Promise<{ siteId: string }> }): Promise<Metadata> {
  const { siteId } = await params;
  return {
    title: "My day",
    robots: { index: false, follow: false },
    manifest: `/today/${encodeURIComponent(siteId)}/manifest.webmanifest`,
    appleWebApp: { capable: true, title: "My day", statusBarStyle: "default" },
    icons: { apple: "/favicon_180.png" },
  };
}

export const viewport: Viewport = { themeColor: "#4f46e5" };

export default async function Page({ params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  return <TodayClient siteId={siteId} />;
}
