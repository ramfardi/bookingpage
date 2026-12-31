"use client";
import { rich, useT } from "@/components/OwnerLanguage";

import { useEffect, useState } from "react";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { clientLanguage } from "@/app/lib/i18n";
import { MARKETING_TOOLS } from "@/app/lib/petTools";
import MarketingStudio from "./MarketingStudio";
import BeforeAfterCarousel from "./tools/BeforeAfterCarousel";
import InstagramSplitter from "@/components/tools/InstagramSplitter";
import GoogleProfileKit from "./GoogleProfileKit";

/*
 * Editor toolbar → Marketing (pet grooming, every plan): full-screen panel,
 * like Clients and Upcoming, with
 *   - Instagram posts (MarketingStudio): sale, open spots, price list;
 *   - Before & after carousel: the free tool (/pet-grooming/before-after-carousel)
 *     with the site's name, logo, link and before / after photos filled in;
 *   - Profile grid: /tools/instagram-grid-maker, fed with a sale / price post
 *     from the post maker ("Turn this into a 9-post profile grid");
 *   - Google profile (Pro): Google Business Profile text to copy, the guide,
 *     review link, messages and QR (GoogleProfileKit);
 *   - More free tools: our other marketing tools that suit groomers.
 */

type Tab = "posts" | "carousel" | "grid" | "google" | "tools";

const TABS: { id: Tab; label: string }[] = [
  { id: "posts", label: "📸 Instagram posts" },
  { id: "carousel", label: "↔️ Before & after" },
  { id: "grid", label: "🔲 Profile grid" },
  { id: "google", label: "🔎 Google profile" },
  { id: "tools", label: "🧰 More free tools" },
];

// Tools that help a groomer get found and booked (app/lib/petTools.ts).
const EXTRA_TOOLS = ["/google_review_qr", "/tools/business-card", "/flyer", "/instagram_setup", "/qr-code-generator"];

export default function MarketingPanel({
  siteId,
  customer,
  hasPro,
  onClose,
  onUpgrade,
  onReviewLinkChange,
}: {
  siteId: string;
  customer: CustomerConfig;
  hasPro: boolean;
  onClose: () => void;
  onUpgrade?: () => void; // open Billing (Pro features)
  onReviewLinkChange?: (url: string) => void; // Google profile: the review link (editor state)
}) {
  const t = useT();
  const [tab, setTab] = useState<Tab>("posts");
  const [gridSrc, setGridSrc] = useState<string | undefined>(undefined);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const site = customer.subdomain ? `https://${customer.subdomain}.simplebookme.com` : undefined;
  const pairs = (customer.beforeAfter ?? []).filter((p) => p.beforeImage && p.afterImage);
  const tools = EXTRA_TOOLS.map((href) => MARKETING_TOOLS.find((t) => t.href === href)).filter((t) => t !== undefined);

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label={t("Marketing")}>
      <header className="flex items-center justify-between border-b bg-white px-5 py-3">
        <h2 className="text-lg font-semibold">{t("📣 Marketing")}</h2>
        <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50">
          {t("Close")}
        </button>
      </header>

      <nav className="flex gap-2 overflow-x-auto border-b bg-white px-4 py-2" aria-label={t("Marketing tools")}>
        {TABS.map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            aria-current={tab === tb.id ? "page" : undefined}
            className={`whitespace-nowrap rounded-xl border px-3 py-2 text-sm font-semibold ${
              tab === tb.id ? "border-indigo-600 bg-indigo-50 text-indigo-800" : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            }`}
          >
                        {t(tb.label)}
          </button>
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-2xl">
          {tab === "posts" && (
            <>
              <MarketingStudio
                siteId={siteId}
                customer={customer}
                hasPro={hasPro}
                onMakeGrid={(src) => {
                  setGridSrc(src);
                  setTab("grid");
                }}
              />
              <p className="text-center text-xs text-gray-500">
                {t("Open spots come from your saved schedule and bookings. Changed your hours? Save first, then tap Refresh.")}
              </p>
            </>
          )}

          {tab === "carousel" && (
            <>
              <p className="mb-4 text-sm text-gray-600">
                {t("Turn a before and after photo into Instagram slides: as followers swipe, a slider line moves across the groom.")}
                {pairs.length > 0 ? " " + t("Start from one of the pairs on your website, or upload new photos.") : ""}
              </p>
              <BeforeAfterCarousel
                brandName={customer.businessName ?? ""}
                logoUrl={customer.branding?.logoUrl}
                bookingUrl={site}
                pairs={pairs}
                defaultCredit={!hasPro}
                clientLang={clientLanguage(customer)}
                tone="indigo"
              />
            </>
          )}

          {tab === "grid" && (
            <>
              <p className="mb-4 text-sm text-gray-600">
                {gridSrc
                  ? t("Your post from the Instagram posts tab, ready to cut into 9 posts. Change it there and tap “Turn this into a 9-post profile grid” again, or choose another picture.") : t("Make one big picture across your profile, great for a sale or a grand opening. Tip: design a sale in Instagram posts, then tap “Turn this into a 9-post profile grid”.")}
              </p>
              <InstagramSplitter initialSrc={gridSrc} />
            </>
          )}

          {tab === "google" && (
            <GoogleProfileKit customer={customer} hasPro={hasPro} onUpgrade={onUpgrade} onReviewLinkChange={onReviewLinkChange} />
          )}

          {tab === "tools" && (
            <>
              <p className="mb-4 text-sm text-gray-600">{t("More free tools to get found and booked. They open in a new tab.")}</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {tools.map((t) => (
                  <a
                    key={t.href}
                    href={t.href}
                    target="_blank"
                    rel="noopener"
                    className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4 transition hover:border-indigo-300"
                  >
                    <span className="text-2xl" aria-hidden="true">
                      {t.emoji}
                    </span>
                    <span>
                      <span className="font-semibold text-gray-900">{t.title} ↗</span>
                      <span className="mt-0.5 block text-sm text-gray-600">{t.description}</span>
                    </span>
                  </a>
                ))}
              </div>
              {site && (
                <p className="mt-4 rounded-xl bg-indigo-50 p-3 text-sm text-indigo-900">
                  {rich(t("Tip: for QR codes and business cards, use your booking link: **{site}**", { site }))}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
