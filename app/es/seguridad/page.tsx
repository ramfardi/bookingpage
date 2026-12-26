import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("security", "es");

export default function Page() {
  return <LegalPage kind="security" lang="es" />;
}
