"use client";

import type { ReactNode } from "react";
import { FaInstagram, FaTiktok, FaLinkedin, FaPhoneAlt, FaEnvelope, FaMapMarkerAlt } from "react-icons/fa";
import { FaXTwitter } from "react-icons/fa6";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import SectionTitle from "@/components/pet/SectionTitle";
import { pick } from "@/app/lib/i18n";
import { home } from "@/app/lib/i18n/text/home";

/*
 * Pet grooming homepage: contact details and social links in one clean
 * section. The map and street address only show when the owner hasn't
 * chosen "Don't show my address" (then only the city / area shows).
 */

const httpUrl = (v?: string) => {
  const s = v?.trim();
  if (!s) return null;
  return /^https?:\/\//i.test(s) ? s : `https://${s}`;
};

function Item({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span aria-hidden="true" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-base text-indigo-600">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">{label}</p>
        <div className="mt-0.5 break-words text-gray-900">{children}</div>
      </div>
    </div>
  );
}

/* Something to show (contact details or social links). */
export function hasContact(customer: CustomerConfig): boolean {
  const c = customer.contact ?? {};
  const s = customer.socialLinks ?? {};
  return [c.hideAddress ? "" : c.address, c.city, c.province, customer.branding?.servingCity, c.phone, c.email, s.instagram, s.tiktok, s.x, s.linkedin].some((v) => v?.trim());
}

export default function ContactRow({ customer }: { customer: CustomerConfig }) {
  const tx = pick(home, customer);
  const c = customer.contact ?? {};
  const address = c.hideAddress ? "" : c.address?.trim() ?? "";
  const area = [c.city, c.province].map((v) => v?.trim()).filter(Boolean).join(", ") || customer.branding?.servingCity?.trim() || "";
  const phone = c.phone?.trim() ?? "";
  const email = c.email?.trim() ?? "";

  const s = customer.socialLinks ?? {};
  const socials = [
    { url: httpUrl(s.instagram), label: "Instagram", icon: <FaInstagram />, cls: "text-pink-600" },
    { url: httpUrl(s.tiktok), label: "TikTok", icon: <FaTiktok />, cls: "text-black" },
    { url: httpUrl(s.x), label: "X", icon: <FaXTwitter />, cls: "text-black" },
    { url: httpUrl(s.linkedin), label: "LinkedIn", icon: <FaLinkedin />, cls: "text-blue-700" },
  ].filter((x) => x.url);

  if (!address && !area && !phone && !email && !socials.length) return null;

  return (
    <section className="px-5 py-16 sm:px-6 sm:py-20">
      <SectionTitle>{tx.getInTouch}</SectionTitle>
      <div className={`mx-auto mt-10 grid max-w-6xl gap-6 ${address ? "md:grid-cols-2" : "max-w-3xl"}`}>
        <div className="rounded-3xl border bg-white p-6 shadow-sm sm:p-8">
          <div className="grid gap-5 sm:grid-cols-2">
            {phone && (
              <Item icon={<FaPhoneAlt />} label={tx.phone}>
                <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="font-medium text-indigo-700 hover:underline" dir="ltr">
                  {phone}
                </a>
              </Item>
            )}
            {email && (
              <Item icon={<FaEnvelope />} label={tx.email}>
                <a href={`mailto:${email}`} className="font-medium text-indigo-700 hover:underline">
                  {email}
                </a>
              </Item>
            )}
            {(address || area) && (
              <Item icon={<FaMapMarkerAlt />} label={address ? tx.address : tx.area}>
                {address || area}
              </Item>
            )}
          </div>

          {socials.length > 0 && (
            <div className="mt-6 flex flex-wrap items-center gap-2 border-t pt-5">
              <span className="me-1 text-sm font-semibold text-gray-500">{tx.followUs}</span>
              {socials.map((x) => (
                <a
                  key={x.label}
                  href={x.url!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={x.label}
                  title={x.label}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border bg-white text-xl transition hover:bg-gray-100 ${x.cls}`}
                >
                  {x.icon}
                </a>
              ))}
            </div>
          )}
        </div>

        {address && (
          <div className="min-h-[280px] overflow-hidden rounded-3xl border shadow-sm">
            <iframe
              title={tx.businessLocation}
              src={`https://www.google.com/maps?q=${encodeURIComponent(address)}&output=embed`}
              className="h-full min-h-[280px] w-full"
              loading="lazy"
            />
          </div>
        )}
      </div>
    </section>
  );
}
