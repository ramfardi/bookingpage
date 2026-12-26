import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("privacy", "en");

export default function Page() {
  return <LegalPage kind="privacy" lang="en" />;
}
