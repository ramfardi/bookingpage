import IndustryPricing from "@/components/industry/IndustryPricing";
import { INDUSTRIES } from "@/app/lib/industries";
import { industryPricingMetadata } from "@/app/lib/industryMetadata";

export const metadata = industryPricingMetadata("pet-grooming");

export default function Page() {
  return <IndustryPricing industry={INDUSTRIES["pet-grooming"]} />;
}
