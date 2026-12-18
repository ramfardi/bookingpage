"use client";

import Link from "next/link";
import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * Pet grooming homepage, under the booking button: up to four of the
 * newest gallery photos (every plan). Pro descriptions show under them.
 */

const isVideo = (url: string) => /\.(mp4|webm|mov|m4v)$/i.test(url.split("?")[0]);

export default function RecentWork({ customer }: { customer: CustomerConfig }) {
  const photos = (customer.about?.gallery ?? []).filter((u) => u && !isVideo(u)).slice(-4).reverse();
  if (!photos.length) return null;

  const pro = !customer.entitlements || customer.entitlements.tier === "pro";
  const captions = pro ? customer.about?.galleryCaptions ?? {} : {};
  const cols = photos.length === 4 ? "lg:grid-cols-4" : photos.length === 3 ? "lg:grid-cols-3" : "";

  return (
    <section className="bg-white px-5 py-16 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <h2 className="text-center text-3xl font-bold text-gray-900 sm:text-4xl">A sample of our recent work</h2>

        <div className={`mt-10 grid grid-cols-2 gap-4 sm:gap-5 ${cols} ${photos.length < 3 ? "mx-auto max-w-3xl" : ""}`}>
          {photos.map((url, i) => (
            <figure key={url} className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-black/5">
              <img
                src={url}
                alt={captions[url]?.trim() || `${customer.businessName || "Our"} recent work ${i + 1}`}
                loading="lazy"
                className="aspect-square w-full object-cover"
              />
              {captions[url]?.trim() && (
                <figcaption className="px-4 py-3 text-sm leading-6 text-gray-600">{captions[url].trim()}</figcaption>
              )}
            </figure>
          ))}
        </div>

        <div className="mt-6 text-center">
          <Link href="/gallery" className="font-semibold text-indigo-700 hover:underline">
            See the full gallery →
          </Link>
        </div>
      </div>
    </section>
  );
}
