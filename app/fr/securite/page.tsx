import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("security", "fr");

export default function Page() {
  return <LegalPage kind="security" lang="fr" />;
}
