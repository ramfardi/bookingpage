"use client";

import Link from "next/link";
import { useSiteBase } from "@/app/lib/useSiteBase";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import SectionTitle from "@/components/pet/SectionTitle";
import { pick } from "@/app/lib/i18n";
import { home } from "@/app/lib/i18n/text/home";

/*
 * Pet grooming homepage, right under the hero (on unless homepage.showAbout is false):
 * the owner's About text and photo from the About section of the editor, in
 * one row, with a link to the full About page.
 */
export default function AboutRow({ customer }: { customer: CustomerConfig }) {
  const base = useSiteBase();
  const tx = pick(home, customer);
  const about = customer.about;
  const text = about?.description?.trim() ?? "";
  if (customer.homepage?.showAbout === false || !text) return null;

  const title = about.title?.trim() || tx.aboutUs;
  const photo = about.ownerPhoto?.trim();
  const highlights = (about.highlights ?? []).map((h) => h.trim()).filter(Boolean).slice(0, 4);

  return (
    <section className="px-5 py-16 sm:px-6 sm:py-20">
      <SectionTitle>{title}</SectionTitle>
      <div className={`mx-auto mt-10 grid max-w-5xl items-center gap-8 ${photo ? "md:grid-cols-[220px_1fr]" : "max-w-3xl"}`}>
        {photo && (
          <figure className="mx-auto w-48 md:w-full">
            <img src={photo} alt={about.ownerName?.trim() || title} loading="lazy" className="aspect-square w-full rounded-3xl object-cover shadow-sm ring-1 ring-black/5" />
            {about.ownerName?.trim() && <figcaption className="mt-3 text-center text-sm font-semibold text-gray-700">{about.ownerName.trim()}</figcaption>}
          </figure>
        )}
        <div className={photo ? "" : "text-center"}>
          <p className="line-clamp-[8] whitespace-pre-line text-lg leading-relaxed text-gray-700">{text}</p>
          {highlights.length > 0 && (
            <ul className={`mt-5 flex flex-wrap gap-2 ${photo ? "" : "justify-center"}`}>
              {highlights.map((h) => (
                <li key={h} className="rounded-full bg-white px-4 py-1.5 text-sm font-medium text-gray-800 shadow-sm ring-1 ring-black/5">
                  ✓ {h}
                </li>
              ))}
            </ul>
          )}
          <Link href={`${base}/about`} className="mt-5 inline-block font-semibold text-indigo-700 hover:underline">
            {tx.moreAboutUs}
          </Link>
        </div>
      </div>
    </section>
  );
}
