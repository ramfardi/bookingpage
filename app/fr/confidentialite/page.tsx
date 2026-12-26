import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("privacy", "fr");

export default function Page() {
  return <LegalPage kind="privacy" lang="fr" />;
}
