import LocalPricing from "@/components/pet/marketing/local/LocalPricing";
import { ar } from "@/app/lib/marketing/ar";
import { localPricingMetadata } from "@/app/lib/marketing/metadata";

export const metadata = localPricingMetadata(ar);

export default function Page() {
  return <LocalPricing site={ar} />;
}
