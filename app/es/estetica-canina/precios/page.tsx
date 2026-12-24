import LocalPricing from "@/components/pet/marketing/local/LocalPricing";
import { esMX } from "@/app/lib/marketing/esMX";
import { localPricingMetadata } from "@/app/lib/marketing/metadata";

export const metadata = localPricingMetadata(esMX);

export default function Page() {
  return <LocalPricing site={esMX} />;
}
