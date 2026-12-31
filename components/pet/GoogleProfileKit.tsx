"use client";
import { rich, useT } from "@/components/OwnerLanguage";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { clientLanguage } from "@/app/lib/i18n";
import {
  DESCRIPTION_MAX,
  POST_MAX,
  SERVICE_DESCRIPTION_MAX,
  buildGoogleProfileKit,
  looksLikeReviewLink,
  reviewMessages,
} from "@/app/lib/googleProfile";

/*
 * Marketing → Google profile (pet grooming, Pro): every part of a Google
 * Business Profile as ready-to-paste text (app/lib/googleProfile.ts), the
 * free step-by-step guide (/guide/google-business) for making one, and the
 * review tools: how to find the review link, messages and a QR code. The
 * review link is the site's testimonials.googleReviewLink, also used in
 * the after-visit emails and report cards.
 */

const GUIDE = "/guide/google-business";
const GUIDE_STEPS: [string, string][] = [
  ["step-1", "Go to Google Business Profile"],
  ["step-3", "Business name and category"],
  ["step-4", "Location or service area"],
  ["step-5", "Phone number and website"],
  ["step-6", "Verify your business"],
  ["step-7", "Complete your profile"],
];

function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      disabled={!text}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          // Older browsers: select-and-copy fallback.
          const t = document.createElement("textarea");
          t.value = text;
          document.body.appendChild(t);
          t.select();
          document.execCommand("copy");
          t.remove();
        }
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="shrink-0 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-40"
    >
      {done ? t("✓ Copied") : t(label)}
    </button>
  );
}

/* One field of the profile: where it goes, the text, a Copy button. */
function Field({ label, where, text, max, note }: { label: string; where?: string; text: string; max?: number; note?: string }) {
  const t = useT();
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900">{t(label)}</p>
          {where && <p className="text-xs text-gray-500">{t(where)}</p>}
        </div>
        <CopyButton text={text} />
      </div>
      <p className={`mt-2 whitespace-pre-line break-words text-sm ${text ? "text-gray-800" : "italic text-gray-400"}`}>{text || t("Not set on your site yet")}</p>
      {(max || note) && (
        <p className="mt-1 text-xs text-gray-500">
          {max ? t("{n} / {max} characters", { n: text.length, max }) : ""}
          {max && note ? " · " : ""}
                    {note ? t(note) : null}
        </p>
      )}
    </div>
  );
}

