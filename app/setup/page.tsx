import SetupClient from "./SetupClient";
import { getIndustry } from "@/app/lib/industries";

/*
 * Server wrapper: reads ?industry=<slug> (set by the industry landing
 * pages) so the business-type dropdown only lists that industry's
 * options from the first render. Unknown or missing values show all
 * business types.
 */
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { industry } = await searchParams;
  const slug = Array.isArray(industry) ? industry[0] : industry;

  return <SetupClient industry={getIndustry(slug)?.slug ?? null} />;
}
