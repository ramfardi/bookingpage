import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("privacy", "es");

export default function Page() {
  return <LegalPage kind="privacy" lang="es" />;
}