function Section({ n, title, intro, children }: { n: number; title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  const t = useT();
  return (
    <section className="space-y-3">
      <div>
        <h3 className="text-base font-bold text-gray-900">
          <span className="mr-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs text-white">{n}</span>
                    {t(title)}
        </h3>
        {intro && <div className="mt-1 text-sm text-gray-600">{typeof intro === "string" ? t(intro) : intro}</div>}
      </div>
      {children}
    </section>
  );
}

export default function GoogleProfileKit({
  customer,
  hasPro,
  onUpgrade,
  onReviewLinkChange,
}: {
  customer: CustomerConfig;
  hasPro: boolean;
  onUpgrade?: () => void;
  onReviewLinkChange?: (url: string) => void; // updates the editor (Save keeps it)
}) {
  const t = useT();
  const kit = buildGoogleProfileKit(customer);
  const savedLink = customer.testimonials?.googleReviewLink?.trim() ?? "";
  const [link, setLink] = useState(savedLink);
  const [qr, setQr] = useState("");
  const validLink = /^https:\/\//i.test(link.trim()) ? link.trim() : "";

  useEffect(() => {
    if (!validLink) return setQr("");
    QRCode.toDataURL(validLink, { width: 600, margin: 2 }).then(setQr).catch(() => setQr(""));
  }, [validLink]);

  const guide = (
    <div className="rounded-2xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900">
      <p className="font-semibold">{t("Don't have a Google Business Profile yet?")}</p>
      <p className="mt-1">
        {t("Follow our free step-by-step guide (about 15 minutes, then Google verifies you). Come back here to copy each part in.")}
      </p>
      <a href={GUIDE} target="_blank" rel="noopener" className="mt-2 inline-block font-semibold underline">
        {t("Open the guide: how to create a Google Business Profile ↗")}
      </a>
      <ul className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2">
        {GUIDE_STEPS.map(([id, title]) => (
          <li key={id}>
            <a href={`${GUIDE}#${id}`} target="_blank" rel="noopener" className="text-teal-800 underline decoration-teal-300 hover:decoration-teal-800">
                            {t(title)}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );

  if (!hasPro) {
    return (
      <div className="space-y-4">
        <div className="rounded-2xl border bg-white p-5 text-center">
          <p className="text-3xl" aria-hidden="true">
            🔎
          </p>
          <h3 className="mt-2 text-lg font-bold">{t("Google profile kit")}</h3>
          <p className="mx-auto mt-1 max-w-md text-sm text-gray-600">
            {t("Every part of your Google Business Profile written for you from your website, ready to copy and paste: description, services, hours, service areas, booking link, posts, plus a review link QR code and messages to get more reviews.")}
          </p>
          <p className="mt-3 inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">{t("Pro feature")}</p>
          {onUpgrade && (
            <div className="mt-4">
              <button type="button" onClick={onUpgrade} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">
                {t("See Pro")}
              </button>
            </div>
          )}
        </div>
        {guide}
      </div>
    );
  }

  const messages = validLink ? reviewMessages(kit.name, validLink, clientLanguage(customer)) : null;
  const hoursText = kit.hours.map((h) => `${h.day}: ${h.text}`).join("\n");
  const serviceText = (s: { name: string; price: string; description: string }) =>
    [s.name, s.price && `Price: ${s.price}`, s.description].filter(Boolean).join("\n");

  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <p className="text-sm text-gray-600">
          {rich(t("Your Google Business Profile is what shows on Google Maps and in “dog grooming near me” searches. It matters more for local clients than anything else online. Everything below is written from your website: copy each part into your profile at **business.google.com** (or search your business name on Google and tap **Edit profile**)."))}
        </p>
        {guide}
        <p className="text-xs text-gray-500">{t("Changed your website? Save it, and this page updates too.")}</p>
      </div>

      <Section n={1} title="Business name and category">
        <Field
          label="Business name"
          where="Edit profile → Business name"
          text={kit.name}
          note="Use your real business name only. Adding words like “dog grooming Vancouver” breaks Google's rules and can get your profile suspended."
        />
        <div className="rounded-xl border border-gray-200 bg-white p-3 text-sm">
          <p className="font-semibold text-gray-900">{t("Categories")}</p>
          <p className="text-xs text-gray-500">{t("Edit profile → Business category. Type the name and pick it from Google's list.")}</p>
          <p className="mt-2">
            {t("Primary:")} <strong>{kit.categories.primary}</strong> <CopyButton text={kit.categories.primary} />
          </p>
          <p className="mt-2 text-gray-700">{t("Additional (only the ones Google offers and that truly fit you):")}</p>
          <ul className="mt-1 list-disc pl-5 text-gray-800">
            {kit.categories.extra.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-gray-500">{t("Your primary category affects which searches you show up in more than anything else you type.")}</p>
        </div>
      </Section>

      <Section n={2} title="Description">
        <Field
          label="From the business"
          where="Edit profile → Description"
          text={kit.description}
          max={DESCRIPTION_MAX}
          note="Google doesn't allow links or phone numbers here, so there are none. Feel free to make it more personal."
        />
      </Section>

      <Section n={3} title="Contact and booking links" intro="The appointment link is the one most groomers miss: it adds a “Book” button to your profile.">
        <Field label="Appointment link" where="Edit profile → Contact → Appointment links" text={kit.bookingUrl ?? ""} />
        <Field label="Website" where="Edit profile → Contact → Website" text={kit.website ?? ""} />
        <Field label="Phone" where="Edit profile → Contact → Phone number" text={kit.phone} />
      </Section>

      <Section
        n={4}
        title={kit.mobile ? t("Service area") : t("Location")}
        intro={
          kit.mobile
            ? "You travel to clients, so Google calls you a service-area business: hide your home address and list the areas you serve instead."
            : "Clients come to you, so show your address. It must match the sign or door clients see."
        }
      >
        {kit.mobile ? (
          <>
            <Field label="Service areas" where="Edit profile → Location → Service area (add each one, up to 20)" text={kit.serviceAreas.join("\n")} />
            <p className="text-xs text-gray-500">{t("Business address: turn off “Show business address to customers” if you work from home.")}</p>
          </>
        ) : (
          <Field label="Business address" where="Edit profile → Location → Business location" text={kit.address} />
        )}
      </Section>

      <Section n={5} title="Hours">
        {kit.hours.length ? (
          <Field label="Opening hours" where="Edit profile → Hours → Opening hours" text={hoursText} note="From your weekly schedule. Add holiday hours in Google before long weekends." />
        ) : (
          <p className="text-sm text-gray-500">{t("Set your weekly schedule in the editor (Schedule) and your hours will show here.")}</p>
        )}
      </Section>

      <Section n={6} title="Services" intro="Edit profile → Services: add each one with its price and description. Copy one at a time.">
        {kit.services.length ? (
          <>
            {kit.services.map((s) => (
              <Field key={s.name} label={s.name} text={serviceText(s)} note={s.description ? t("Description {n} / {max}", { n: s.description.length, max: SERVICE_DESCRIPTION_MAX }) : undefined} />
            ))}
            <div className="flex justify-end">
              <CopyButton text={kit.services.map(serviceText).join("\n\n")} label="Copy all services" />
            </div>
          </>
        ) : (
          <p className="text-sm text-gray-500">{t("Add services and prices to your website first.")}</p>
        )}
      </Section>

      {kit.products.length > 0 && (
        <Section n={7} title="Products" intro="Edit profile → Products: add your best sellers with a photo (you can save the photo from your Shop).">
          {kit.products.map((p) => (
            <Field key={p.name} label={p.name} text={serviceText(p)} />
          ))}
        </Section>
      )}

      <Section n={kit.products.length ? 8 : 7} title="Attributes and photos">
        <Field label="Attributes to turn on (if they're true for you)" where="Edit profile → More" text={kit.attributes.join("\n")} />
        <div className="rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800">
          <p className="font-semibold text-gray-900">{t("Photos to add")}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5">
            <li>{t("Your logo")}{customer.branding?.logoUrl ? ` ${t("(the one on your website)")}` : ""}</li>
            <li>{t(kit.mobile ? "A cover photo: your van, bright and tidy" : "A cover photo: your salon, bright and tidy")}</li>
            <li>{t("5 to 10 before-and-after grooms (add a few new ones every month)")}</li>
            <li>{t("You and your team at work")}</li>
          </ul>
          <p className="mt-1 text-xs text-gray-500">{t("Profiles with real, recent photos get far more clicks than ones without.")}</p>
        </div>
      </Section>

      <Section
        n={kit.products.length ? 9 : 8}
        title="Get more Google reviews"
        intro="Reviews are the biggest reason a groomer shows up first on Google Maps. Ask every client, right after the groom, while they love the result."
      >
        <div className="rounded-xl border border-gray-200 bg-white p-3 text-sm text-gray-800">
          <p className="font-semibold text-gray-900">{t("How to find your review link")}</p>
          <p className="mt-2 font-medium">{t("On a computer")}</p>
          <ol className="list-decimal space-y-0.5 pl-5">
            <li>{t("Sign in to the Google account that manages your business.")}</li>
            <li>{t("Search your business name on Google. Your profile appears with the editing tools.")}</li>
            <li>{rich(t("Click **Ask for reviews** (or **Read reviews → Get more reviews**)."))}</li>
            <li>{rich(t("Click **Copy** next to the link (it looks like g.page/r/…)."))}</li>
          </ol>
          <p className="mt-2 font-medium">{t("On a phone (Google Maps app)")}</p>
          <ol className="list-decimal space-y-0.5 pl-5">
            <li>{rich(t("Open Google Maps and tap your profile picture → **Your Business Profile**."))}</li>
            <li>{rich(t("Tap **Get more reviews** (or **Ask for reviews**)."))}</li>
            <li>{rich(t("Tap **Share** → **Copy**."))}</li>
          </ol>
          <p className="mt-2 text-xs text-gray-500">{t("Only appears once your profile is verified.")}</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-3 text-sm">
          <label className="block font-semibold text-gray-900" htmlFor="gp-review-link">
            {t("Your Google review link")}
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="gp-review-link"
              type="url"
              value={link}
              placeholder="https://g.page/r/..."
              onChange={(e) => {
                setLink(e.target.value);
                onReviewLinkChange?.(e.target.value.trim());
              }}
              className="min-w-0 flex-1 rounded-lg border p-2"
            />
            <CopyButton text={validLink} />
          </div>
          {link && !validLink && <p className="mt-1 text-xs text-red-700">{t("Paste the full link, starting with https://")}</p>}
          {validLink && !looksLikeReviewLink(validLink) && (
            <p className="mt-1 text-xs text-amber-700">{t("This doesn't look like a Google review link. Check it opens your “Write a review” page.")}</p>
          )}
          <p className="mt-1 text-xs text-gray-500">
            {link.trim() !== savedLink ? t("Tap Save in the editor to keep it.") + " " : ""}
            {t("Once saved, it's also added to your after-visit emails and report cards automatically.")}
          </p>
        </div>

        {messages && (
          <>
            <Field label="Text or WhatsApp message" text={messages.text} />
            <Field label="Email" text={`Subject: ${messages.emailSubject}\n\n${messages.emailBody}`} />
            <div className="rounded-xl border border-gray-200 bg-white p-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-gray-900">{t("Review QR code")}</p>
                  <p className="text-xs text-gray-500">{t("Print it for your counter, van window or business card. Clients scan it and land on your review page.")}</p>
                </div>
                {qr && (
                  <a href={qr} download="google-review-qr.png" className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white">
                    {t("Download")}
                  </a>
                )}
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {qr && <img src={qr} alt={t("QR code for your Google review link")} className="mx-auto mt-3 h-44 w-44" />}
              <p className="mt-2 text-xs text-gray-500">
                {t("Want it on a printable card with your logo?")}{" "}
                <a href="/google_review_qr" target="_blank" rel="noopener" className="underline">
                  {t("Open the free review QR tool ↗")}
                </a>
              </p>
            </div>
          </>
        )}
        <p className="text-xs text-gray-500">
          {t("Don't offer discounts or gifts for reviews, and don't ask only happy clients to review: both break Google's rules. Reply to every review, good or bad.")}
        </p>
      </Section>

      {kit.posts.length > 0 && (
        <Section
          n={kit.products.length ? 10 : 9}
          title="Your first Google posts"
          intro="Edit profile → Add update. Posting every week or two shows Google you're active. Add a photo and the button below."
        >
          {kit.posts.map((p) => (
            <Field key={p.title} label={p.title} text={p.text} max={POST_MAX} note={`${t("Button:")} “${p.button}” → ${p.link}`} />
          ))}
          <p className="text-xs text-gray-500">{t("More post ideas: the Instagram posts tab (sale, open spots, price list) works on Google too.")}</p>
        </Section>
      )}
    </div>
  );
}
