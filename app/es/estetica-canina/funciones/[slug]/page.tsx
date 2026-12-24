import type { Metadata } from "next";
import { notFound } from "next/navigation";

import LocalFeaturePage from "@/components/pet/marketing/local/LocalFeaturePage";
import { localFeature } from "@/app/lib/marketing";
import { esMX } from "@/app/lib/marketing/esMX";
import { localFeatureMetadata } from "@/app/lib/marketing/metadata";

export const dynamicParams = false;
// Built once (the screenshot check reads public/ at build time).
export const dynamic = "force-static";

export function generateStaticParams() {
  return esMX.features.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return localFeatureMetadata(esMX, (await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const f = localFeature(esMX, (await params).slug);
  if (!f) notFound();
  return <LocalFeaturePage site={esMX} f={f} />;
}
