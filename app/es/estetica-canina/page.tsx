import IndustryLanding from "@/components/industry/IndustryLanding";
import { INDUSTRIES } from "@/app/lib/industries";
import { esMX } from "@/app/lib/marketing/esMX";
import { localLandingMetadata } from "@/app/lib/marketing/metadata";

export const metadata = localLandingMetadata(esMX);

export default function Page() {
  return (
    <div lang={esMX.htmlLang}>
      <IndustryLanding industry={INDUSTRIES["pet-grooming"]} content={esMX.landing} site={esMX} />
    </div>
  );
}
