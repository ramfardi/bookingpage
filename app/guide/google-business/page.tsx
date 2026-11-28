import GoogleBusinessGuidePage from "./GuidePageClient";
import GoogleBusinessGuide from "./GoogleBusinessGuide";
import { getHostCustomer } from "@/app/lib/getHostCustomer";

// Server wrapper: resolves sales vs client (customer subdomain) mode
// before rendering, so the HTML contains the full page for crawlers.
// The guide itself is a server component passed as children.
export default async function Page() {
  const customer = await getHostCustomer();

  return (
    <GoogleBusinessGuidePage initialCustomer={customer}>
      <GoogleBusinessGuide />
    </GoogleBusinessGuidePage>
  );
}
