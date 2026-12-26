import LocalAbout from "@/components/pet/marketing/local/LocalAbout";
import { ar } from "@/app/lib/marketing/ar";
import { localAboutMetadata } from "@/app/lib/marketing/metadata";

export const metadata = localAboutMetadata(ar);

export default function Page() {
  return <LocalAbout site={ar} />;
}
