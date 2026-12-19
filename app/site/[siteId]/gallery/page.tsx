import type { Metadata } from "next";
import GalleryPage from "@/app/gallery/GalleryPageClient";

/*
 * Gallery inside the editor / preview (/site/{siteId}/gallery). The page
 * loads the site from the path (useHostConfig). Never indexed: the real
 * page is {sub}.simplebookme.com/gallery.
 */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <GalleryPage />;
}
