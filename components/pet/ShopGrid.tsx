"use client";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { pick } from "@/app/lib/i18n";
import { services } from "@/app/lib/i18n/text/services";
import { MAX_QTY, itemPrice, shopItems } from "@/app/lib/shop";

/*
 * The groomer's products as cards with − / + quantity. Used in the
 * "Add items to your booking" pop-up (Services page) and on the Shop page.
 */

export { SHOP_STORE } from "@/app/lib/bookingSelection";

export default function ShopGrid({
  customer,
  selection,
  onChange,
  showBuy = false,
}: {
  customer: CustomerConfig;
  selection: Record<string, number>;
  onChange: (next: Record<string, number>) => void;
  showBuy?: boolean; // Shop page: "Buy now" with the groomer's own link
}) {
  const tx = pick(services, customer);
  const setQty = (id: string, qty: number) => {
    const next = { ...selection };
    if (qty <= 0) delete next[id];
    else next[id] = Math.min(MAX_QTY, qty);
    onChange(next);
  };

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {shopItems(customer).map((item) => {
        const price = itemPrice(customer, item);
        const qty = selection[item.id] ?? 0;
        return (
          <article
            key={item.id}
            className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition ${qty ? "border-indigo-500 ring-2 ring-indigo-500" : "border-gray-200"}`}
          >
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.imageUrl} alt={item.name} loading="lazy" className="aspect-[4/3] w-full object-cover" />
            ) : (
              <div className="flex aspect-[4/3] w-full items-center justify-center bg-gradient-to-br from-indigo-50 to-purple-50 text-5xl" aria-hidden="true">
                🛍
              </div>
            )}
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-gray-900">{item.name}</h3>
                {price.salePercent > 0 && (
                  <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold uppercase text-rose-700">
                    {tx.percentOff(price.salePercent)}
                  </span>
                )}
              </div>
              {item.description && <p className="mt-1 line-clamp-3 text-sm text-gray-600">{item.description}</p>}
              <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                <p className="text-lg font-bold">
                  {price.originalText && <s className="mr-1.5 text-sm font-medium text-gray-400">{price.originalText}</s>}
                  <span className={price.originalText ? "text-rose-600" : "text-indigo-700"}>{price.text}</span>
                </p>
                {qty ? (
                  <div className="flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 p-1">
                    <button
                      type="button"
                      aria-label={tx.oneLess(item.name)}
                      onClick={() => setQty(item.id, qty - 1)}
                      className="h-8 w-8 rounded-lg bg-white text-lg font-bold text-indigo-700 shadow-sm hover:bg-indigo-100"
                    >
                      −
                    </button>
                    <span className="w-6 text-center font-semibold text-indigo-900">{qty}</span>
                    <button
                      type="button"
                      aria-label={tx.oneMore(item.name)}
                      disabled={qty >= MAX_QTY}
                      onClick={() => setQty(item.id, qty + 1)}
                      className="h-8 w-8 rounded-lg bg-white text-lg font-bold text-indigo-700 shadow-sm hover:bg-indigo-100 disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setQty(item.id, 1)}
                    className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    {tx.addItem}
                  </button>
                )}
              </div>
              {showBuy && item.buyUrl && (
                <a
                  href={item.buyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 text-center text-sm font-semibold text-gray-600 underline underline-offset-2 hover:text-gray-900"
                >
                  {tx.buyOnline}
                </a>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
