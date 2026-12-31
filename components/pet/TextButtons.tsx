"use client";
import { useT } from "@/components/OwnerLanguage";

import { useState } from "react";

import { formatPhone, messageLink } from "@/app/lib/phone";
import { timeText, type ClientLanguage } from "@/app/lib/i18n";
import { quickTexts } from "@/app/lib/i18n/text/quickTexts";
import { useMessaging } from "./MessagingContext";

/*
 * "💬 Text" for a client: opens the groomer's own messaging app (or
 * WhatsApp, if the site uses it) with a ready-written message in the site's
 * client language (on my way, running late, reminder, done...).
 * Free, no SMS provider: it's the groomer's phone and number, so replies
 * come straight back to them.
 */

type Kind = "on_way" | "late" | "reminder" | "done" | "custom";

function displayTime(time?: string | null) {
  if (!time) return "";
  const [h, m] = time.split(":").map(Number);
  if (!Number.isFinite(h)) return time;
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

export function textMessage(
  kind: Kind,
  v: { business: string; clientName?: string | null; petName?: string | null; time?: string | null; minutes?: number },
  lang: ClientLanguage = "en"
) {
  if (lang !== "en") {
    return quickTexts[lang][kind]({
      business: v.business,
      first: v.clientName?.trim().split(" ")[0] ?? "",
      pet: v.petName?.trim() ?? "",
      time: v.time ? timeText(v.time, lang) : "",
      minutes: v.minutes ?? 15,
    });
  }
  const hi = v.clientName?.trim() ? `Hi ${v.clientName.trim().split(" ")[0]}` : "Hi";
  const pet = v.petName?.trim();
  const sign = `– ${v.business}`;
  switch (kind) {
    case "on_way":
      return `${hi}, it's ${v.business}. I'm on my way${pet ? ` for ${pet}` : ""} and should be there in about ${v.minutes ?? 15} minutes 🐾`;
    case "late":
      return `${hi}, it's ${v.business}. I'm running about ${v.minutes ?? 15} minutes late, sorry! I'll be there as soon as I can. ${sign}`;
    case "reminder":
      return `${hi}, a reminder of ${pet ? `${pet}'s` : "your"} grooming appointment${v.time ? ` at ${displayTime(v.time)}` : ""}. Reply here if you need to change it. ${sign}`;
    case "done":
      return `${hi}, ${pet ? `${pet} is` : "your pet is"} all done and looking great! 🐾 ${sign}`;
    default:
      return `${hi}, it's ${v.business}. `;
  }
}

const OPTIONS: { kind: Kind; label: string }[] = [
  { kind: "on_way", label: "🚐 On my way" },
  { kind: "late", label: "⏱ Running late" },
  { kind: "reminder", label: "📅 Reminder" },
  { kind: "done", label: "✅ All done" },
  { kind: "custom", label: "✏️ Write my own" },
];

export default function TextButtons({
  phone,
  business,
  clientName,
  petName,
  time,
  defaultMinutes,
  compact = false,
}: {
  phone?: string | null;
  business: string;
  clientName?: string | null;
  petName?: string | null;
  time?: string | null;
  defaultMinutes?: number | null;
  compact?: boolean;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const { lang, whatsapp, callingCode } = useMessaging();
  if (!phone) return null;

  const ios = typeof navigator !== "undefined" && /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  const minutes = defaultMinutes && defaultMinutes > 0 ? Math.round(defaultMinutes / 5) * 5 || 5 : 15;

  return (
    <div className={compact ? "mt-2" : "mt-3"}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1 rounded-lg border border-sky-500 px-3 py-1.5 text-sm font-semibold text-sky-800 hover:bg-sky-50"
      >
        💬 {whatsapp ? "WhatsApp" : t("Text")} {formatPhone(phone)}
      </button>
      {open && (
        <div className="mt-2 flex flex-wrap gap-2">
          {OPTIONS.map((o) => (
            <a
              key={o.kind}
              href={messageLink(phone, textMessage(o.kind, { business, clientName, petName, time, minutes }, lang), ios, whatsapp, callingCode)}
              {...(whatsapp ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="rounded-lg bg-sky-50 px-3 py-1.5 text-sm font-medium text-sky-900 ring-1 ring-sky-200 hover:bg-sky-100"
            >
                            {t(o.label)}
            </a>
          ))}
          <p className="w-full text-xs text-gray-500">
            {whatsapp
              ? t("Opens WhatsApp with the message ready to edit and send.") : t("Opens your phone's messages with the text ready to edit and send, from your own number.")}
          </p>
        </div>
      )}
    </div>
  );
}
