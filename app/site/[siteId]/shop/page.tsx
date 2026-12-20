import type { Metadata } from "next";
import ShopPage from "@/app/shop/ShopPageClient";

/* Shop inside the editor / preview (/site/{siteId}/shop). Never indexed. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <ShopPage />;
}
