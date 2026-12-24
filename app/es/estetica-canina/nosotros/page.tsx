import LocalAbout from "@/components/pet/marketing/local/LocalAbout";
import { esMX } from "@/app/lib/marketing/esMX";
import { localAboutMetadata } from "@/app/lib/marketing/metadata";

export const metadata = localAboutMetadata(esMX);

export default function Page() {
  return <LocalAbout site={esMX} />;
}
