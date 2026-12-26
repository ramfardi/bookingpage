import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("terms", "fr");

export default function Page() {
  return <LegalPage kind="terms" lang="fr" />;
}
