"use client";
import { useT } from "@/components/OwnerLanguage";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { PRO_PLUS_TEXTS, proPlusOffered } from "@/app/lib/petPlans";

/*
 * Editor: how clients get text reminders. Switch any time.
 * - One-tap texts from your own phone (free, every plan): the "💬 Text"
 *   buttons in Upcoming, Route and Clients.
 * - Automatic (Pro Plus): a reminder text the day before, sent for you, to
 *   clients who tick "Text me a reminder" when booking.
 * The automatic option only shows once the platform's Twilio account is
 * set up (NEXT_PUBLIC_SMS_REMINDERS=on).
 */

export const smsPlatformOn = () => process.env.NEXT_PUBLIC_SMS_REMINDERS === "on";

const CHECKOUT_HINT = "Upgrade in Subscription to turn it on.";

export default function SmsSettings({
  sms,
  hasProPlus,
  proPlusUntil,
  onChange,
}: {
  sms: CustomerConfig["sms"];
  hasProPlus: boolean; // entitlements.autoTexts
  proPlusUntil?: string | null; // Pro Plus given as a trial, until then
  onChange: (next: NonNullable<CustomerConfig["sms"]>) => void;
}) {
  const t = useT();
  // Nothing to choose until Twilio is set up, and (while Pro Plus isn't
  // offered yet) unless this site already has Pro Plus.
  if (!smsPlatformOn() || (!hasProPlus && !proPlusOffered())) return null;
  const auto = sms?.autoReminders === true && hasProPlus;

  const option = (on: boolean, title: string, text: string, disabled = false) => (
    <label
      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${
        auto === on ? "border-teal-600 bg-teal-50" : "border-gray-200 bg-white"
      } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
    >
      <input
        type="radio"
        name="sms-mode"
        className="mt-1"
        checked={auto === on}
        disabled={disabled}
        onChange={() => onChange({ ...(sms || {}), autoReminders: on })}
      />
      <span>
        <span className="block font-semibold text-gray-900">{title}</span>
        <span className="text-gray-600">{text}</span>
      </span>
    </label>
  );

  return (
    <div className="mt-6 rounded-2xl border bg-white p-4">
      <h3 className="font-medium text-gray-900">{t("Text reminders")}</h3>
      {proPlusUntil && (
        <p className="mt-2 rounded-lg bg-indigo-50 p-2 text-sm text-indigo-900">
          {t("🎁 You have Pro Plus free until {date}. Turn on the automatic reminder below to try it.", { date: new Date(proPlusUntil).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) })}
        </p>
      )}
      <div className="mt-3 space-y-2">
        {option(
          false,
          t("One-tap texts from my phone"),
          t("Use the 💬 Text buttons in Upcoming, Route and Clients. Sent from your own number, free.")
        )}
        {option(
          true,
          t("Automatic reminder the day before") + (hasProPlus ? "" : " (Pro Plus)"),
          t("We text clients who tick \"Text me a reminder\" when booking, at the same time as the reminder email. When they reply, we email you and you can answer in 💬 Texts ({n} texts a month: reminders and your replies; their texts are free). Your 💬 Text buttons keep working.", { n: PRO_PLUS_TEXTS }) + (hasProPlus ? "" : ` ${t(CHECKOUT_HINT)}`),
          !hasProPlus
        )}
      </div>
    </div>
  );
}
