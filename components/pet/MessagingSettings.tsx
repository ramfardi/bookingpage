"use client";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { PRO_PLUS_TEXTS, proPlusOffered } from "@/app/lib/petPlans";
import { FORWARD_REPLIES_ENABLED, OWNER_TEXTS_ENABLED, REVIEW_TEXTS_ENABLED, type ClientChannel, type MessagingConfig, type OwnerAlerts } from "@/app/lib/messaging";
import { smsPlatformOn } from "./SmsSettings";
import { useT } from "@/components/OwnerLanguage";

/*
 * Setup + editor (pet grooming): how clients and the owner hear about
 * bookings (app/lib/messaging.ts), and whether clients book online at all.
 *
 * - Clients: email / text only / both. Texts are Pro Plus and only offered
 *   once the platform's Twilio is set up (NEXT_PUBLIC_SMS_REMINDERS=on).
 * - Which client messages go by text (4 switches).
 * - New booking requests to the owner: email / text / both.
 * - Forward clients' text replies to the owner's phone.
 * - The owner's own email copies.
 * - Online booking on / off (off: only the owner adds appointments).
 */

type Patch = Partial<Pick<CustomerConfig, "messaging" | "sms" | "booking">>;

const TEXT_KINDS: { key: "confirmation" | "reminder" | "changes" | "review"; title: string; hint: string }[] = [
  { key: "confirmation", title: "Confirmation", hint: "“Your appointment is confirmed for Tue 10:00 AM”" },
  { key: "reminder", title: "Day-before reminder", hint: "Sent the day before the visit" },
  { key: "changes", title: "Changes and cancellations", hint: "Time moved, appointment cancelled" },
  { key: "review", title: "After-visit review link", hint: "“Thanks! Leave us a Google review”" },
];

