"use client";

import CanadaFlag from "@/components/CanadaFlag";
import ProPlusRequestButton from "@/components/billing/ProPlusRequestButton";
import { useState } from "react";

import { FREE_BOOKINGS, PET_PLANS, TRIAL_DAYS, formatPlanPrice } from "@/app/lib/petPlans";
import { rich, useT } from "@/components/OwnerLanguage";

/*
 * Shown right after setup creates a website. Two actions only: visit
 * the website and edit it. The private edit link is never printed: it
 * sits behind the Edit button and in the welcome email.
 */
export default function SiteReady({
  businessName,
  publicUrl,
  editUrl,
  ownerEmail,
  pet,
  proPlus = null,
}: {
  businessName: string;
  publicUrl: string;
  editUrl: string;
  ownerEmail: string;
  pet: boolean;
  proPlus?: { siteId: string; editToken: string } | null; // came from the Pro Plus card
}) {
  const [copied, setCopied] = useState(false);
  const t = useT();
  const host = publicUrl.replace(/^https?:\/\//, "");
  const accent = pet
    ? { solid: "bg-teal-700 hover:bg-teal-800", text: "text-teal-700", soft: "bg-teal-50 text-teal-900 border-teal-200", ring: "ring-teal-100" }
    : { solid: "bg-indigo-600 hover:bg-indigo-700", text: "text-indigo-600", soft: "bg-indigo-50 text-indigo-900 border-indigo-200", ring: "ring-indigo-100" };

  const nextSteps = pet
    ? [
        ["Check your services and hours", "Set a price and length for each service (a full groom might be 2 hours) and your weekly hours. Booked times block themselves."],
        ["Make it yours", "Add your logo, a photo of you on the About page, and before-and-after photos in the Gallery."],
        ["Do a test booking", "Book with another email address, then confirm it from the email you receive, just like a real client."],
        ["Share your link", "Put it in your Instagram bio, on your van, your Facebook page and your Google Business Profile."],
      ]
    : [
        ["Check your services and hours", "Set prices, how long each service takes and your weekly hours, so clients only see times you're free."],
        ["Make it yours", "Add your logo, photos and a short About section so clients know who they're booking."],
        ["Do a test booking", "Book with another email address, then confirm it from the email you receive."],
        ["Share your link", "Add it to your Instagram bio, Facebook page and Google Business Profile."],
      ];

  async function copy() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the address is visible to copy by hand.
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:py-20">
      <div className="overflow-hidden rounded-3xl border bg-white shadow-xl">
        {/* Header */}
        <div className="border-b bg-gradient-to-b from-gray-50 to-white px-6 py-10 text-center sm:px-10">
          {pet ? (
            // The dog from the setup score, at its happiest: the site is done (public/images/setup, about 3:2).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src="/images/setup/dog-final.webp"
              alt=""
              width={607}
              height={411}
              className="mx-auto h-auto w-64 rounded-2xl shadow-lg sm:w-80"
            />
          ) : (
            <div className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white shadow ring-8 ${accent.ring}`}>
              <span className={`text-3xl ${accent.text}`} aria-hidden="true">✓</span>
            </div>
          )}
          <p className={`mt-5 text-sm font-semibold uppercase tracking-widest ${accent.text}`}>{t("You're live")}</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            {businessName ? t("{name} is ready for bookings", { name: businessName }) : t("Your website is ready for bookings")}
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-gray-600">
            {t("Clients can now see your services, pick an open time and request an appointment. You'll get an email for every request, and confirm it with one tap.")}
          </p>

          {/* Public address (safe to share) */}
          <div className="mx-auto mt-6 flex max-w-md items-center justify-between gap-2 rounded-xl border bg-white px-4 py-2.5 text-left">
            <div className="min-w-0">
              <p className="text-xs text-gray-500">{t("Your web address")}</p>
              <p className="truncate font-semibold text-gray-900">{host}</p>
            </div>
            <button
              type="button"
              onClick={copy}
              className="shrink-0 rounded-lg border px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              {copied ? t("Copied ✓") : t("Copy")}
            </button>
          </div>

          {/* The two actions */}
          <div className="mx-auto mt-6 grid max-w-md gap-3 sm:grid-cols-2">
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
              className={`rounded-xl px-6 py-3.5 text-center font-semibold text-white shadow transition ${accent.solid}`}
            >
              {t("Visit website")}
            </a>
            <a
              href={editUrl}
              className="rounded-xl border-2 border-gray-900 px-6 py-3.5 text-center font-semibold text-gray-900 transition hover:bg-gray-900 hover:text-white"
            >
              {t("Edit website")}
            </a>
          </div>
        </div>

        <div className="space-y-8 px-6 py-8 sm:px-10">
          {/* Email */}
          <div className="flex gap-4 rounded-2xl border bg-gray-50 p-5">
            <span className="text-2xl" aria-hidden="true">
              ✉️
            </span>
            <div className="text-sm text-gray-700">
              <p className="font-semibold text-gray-900">{t("Check your inbox")}</p>
              <p className="mt-1">
                {rich(t("We sent a welcome email to **{email}**. Keep it: its **Edit my website** button is your private way back into your editor. Booking requests come from **booking@simplebookme.com**, so add it to your contacts.", { email: ownerEmail || t("your email") }))}
              </p>
            </div>
          </div>

          {/* Trial (pet grooming) */}
          {pet && (
            <div className={`rounded-2xl border p-5 text-sm ${accent.soft}`}>
              <p className="font-semibold">{t("Your first {n} grooms are free", { n: FREE_BOOKINGS })}</p>
              <p className="mt-1">
                {rich(t("Every feature is included: client profiles, mobile grooming with travel fees, your route map and more, for your first {n} bookings or {days} days, whichever comes first. No card needed. After that, plans start at {basic}/month (Pro {pro}). Choose one anytime from **Subscription** in your editor.", { n: FREE_BOOKINGS, days: TRIAL_DAYS, basic: formatPlanPrice(PET_PLANS.basic), pro: formatPlanPrice(PET_PLANS.pro) }))}
              </p>
            </div>
          )}

          {/* Pro Plus (came from the Pro Plus card): ask us to switch it on */}
          {pet && proPlus && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 text-sm text-indigo-950">
              <p className="flex items-center gap-2 font-semibold">
                <CanadaFlag className="h-2.5 w-5 rounded-[2px] ring-1 ring-indigo-200" /> {t("Want automatic text reminders? Activate Pro Plus")}
              </p>
              <p className="mt-1">
                {t("Clients who tick \"Text me a reminder\" get a text the day before their groom, sent for you. For grooming businesses in Canada. Tap the button and we'll switch it on for you.")}
              </p>
              <ProPlusRequestButton siteId={proPlus.siteId} editToken={proPlus.editToken} className="mt-3 max-w-xs" />
            </div>
          )}

          {/* Next steps */}
          <div>
            <h2 className="text-lg font-bold text-gray-900">{t("Your next steps")}</h2>
            <ol className="mt-4 space-y-4">
              {nextSteps.map(([title, body], i) => (
                <li key={title} className="flex gap-4">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${accent.solid.split(" ")[0]}`}
                  >
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-gray-900">{t(title)}</p>
                    <p className="text-sm text-gray-600">{t(body)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Included */}
          <div className="grid gap-3 text-sm text-gray-700 sm:grid-cols-3">
            {[
              ["📅", "Automatic emails", "Confirmations, reminders and review requests go out for you."],
              ["📱", "Works on any phone", "Your website looks right on mobile, where most clients book."],
              ["🔒", "Only you can edit", "Your editor is private. Share only your web address with clients."],
            ].map(([icon, title, body]) => (
              <div key={title} className="rounded-xl border p-4">
                <p className="text-xl" aria-hidden="true">
                  {icon}
                </p>
                <p className="mt-1 font-semibold text-gray-900">{t(title)}</p>
                <p className="mt-0.5 text-gray-600">{t(body)}</p>
              </div>
            ))}
          </div>

          <p className="text-center text-sm text-gray-500">
            {t("Questions? Write to")}{" "}
            <a href="mailto:support@simplebookme.com" className={`font-semibold ${accent.text} hover:underline`}>
              support@simplebookme.com
            </a>
            {t(". We read every message.")}
          </p>
        </div>
      </div>
    </div>
  );
}
