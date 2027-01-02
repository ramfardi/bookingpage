"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { CustomerConfig, PricingItem } from "@/app/lib/customerConfig";
import { clientLanguage, pick } from "@/app/lib/i18n";
import { services as servicesText } from "@/app/lib/i18n/text/services";
import { home } from "@/app/lib/i18n/text/home";
import { formatDuration, getServiceDuration } from "@/app/lib/bookingSlots";
import { servicePrice, currencySymbol, salePercent, salePriceText } from "@/app/lib/servicePrice";
import PriceTag from "@/components/pet/PriceTag";
import ShopGrid, { SHOP_STORE } from "@/components/pet/ShopGrid";
import { SERVICES_STORE, removedKeys, unnoteRemoved } from "@/app/lib/bookingSelection";
import { linesCount, linesTotal, parseSelection, selectionParam, shopActive, shopLines } from "@/app/lib/shop";
import { joinCombo, selectedFromParam, isPackage, isBuiltInServiceIcon } from "@/app/lib/serviceCombo";
import { bookableGroomers, itemBookable } from "@/app/lib/staff";

/*
 * Pet grooming "Services" page: every service (and package) as a card
 * with an Add button. Clients add any number of them; a large Book now
 * bar shows the total time and price and opens the booking page with
 * just those services (the booking page has no service drop-down).
 * Every plan, Basic included.
 */

export type MenuItem = {
  label: string;
  description: string;
  price: string;
  minutes: number;
  includes: string[];
  imageUrl: string;
  // Pro sale: the percent off and the sale price ("" = no sale).
  salePercent: number;
  salePrice: string;
};

/* The price list, whichever format the site was saved in. */
export function menuItems(config: CustomerConfig): MenuItem[] {
  const pricing = config.pricing;
  const raw: PricingItem[] = pricing?.items?.length
    ? pricing.items
    : pricing?.rows?.length
    ? pricing.rows.map((r) => ({ label: r.name, description: r.includes, price: r.price, durationMinutes: r.durationMinutes }))
    : (config.services ?? []).map((s) => ({ label: s }));
  // "Full groom with Maxime": only while that groomer can be booked.
  const groomers = bookableGroomers(config, config.entitlements?.staffSeats);
  return raw
    .filter((i) => i.label?.trim() && itemBookable(i, groomers))
    .map((i) => {
      const price = i.price?.trim() ?? "";
      const sale = salePercent(config, i);
      return {
        label: i.label.trim(),
        description: i.description?.trim() ?? "",
        price,
        minutes: getServiceDuration(config, i.label),
        includes: i.includes ?? [],
        imageUrl: i.imageUrl?.trim() ?? "",
        salePercent: sale,
        salePrice: sale ? salePriceText(price, sale) : "",
      };
    });
}

const STORE = SERVICES_STORE;

export function bookingUrl(services: string[], items = "") {
  return `/booking?service=${encodeURIComponent(joinCombo(services))}${items ? `&items=${encodeURIComponent(items)}` : ""}`;
}

