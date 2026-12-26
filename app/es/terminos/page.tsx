import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("terms", "es");

export default function Page() {
  return <LegalPage kind="terms" lang="es" />;
}
