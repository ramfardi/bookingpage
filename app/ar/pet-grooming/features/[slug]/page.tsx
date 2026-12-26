import type { Metadata } from "next";
import { notFound } from "next/navigation";

import LocalFeaturePage from "@/components/pet/marketing/local/LocalFeaturePage";
import { localFeature } from "@/app/lib/marketing";
import { ar } from "@/app/lib/marketing/ar";
import { localFeatureMetadata } from "@/app/lib/marketing/metadata";

export const dynamicParams = false;
// Built once (the screenshot check reads public/ at build time).
export const dynamic = "force-static";

export function generateStaticParams() {
  return ar.features.map((f) => ({ slug: f.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  return localFeatureMetadata(ar, (await params).slug);
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const f = localFeature(ar, (await params).slug);
  if (!f) notFound();
  return <LocalFeaturePage site={ar} f={f} />;
}
