"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";

const GOOGLE_ADS_ID = "AW-17894933160";

/*
 * Privacy: never load the Google Ads tag on private pages.
 * gtag('config') reports the full page URL to Google, and these URLs
 * contain private keys (edit ?token=..., activation tokens, the editor's
 * site ID). Business owners are the only visitors here, so Ads loses
 * nothing: conversions are on /setup and /success, which keep the tag.
 *
 * Keep in sync with the private routes in next.config.mjs headers().
 */
const PRIVATE_ROUTES: RegExp[] = [
  /^\/site(\/|$)/, // editor + preview
  /^\/(availability|pricing_page|cleaning\/quote-gen)\/[^/]+\/edit\/?$/, // edit links
  /^\/activate(\/|$)/,
  /^\/product-activation(\/|$)/,
  /^\/pet-profile(\/|$)/, // a client's pet profile (private data)
  /^\/today(\/|$)/, // the groomer's day, saved offline (private data)
  /^\/my-day(\/|$)/, // a team groomer's private day (the key is in the URL)
  /^\/admin(\/|$)/, // SimpleBookMe's own reports (the key is in the URL)
];

/*
 * Google Ads conversion for "created a booking site" (the sign-up).
 * Set NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_LABEL to the label from Google Ads
 * (Goals > Conversions > the action > Tag setup: send_to "AW-.../LABEL").
 * Does nothing until the label is set or if the tag is blocked.
 */
export function trackSignupConversion(): void {
  const label = process.env.NEXT_PUBLIC_GOOGLE_ADS_SIGNUP_LABEL;
  if (!label || typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  gtag?.("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${label}` });
}

/*
 * Google Ads conversion for "Avísame cuando esté en español" on the Spanish
 * pet grooming pages. Set NEXT_PUBLIC_GOOGLE_ADS_ES_INTEREST_LABEL to that
 * conversion's label. Does nothing until it's set.
 */
export function trackEsInterestConversion(): void {
  const label = process.env.NEXT_PUBLIC_GOOGLE_ADS_ES_INTEREST_LABEL;
  if (!label || typeof window === "undefined") return;
  const gtag = (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag;
  gtag?.("event", "conversion", { send_to: `${GOOGLE_ADS_ID}/${label}` });
}

export function isPrivateRoute(pathname: string): boolean {
  return PRIVATE_ROUTES.some((route) => route.test(pathname));
}

export default function GoogleAdsTag() {
  const pathname = usePathname() || "/";

  if (isPrivateRoute(pathname)) {
    return null;
  }

  return (
    <>
      <Script
        id="google-ads-loader"
        src={`https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`}
        strategy="afterInteractive"
      />
      <Script id="google-ads-config" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){ dataLayer.push(arguments); }
          gtag('js', new Date());
          gtag('config', '${GOOGLE_ADS_ID}');
        `}
      </Script>
    </>
  );
}
