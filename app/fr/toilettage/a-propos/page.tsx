import LocalAbout from "@/components/pet/marketing/local/LocalAbout";
import { frCA } from "@/app/lib/marketing/frCA";
import { localAboutMetadata } from "@/app/lib/marketing/metadata";

export const metadata = localAboutMetadata(frCA);

export default function Page() {
  return <LocalAbout site={frCA} />;
}