export default function MessagingSettings({
  messaging,
  sms,
  booking,
  hasProPlus,
  ownerPhone,
  onChange,
  inSetup = false,
}: {
  inSetup?: boolean; // setup: the choice is saved; texts start once the site has Pro Plus
  messaging?: MessagingConfig;
  sms?: CustomerConfig["sms"];
  booking?: CustomerConfig["booking"];
  hasProPlus: boolean; // entitlements.autoTexts (or a trial that includes it)
  ownerPhone?: string; // contact.phone: needed for texts to the owner
  onChange: (patch: Patch) => void;
}) {
  const m = messaging ?? {};
  const t = useT();
  const textsOffered = smsPlatformOn() && (hasProPlus || proPlusOffered());
  const channel: ClientChannel = !hasProPlus ? "email" : m.channel ?? (sms?.autoReminders ? "both" : "email");
  const alerts: OwnerAlerts = m.ownerAlerts ?? "email";
  const online = (booking as { online?: boolean } | undefined)?.online !== false;

  const setM = (patch: Partial<MessagingConfig>) => onChange({ messaging: { ...m, ...patch } });

  function setChannel(next: ClientChannel) {
    const patch: Patch = { messaging: { ...m, channel: next } };
    // Text only: the day-before text is how clients get reminded.
    if (next === "sms" && sms?.autoReminders === undefined) patch.sms = { ...(sms || {}), autoReminders: true };
    if (next === "email") patch.sms = { ...(sms || {}), autoReminders: false };
    onChange(patch);
  }

  const textOn = (key: (typeof TEXT_KINDS)[number]["key"]) => {
    if (key === "reminder") return sms?.autoReminders === undefined ? true : sms.autoReminders === true;
    const v = m.texts?.[key];
    return v === undefined ? (channel === "sms" ? key !== "review" : false) : v;
  };
  const setText = (key: (typeof TEXT_KINDS)[number]["key"], on: boolean) => {
    if (key === "reminder") onChange({ sms: { ...(sms || {}), autoReminders: on } });
    else setM({ texts: { ...(m.texts || {}), [key]: on } });
  };

  const radio = (name: string, checked: boolean, onSelect: () => void, title: string, hint: string, disabled = false) => (
    <label
      className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${checked ? "border-teal-600 bg-teal-50" : "border-gray-200"} ${
        disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"
      }`}
    >
      <input type="radio" name={name} className="mt-1" checked={checked} disabled={disabled} onChange={onSelect} />
      <span>
        <span className="font-medium text-gray-900">{title}</span>
        <span className="block text-xs text-gray-500">{hint}</span>
      </span>
    </label>
  );

  return (
    <div className="space-y-4 rounded-2xl border bg-white p-4">
      <div>
        <h3 className="font-semibold">{t("Bookings, emails and texts")}</h3>
        <p className="mt-1 text-sm text-gray-500">{t("How clients book and how you and your clients hear about appointments.")}</p>
      </div>

      {/* Online booking */}
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-gray-800">{t("Can clients book online?")}</legend>
        {radio(
          "online-booking",
          online,
          () => onChange({ booking: { ...(booking ?? { is_external: false }), online: true } }),
          t("Yes, clients book on my website"),
          t("You can still add appointments yourself (Upcoming → + New appointment).")
        )}
        {radio(
          "online-booking",
          !online,
          () => onChange({ booking: { ...(booking ?? { is_external: false }), online: false } }),
          t("No, I book appointments myself"),
          t("Your website shows “Call or text to book” instead of a booking form. You add appointments in Upcoming → + New appointment.")
        )}
      </fieldset>

      {/* Client channel */}
      {textsOffered ? (
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-gray-800">{t("How do clients hear from you?")}</legend>
          {radio("client-channel", channel === "email", () => setChannel("email"), t("Email only"), t("Confirmations, reminders and receipts by email. Every plan."))}
          {radio(
            "client-channel",
            channel === "sms",
            () => setChannel("sms"),
            t("Text messages only") + (hasProPlus ? "" : " (Pro Plus)"),
            t("Clients book with their mobile number, no email needed. Everything goes by text."),
            !hasProPlus
          )}
          {radio(
            "client-channel",
            channel === "both",
            () => setChannel("both"),
            t("Both email and texts") + (hasProPlus ? "" : " (Pro Plus)"),
            t("Clients give their email and mobile number. You choose which messages also go by text."),
            !hasProPlus
          )}
          {!hasProPlus && <p className="text-xs text-gray-500">{t("Texts are part of Pro Plus. Upgrade in Subscription to turn them on.")}</p>}
          {inSetup && channel !== "email" && (
            <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
              {t(channel === "sms" ? "Texts are part of Pro Plus. Your choice is saved: until you upgrade (in Subscription), clients get everything by email and give their email when booking." : "Texts are part of Pro Plus. Your choice is saved: until you upgrade (in Subscription), clients get everything by email.")}
            </p>
          )}
        </fieldset>
      ) : null}

      {channel !== "email" && (
        <div className="rounded-xl border border-gray-200 p-3">
          <p className="text-sm font-medium text-gray-800">{t("Which messages go to clients by text?")}</p>
          <ul className="mt-2 space-y-1.5">
            {TEXT_KINDS.filter((k) => k.key !== "review" || REVIEW_TEXTS_ENABLED).map((k) => (
              <li key={k.key}>
                <label className="flex items-start gap-2 text-sm">
                  <input type="checkbox" className="mt-1" checked={textOn(k.key)} onChange={(e) => setText(k.key, e.target.checked)} />
                  <span>
                    {t(k.title)} <span className="text-xs text-gray-500">{t(k.hint)}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-gray-500">
            {t("{n} texts a month are included (texts you send and these messages; a long text counts as 2; texts clients send you are free).", { n: PRO_PLUS_TEXTS })}{" "}{channel === "sms" ? t("Messages you switch off aren't sent at all, since clients have no email.") : t("Everything also goes by email.")}
          </p>
        </div>
      )}

      {/* Owner */}
      {OWNER_TEXTS_ENABLED && textsOffered && hasProPlus && (
        <>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-gray-800">{t("How do you want new booking requests?")}</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  ["email", "Email"],
                  ["sms", "Text to my phone"],
                  ["both", "Both"],
                ] as [OwnerAlerts, string][]
              ).map(([v, title]) =>
                radio("owner-alerts", alerts === v, () => setM({ ownerAlerts: v }), t(title), v === "email" ? t("Free") : t("Uses 1 text each"), v !== "email" && !ownerPhone)
              )}
            </div>
            {!ownerPhone && <p className="text-xs text-amber-700">{t("Add your phone number (Contact details) to get texts.")}</p>}
          </fieldset>

          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1"
              checked={m.forwardReplies === true}
              disabled={!ownerPhone}
              onChange={(e) => setM({ forwardReplies: e.target.checked })}
            />
            <span>
              {t("Forward clients' text replies to my phone")}
              <span className="block text-xs text-gray-500">
                {t("When a client answers a text (e.g. “I need to cancel”), you get it on your phone too (1 text each). It's always saved in 💬 Texts, where you can reply.")}
              </span>
            </span>
          </label>
        </>
      )}

      {/* The owner's private cell: clients' text replies are forwarded there. */}
      {textsOffered && (
        <div className="rounded-xl border border-gray-200 p-3">
          <label className="block text-sm font-medium text-gray-800" htmlFor="owner-cell">
            {t("Your cell for clients' text replies")} <span className="font-normal text-gray-500">{t("(private)")}</span>
          </label>
          <input
            id="owner-cell"
            type="tel"
            inputMode="tel"
            maxLength={20}
            value={m.ownerCell ?? ""}
            placeholder={t("e.g. 604 555 0100")}
            onChange={(e) => setM({ ownerCell: e.target.value })}
            className="mt-1 w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-teal-600 focus:outline-none"
          />
          <p className="mt-1 text-xs text-gray-500">
            {t("🔒 Never shown on your website (that's the phone in Contact details). When a client replies to one of our texts, it's sent to this number too (about 2¢ each) and saved in 💬 Texts.")}
          </p>
          {FORWARD_REPLIES_ENABLED && m.ownerCell?.trim() && (
            <label className="mt-2 flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={m.forwardReplies !== false} onChange={(e) => setM({ forwardReplies: e.target.checked })} />
              <span>{t("Forward clients' replies to this cell")}</span>
            </label>
          )}
          {m.ownerCell?.trim() && (
            <label className="mt-1 flex items-start gap-2 text-sm">
              <input type="checkbox" className="mt-1" checked={m.cellInTexts === true} onChange={(e) => setM({ cellInTexts: e.target.checked })} />
              <span>
                {t("Put this cell in texts to clients")}
                <span className="block text-xs text-gray-500">
                  {t("Texts say “To change it, text or call [your cell]”, so clients text you directly (free). Only clients who get a text see it, never the website.")}
                </span>
              </span>
            </label>
          )}
        </div>
      )}

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" className="mt-1" checked={m.ownerEmails !== false} onChange={(e) => setM({ ownerEmails: e.target.checked })} />
        <span>
          {t("Email me copies")}
          <span className="block text-xs text-gray-500">
            {t("A copy of each confirmed appointment, “time to leave” for home visits, and invoice reminders. New booking requests and clients' text replies always reach you by email")}{OWNER_TEXTS_ENABLED && alerts === "sms" ? " " + t("(or text)") : ""}.
          </span>
        </span>
      </label>
    </div>
  );
}
