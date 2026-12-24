"use client";

import Link from "next/link";
import { useSiteBase } from "@/app/lib/useSiteBase";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import SectionTitle, { captionClass } from "@/components/pet/SectionTitle";
import { pick } from "@/app/lib/i18n";
import { home } from "@/app/lib/i18n/text/home";

/*
 * Pet grooming homepage, under the booking button: up to four of the
 * newest gallery photos (every plan). Pro descriptions show under them.
 */

const isVideo = (url: string) => /\.(mp4|webm|mov|m4v)$/i.test(url.split("?")[0]);

/* Shown when the gallery has at least one photo. */
export const hasRecentWork = (customer: CustomerConfig) => (customer.about?.gallery ?? []).some((u) => u && !isVideo(u));

export default function RecentWork({ customer }: { customer: CustomerConfig }) {
  const base = useSiteBase();
  const tx = pick(home, customer);
  const photos = (customer.about?.gallery ?? []).filter((u) => u && !isVideo(u)).slice(-4).reverse();
  if (!photos.length) return null;

  const pro = !customer.entitlements || customer.entitlements.tier === "pro";
  const captions = pro ? customer.about?.galleryCaptions ?? {} : {};
  const cols = photos.length === 4 ? "lg:grid-cols-4" : photos.length === 3 ? "lg:grid-cols-3" : "";

  return (
    <section className="px-5 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <SectionTitle>{tx.recentVisits}</SectionTitle>

        <div className={`mt-10 grid grid-cols-2 gap-4 sm:gap-5 ${cols} ${photos.length < 3 ? "mx-auto max-w-3xl" : ""}`}>
          {photos.map((url, i) => (
            <figure key={url} className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
              <img
                src={url}
                alt={captions[url]?.trim() || tx.recentWorkAlt(customer.businessName || tx.our, i + 1)}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
              {captions[url]?.trim() && (
                <figcaption className={`px-4 py-3 text-base leading-6 ${captionClass}`}>{captions[url].trim()}</figcaption>
              )}
            </figure>
          ))}
        </div>

        <div className="mt-6 text-center">
          <Link href={`${base}/gallery`} className="font-semibold text-indigo-700 hover:underline">
            {tx.seeFullGallery}
          </Link>
        </div>
      </div>
    </section>
  );
}
