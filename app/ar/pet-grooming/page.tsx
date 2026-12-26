import IndustryLanding from "@/components/industry/IndustryLanding";
import { INDUSTRIES } from "@/app/lib/industries";
import { ar } from "@/app/lib/marketing/ar";
import { localLandingMetadata } from "@/app/lib/marketing/metadata";

export const metadata = localLandingMetadata(ar);

export default function Page() {
  return (
    <div lang={ar.htmlLang} dir={ar.dir}>
      <IndustryLanding industry={INDUSTRIES["pet-grooming"]} content={ar.landing} site={ar} />
    </div>
  );
}
