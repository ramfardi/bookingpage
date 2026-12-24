import IndustryLanding from "@/components/industry/IndustryLanding";
import { INDUSTRIES } from "@/app/lib/industries";
import { frCA } from "@/app/lib/marketing/frCA";
import { localLandingMetadata } from "@/app/lib/marketing/metadata";

export const metadata = localLandingMetadata(frCA);

export default function Page() {
  return (
    <div lang={frCA.htmlLang}>
      <IndustryLanding industry={INDUSTRIES["pet-grooming"]} content={frCA.landing} site={frCA} />
    </div>
  );
}