export default function ServicesMenu({ customer }: { customer: CustomerConfig }) {
  const router = useRouter();
  const tx = pick(servicesText, customer);
  const items = useMemo(() => menuItems(customer), [customer]);
  const [selected, setSelected] = useState<string[]>([]);
  // Shop (Pro, optional): items to bring to the visit.
  const shopOn = shopActive(customer);
  const [shopSel, setShopSel] = useState<Record<string, number>>({});
  const [shopOpen, setShopOpen] = useState(false);
  useEffect(() => {
    if (!shopOn) return;
    const fromUrl = new URLSearchParams(window.location.search).get("items");
    let raw = fromUrl;
    if (raw === null) {
      try {
        raw = sessionStorage.getItem(SHOP_STORE);
      } catch {
        // storage blocked
      }
    }
    const sel = parseSelection(raw);
    // Removed on the booking page: stays removed (also via the back button).
    for (const id of removedKeys("items")) delete sel[id];
    setShopSel(sel);
  }, [shopOn]);
  useEffect(() => {
    try {
      sessionStorage.setItem(SHOP_STORE, selectionParam(shopSel));
    } catch {
      // storage blocked
    }
    unnoteRemoved("items", Object.keys(shopSel));
  }, [shopSel]);
  const lines = shopLines(customer, shopSel);
  const itemsTotal = linesTotal(lines);
  const itemsCount = linesCount(lines);

  // Start with the services in the link (?service=...), else the last choice.
  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get("service");
    let start = selectedFromParam(customer, fromUrl);
    if (!fromUrl) {
      try {
        start = selectedFromParam(customer, sessionStorage.getItem(STORE));
      } catch {
        // storage blocked
      }
    }
    const removed = removedKeys("services");
    setSelected(start.filter((l) => !removed.has(l)));
  }, [customer]);

  useEffect(() => {
    try {
      sessionStorage.setItem(STORE, joinCombo(selected));
    } catch {
      // storage blocked
    }
    unnoteRemoved("services", selected);
  }, [selected]);

  const toggle = (label: string) =>
    setSelected((cur) => (cur.includes(label) ? cur.filter((l) => l !== label) : [...cur, label]));

  const combo = joinCombo(selected);
  const totalMinutes = selected.length ? getServiceDuration(customer, combo) : 0;
  const total = servicePrice(customer, combo);
  const sym = currencySymbol(customer);

  function bookNow() {
    if (!selected.length) return;
    if (customer.booking?.is_external && customer.booking.bookingLink) {
      window.location.href = customer.booking.bookingLink;
      return;
    }
    router.push(bookingUrl(selected, selectionParam(shopSel)));
  }

  const packages = items.filter((i) => isPackage(i));
  const services = items.filter((i) => !isPackage(i));
  // Service photos are Pro (hidden again if the plan changes).
  const proPhotos = !customer.entitlements || customer.entitlements.tier === "pro";
  const showPhoto = (item: MenuItem) => Boolean(item.imageUrl) && (proPhotos || isBuiltInServiceIcon(item.imageUrl));
  const title = customer.pricing?.title && customer.pricing.title !== "Pricing" ? customer.pricing.title : tx.title;

  const card = (item: MenuItem) => {
    const on = selected.includes(item.label);
    // Packages: what the services would cost one by one.
    const separately = item.includes.length ? servicePrice(customer, joinCombo(item.includes)).amount : null;
    const own = servicePrice(customer, item.label).amount;
    const saving = separately !== null && own !== null && separately - own >= 1 ? Math.round(separately - own) : 0;

    return (
      <article
        key={item.label}
        className={`relative flex flex-col rounded-3xl border bg-white p-6 shadow-sm transition sm:aspect-square ${
          on ? "border-indigo-500 ring-2 ring-indigo-500" : "border-gray-200 hover:shadow-md"
        }`}
      >
        {(item.includes.length > 0 || item.salePercent > 0) && (
          <div className="mb-3 flex flex-wrap gap-2">
            {item.includes.length > 0 && (
              <span className="inline-flex w-fit rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-amber-800">
                {tx.packageBadge(saving ? `${sym}${saving}` : "")}
              </span>
            )}
            {item.salePercent > 0 && (
              <span className="inline-flex w-fit rounded-full bg-rose-100 px-3 py-1 text-xs font-bold uppercase tracking-wide text-rose-700">
                {tx.percentOff(item.salePercent)}
              </span>
            )}
          </div>
        )}
        <h2 className="text-xl font-bold text-gray-900">{item.label}</h2>
        {showPhoto(item) && (
          <img
            src={item.imageUrl}
            alt={item.label}
            loading="lazy"
            className="mx-auto mt-4 h-24 w-24 shrink-0 rounded-2xl object-cover shadow-sm ring-1 ring-black/5"
          />
        )}
        {item.description && (
          <p className={`mt-3 leading-7 text-gray-600 ${showPhoto(item) ? "line-clamp-3" : "line-clamp-5"}`}>{item.description}</p>
        )}
        {item.includes.length > 0 && (
          <p className="mt-3 text-sm text-gray-500">
            <span className="font-semibold text-gray-700">{tx.includes}</span> {item.includes.join(" · ")}
          </p>
        )}

        <div className="mt-auto flex items-end justify-between gap-3 pt-5">
          <div>
            <p className="text-sm text-gray-500">⏱ {formatDuration(item.minutes, clientLanguage(customer))}</p>
            {item.price && (
              <p className="mt-1">
                <PriceTag price={item.price} salePrice={item.salePrice} large was={pick(home, customer).was} now={pick(home, customer).now} />
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => toggle(item.label)}
            aria-pressed={on}
            aria-label={on ? tx.removeAria(item.label) : tx.addAria(item.label)}
            className={`flex h-14 min-w-14 shrink-0 items-center justify-center gap-1 rounded-2xl px-4 text-lg font-bold transition ${
              on ? "bg-gray-900 text-white hover:bg-gray-700" : "bg-indigo-600 text-white hover:bg-indigo-700"
            }`}
          >
            <span className="text-2xl leading-none">{on ? "−" : "+"}</span>
            <span className="text-base">{on ? tx.remove : tx.add}</span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 px-5 pb-24 pt-24 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="text-center">
          <h1 className="text-4xl font-extrabold tracking-tight text-gray-950 sm:text-5xl">{title}</h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-gray-600">
            {customer.pricing?.subtitle || tx.subtitle}
          </p>
        </div>

        {/* Shop: add products to bring to the visit */}
        {shopOn && (
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={() => setShopOpen(true)}
              className="inline-flex items-center gap-2 rounded-2xl border-2 border-indigo-200 bg-white px-5 py-3 font-semibold text-indigo-700 shadow-sm transition hover:border-indigo-400 hover:bg-indigo-50"
            >
              <span aria-hidden="true">🛍</span> {tx.addItems}
              {itemsCount > 0 && (
                <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
                  {itemsCount} · {sym}{Number.isInteger(itemsTotal) ? itemsTotal : itemsTotal.toFixed(2)}
                </span>
              )}
            </button>
          </div>
        )}

        {/* Book now: appears as soon as something is added */}
        {selected.length > 0 && (
          <div className="sticky top-20 z-30 mt-8">
            <button
              type="button"
              onClick={bookNow}
              className="flex w-full flex-col items-center justify-between gap-1 rounded-3xl bg-indigo-600 px-6 py-5 text-white shadow-xl transition hover:bg-indigo-700 sm:flex-row sm:px-8 sm:py-6"
            >
              <span className="text-start text-sm sm:text-base">
                <span className="font-semibold">
                  {tx.serviceCount(selected.length)}
                </span>
                {" · "}
                {formatDuration(totalMinutes, clientLanguage(customer))}
                {total.amount !== null
                  ? ` · ${total.approximate ? tx.from : ""}${sym}${(() => {
                      const n = Math.round((total.amount + itemsTotal) * 100) / 100;
                      return Number.isInteger(n) ? n : n.toFixed(2);
                    })()}`
                  : total.text
                    ? ` · ${total.text}`
                    : ""}
                <span className="block max-w-xl truncate text-indigo-100">
                  {selected.join(", ")}
                  {itemsCount > 0 ? ` + ${tx.itemCount(itemsCount)}` : ""}
                </span>
              </span>
              <span className="text-2xl font-extrabold sm:text-3xl">{tx.bookNow}</span>
            </button>
          </div>
        )}

        {packages.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 text-2xl font-bold text-gray-900">{tx.packages}</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{packages.map(card)}</div>
          </section>
        )}

        {services.length > 0 ? (
          <section className="mt-10">
            {packages.length > 0 && <h2 className="mb-4 text-2xl font-bold text-gray-900">{tx.services}</h2>}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{services.map(card)}</div>
          </section>
        ) : (
          !packages.length && (
            <p className="mt-12 text-center text-gray-500">
              {tx.noServices}
            </p>
          )
        )}
      </div>
      {shopOpen && (
        <div className="fixed inset-0 z-[10000] flex items-end justify-center bg-black/40 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={tx.addItems}>
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-t-3xl bg-gray-50 shadow-2xl sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3 border-b bg-white px-5 py-4 sm:rounded-t-3xl">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{customer.shop?.title?.trim() || tx.addItems}</h2>
                <p className="text-sm text-gray-600">
                  {customer.shop?.intro?.trim() || tx.shopIntro}
                </p>
              </div>
              <button type="button" aria-label={tx.close} onClick={() => setShopOpen(false)} className="text-2xl leading-none text-gray-400 hover:text-gray-700">
                ×
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <ShopGrid customer={customer} selection={shopSel} onChange={setShopSel} />
            </div>
            <div className="flex items-center justify-between gap-3 border-t bg-white px-5 py-4 sm:rounded-b-3xl">
              <p className="text-sm text-gray-700">
                {itemsCount
                  ? `${tx.itemCount(itemsCount)} · ${sym}${Number.isInteger(itemsTotal) ? itemsTotal : itemsTotal.toFixed(2)}`
                  : tx.noItems}
              </p>
              <button
                type="button"
                onClick={() => setShopOpen(false)}
                className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
              >
                {itemsCount ? tx.addToBooking : tx.done}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
