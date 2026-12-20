import type { Metadata } from "next";
import ShopPage from "./ShopPageClient";
import { getHostCustomer } from "@/app/lib/getHostCustomer";

// A groomer's shop ({sub}.simplebookme.com/shop). Not indexed for now.
export const metadata: Metadata = { robots: { index: false, follow: true } };

export default async function Page() {
  const customer = await getHostCustomer();
  return <ShopPage initialCustomer={customer} />;
}
