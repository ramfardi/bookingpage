import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("terms", "en");

export default function Page() {
  return <LegalPage kind="terms" lang="en" />;
}
