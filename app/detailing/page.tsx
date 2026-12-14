import IndustryLanding from "@/components/industry/IndustryLanding";
import { INDUSTRIES } from "@/app/lib/industries";
import { INDUSTRY_LANDING_CONTENT } from "@/app/lib/industryLandingContent";
import { industryLandingMetadata } from "@/app/lib/industryMetadata";

export const metadata = industryLandingMetadata("detailing");

export default function Page() {
  return (
    <IndustryLanding
      industry={INDUSTRIES["detailing"]}
      content={INDUSTRY_LANDING_CONTENT["detailing"]}
    />
  );
}
