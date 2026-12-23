/*
 * Home-screen app for the groomer's Today screen: "Add to Home Screen"
 * opens /today/{siteId} full screen, and keeps working without signal.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;
  const start = `/today/${encodeURIComponent(siteId)}`;
  return new Response(
    JSON.stringify({
      name: "My day",
      short_name: "My day",
      description: "Today's grooming visits, even without signal.",
      start_url: start,
      scope: "/today/",
      display: "standalone",
      background_color: "#f9fafb",
      theme_color: "#4f46e5",
      icons: [
        { src: "/favicon_192.png", sizes: "192x192", type: "image/png" },
        { src: "/favicon_512.png", sizes: "512x512", type: "image/png" },
      ],
    }),
    { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } }
  );
}
