import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("security", "en");

export default function Page() {
  return <LegalPage kind="security" lang="en" />;
}
