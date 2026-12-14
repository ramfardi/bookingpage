import IndustryLanding from "@/components/industry/IndustryLanding";
import { INDUSTRIES } from "@/app/lib/industries";
import { INDUSTRY_LANDING_CONTENT } from "@/app/lib/industryLandingContent";
import { industryLandingMetadata } from "@/app/lib/industryMetadata";

export const metadata = industryLandingMetadata("photographers");

export default function Page() {
  return (
    <IndustryLanding
      industry={INDUSTRIES["photographers"]}
      content={INDUSTRY_LANDING_CONTENT["photographers"]}
    />
  );
}
