"use client";

import Link from "next/link";
import { useSiteBase } from "@/app/lib/useSiteBase";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { formatDuration } from "@/app/lib/bookingSlots";
import { isPackage } from "@/app/lib/serviceCombo";
import { menuItems } from "@/components/pet/ServicesMenu";
import SectionTitle from "@/components/pet/SectionTitle";
import PriceTag from "@/components/pet/PriceTag";
import { clientLanguage, pick } from "@/app/lib/i18n";
import { home } from "@/app/lib/i18n/text/home";

/*
 * Pet grooming homepage: the price list. "Select" opens the Services
 * page with that service already added, where the client can add more
 * and book (bookings always go through the Services page).
 */
export default function PriceList({ customer }: { customer: CustomerConfig }) {
  const base = useSiteBase();
  const tx = pick(home, customer);
  const items = menuItems(customer);
  if (!items.length) return null;

  return (
    <section id="prices" className="px-5 py-16 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-4xl">
        <SectionTitle>{tx.servicesPrices}</SectionTitle>

        <ul className="mt-10 divide-y divide-gray-100 overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
          {items.map((item) => (
            <li key={item.label} className="flex items-center gap-4 px-5 py-4 sm:px-6">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-gray-900">
                  {item.label}
                  {isPackage(item) && (
                    <span className="ms-2 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 align-middle text-xs font-bold text-amber-800">
                      {tx.packageBadge}
                    </span>
                  )}
                  {item.salePercent > 0 && (
                    <span className="ms-2 whitespace-nowrap rounded-full bg-rose-100 px-2 py-0.5 align-middle text-xs font-bold text-rose-700">
                      {tx.percentOff(item.salePercent)}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 line-clamp-2 text-sm text-gray-500">
                  ⏱ {formatDuration(item.minutes, clientLanguage(customer))}
                  {item.description ? ` · ${item.description}` : ""}
                </p>
                {item.price && (
                  <p className="mt-1 sm:hidden">
                    <PriceTag price={item.price} salePrice={item.salePrice} was={tx.was} now={tx.now} />
                  </p>
                )}
              </div>
              {item.price && (
                <span className="hidden shrink-0 text-end sm:block">
                  <PriceTag price={item.price} salePrice={item.salePrice} was={tx.was} now={tx.now} />
                </span>
              )}
              <Link
                href={`${base}/pricing?service=${encodeURIComponent(item.label)}`}
                className="shrink-0 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
              >
                {tx.select}
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-6 text-center">
          <Link href={`${base}/pricing`} className="font-semibold text-indigo-700 hover:underline">
            {tx.seeAllServices}
          </Link>
        </div>
      </div>
    </section>
  );
}
