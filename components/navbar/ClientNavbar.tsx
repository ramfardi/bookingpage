"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { getCustomerConfigFromHost } from "@/app/lib/getCustomer";
import { clientLanguage, pick, type ClientLanguage } from "@/app/lib/i18n";
import { home } from "@/app/lib/i18n/text/home";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { shopActive } from "@/app/lib/shop";

export default function ClientNavbar({
  isPaid,
  initialCustomer = null,
}: {
  isPaid?: boolean;
  // From the server (app/layout.tsx), so the logo, name and links are
  // in the first HTML. The browser lookup below still runs, for
  // /site/{id} previews.
  initialCustomer?: CustomerConfig | null;
}) {
  const [open, setOpen] = useState(false);

  const pathname = usePathname();
  const searchParams = useSearchParams();


  // 🔑 Explicit mode handling
  const mode = searchParams.get("mode");

  // Route type detection
  const isSiteRoute = pathname.startsWith("/site/");
  const isPreview = isSiteRoute && mode === "preview";

  const siteId = isSiteRoute ? pathname.split("/")[2] : null;

  // Base path:
  // - preview/admin → /site/{siteId}
  // - public subdomain → ""
  const base = isSiteRoute && siteId ? `/site/${siteId}` : "";

  // 🔐 Payment bar ONLY in preview AND explicitly unpaid
  const showPaymentBanner = false;

  // Booking logic
  const [customerKey, setCustomerKey] = useState<string | null>(null);
  // Pet grooming sites call the portfolio "Gallery".
  // From the server's customer, so a pet site shows "Book now", "Services"
  // and "Gallery" in the first HTML (not "Book appointment" until the
  // browser lookup below finishes).
  const [isPetSite, setIsPetSite] = useState(() => initialCustomer?.templateId === "pet");
  // Pet grooming Pro: "Shop" in the menu when the shop is open.
  const [hasShop, setHasShop] = useState(() => shopActive(initialCustomer));
  // Pet grooming sites can show clients another language (English otherwise).
  const [lang, setLang] = useState<ClientLanguage>(() => clientLanguage(initialCustomer));
  const tx = pick(home, lang);
  const galleryLabel = isPetSite ? tx.navGallery : "Portfolio";
  // Pet grooming: the price list is the "Services" page, and bookings start there.
  const pricingLabel = isPetSite ? tx.navServices : "Pricing";
  const [bookingLink, setBookingLink] = useState<string | null>(
    initialCustomer?.booking?.bookingLink || null
  );
  const [isExternalBooking, setIsExternalBooking] = useState(
    !!initialCustomer?.booking?.is_external
  );

  const [clientLogoUrl, setClientLogoUrl] = useState<string | null>(
    initialCustomer?.branding?.logoUrl || null
  );
  const [clientBusinessName, setClientBusinessName] = useState(
    initialCustomer?.businessName || ""
  );

  useEffect(() => {
    async function load() {
      const hostname = window.location.hostname;

      const result = await getCustomerConfigFromHost(hostname);

      setCustomerKey(result.key);

		if (result.mode === "client") {
		  const customer = result.config as CustomerConfig;

		  setIsExternalBooking(!!customer.booking?.is_external);
		  setBookingLink(customer.booking?.bookingLink || null);

		  setClientLogoUrl(customer.branding?.logoUrl || null);
		  setClientBusinessName(customer.businessName || "");
		  setIsPetSite(customer.templateId === "pet");
		  setLang(clientLanguage(customer));
		  setHasShop(shopActive(customer));
		}
    }

    load();
  }, []);

  // A real link (crawlable, opens in a new tab on middle-click):
  // the business's external booking page, or this site's /booking.
  const bookingHref =
    isExternalBooking && bookingLink ? bookingLink : isPetSite ? `${base}/pricing` : `${base}/booking`;

  return (
    <>
      {/* 🔔 PAYMENT BANNER */}
      {showPaymentBanner && (
        <div data-site-nav className="fixed top-0 start-0 end-0 z-[60] bg-indigo-600 text-white">
          <div className="max-w-7xl mx-auto px-4 py-2 flex items-center justify-between text-sm">
            <span>
              You’re viewing a preview site. Secure your domain to go live.
            </span>

            <Link
              href={`${base}/checkout`}
              className="bg-white text-indigo-600 px-4 py-1.5 rounded-md font-semibold hover:bg-gray-100 transition"
            >
              Buy now & secure domain
            </Link>
          </div>
        </div>
      )}

      {/* NAVBAR */}
      <nav
        data-site-nav
        className={`fixed start-0 end-0 z-[9999] bg-white/90 backdrop-blur border-b ${
          showPaymentBanner ? "top-10" : "top-0"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
		{/* Logo / Brand */}
		<div className="flex items-center min-w-0">
		{clientLogoUrl ? (
		  <Link href={base || "/"} className="flex items-center gap-3 min-w-0">
			<div className="shrink-0 rounded-xl bg-white/70 p-1.5 border border-gray-200 shadow-sm">
			  <img
				src={clientLogoUrl}
				alt={
				  clientBusinessName
					? tx.logoAlt(clientBusinessName)
					: "Business logo"
				}
				className="h-8 sm:h-9 w-auto max-w-[140px] sm:max-w-[200px] object-contain rounded-lg"
			  />
			</div>
			{/* Business name next to the logo */}
			{clientBusinessName && (
			  <span className="truncate text-base sm:text-xl font-extrabold text-gray-900 max-w-[170px] sm:max-w-[280px] md:max-w-[220px] lg:max-w-[280px]">
				{clientBusinessName}
			  </span>
			)}
		  </Link>
		) : clientBusinessName ? (
			<Link
			  href={base || "/"}
			  className="text-lg sm:text-xl font-extrabold text-gray-900 truncate max-w-[180px] sm:max-w-[260px]"
			>
			  {clientBusinessName}
			</Link>
		  ) : (
			<Link
			  href={base || "/"}
			  className="text-xl font-extrabold text-gray-900 shrink-0"
			>
			  Simple<span className="text-indigo-600">BookMe</span>
			</Link>
		  )}

		  {isPreview && (
			<span className="hidden sm:inline-flex ms-3 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-600 border border-indigo-100">
			  Preview by SimpleBookMe
			</span>
		  )}
		</div>

          {/* Desktop menu */}
          <div className="hidden md:flex shrink-0 items-center gap-5 lg:gap-8 whitespace-nowrap">
            <Link
              href={bookingHref}
              className="shrink-0 whitespace-nowrap bg-indigo-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition"
            >
              {isPetSite ? tx.bookNow : "Book appointment"}
            </Link>

            <Link
              href={`${base}/pricing`}
              className="py-3 text-base font-medium"
            >
              {pricingLabel}
            </Link>

            <Link
              href={`${base}/about`}
              className="py-3 text-base font-medium"
            >
              {tx.navAbout}
            </Link>
			
			<Link
		  href={`${base}/gallery`}
		  className="py-3 text-base font-medium"
		>
		  {galleryLabel}
		</Link>
		{hasShop && (
		  <Link href={`${base}/shop`} className="py-3 text-base font-medium">
		    {tx.navShop}
		  </Link>
		)}
		
		<Link
		  href={`${base}/schedule`}
		  className="py-3 text-base font-medium"
		>
		  {tx.navSchedule}
		</Link>
          </div>

          {/* Mobile menu button */}
          <button
            className="md:hidden flex items-center justify-center w-10 h-10 rounded-lg border"
            onClick={() => setOpen(!open)}
            aria-label={tx.toggleMenu}
          >
            <span className="text-xl">☰</span>
          </button>
        </div>

        {/* Mobile dropdown */}
        {open && (
          <div className="md:hidden absolute top-full start-0 end-0 bg-white border-t shadow-lg px-4 py-4 flex flex-col gap-4">
            <Link
              href={`${base}/about`}
              className="py-3 text-base font-medium"
              onClick={() => setOpen(false)}
            >
              {tx.navAbout}
            </Link>
			
			<Link
			  href={`${base}/gallery`}
			  className="py-3 text-base font-medium"
			  onClick={() => setOpen(false)}
			>
			  {galleryLabel}
			</Link>
			{hasShop && (
			  <Link href={`${base}/shop`} className="py-3 text-base font-medium" onClick={() => setOpen(false)}>
			    {tx.navShop}
			  </Link>
			)}
			
			<Link
		  href={`${base}/schedule`}
		  className="py-3 text-base font-medium"
		  onClick={() => setOpen(false)}
		>
		  {tx.navSchedule}
		</Link>

            <Link
              href={`${base}/pricing`}
              className="py-3 text-base font-medium"
              onClick={() => setOpen(false)}
            >
              {pricingLabel}
            </Link>

            <Link
              href={bookingHref}
              onClick={() => setOpen(false)}
              className="py-3 text-base font-medium text-center bg-indigo-600 text-white rounded-lg"
            >
              {isPetSite ? tx.bookNow : "Book appointment"}
            </Link>

            {/* Upsell only in PREVIEW */}
            {isPreview && isPaid === false && (
              <Link
                href={`${base}/checkout`}
                className="py-3 text-base font-semibold text-center border border-indigo-600 text-indigo-600 rounded-lg"
                onClick={() => setOpen(false)}
              >
                Buy now & go live
              </Link>
            )}
          </div>
        )}
      </nav>
    </>
  );
}