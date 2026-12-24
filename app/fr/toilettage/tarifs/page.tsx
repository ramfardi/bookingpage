import LocalPricing from "@/components/pet/marketing/local/LocalPricing";
import { frCA } from "@/app/lib/marketing/frCA";
import { localPricingMetadata } from "@/app/lib/marketing/metadata";

export const metadata = localPricingMetadata(frCA);

export default function Page() {
  return <LocalPricing site={frCA} />;
}
