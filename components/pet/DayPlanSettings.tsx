"use client";
import { rich, useOwnerLanguage, useT } from "@/components/OwnerLanguage";

import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * Editor, Booking & payments → My day (Pro): the morning email and the
 * offline Today screen, both off until the groomer turns them on, with
 * step-by-step instructions. See app/lib/dayPlan.ts.
 */

type DayPlanConfig = NonNullable<CustomerConfig["dayPlan"]>;

export default function DayPlanSettings({
  siteId,
  dayPlan,
  timeZone,
  notifyEmail,
  onChange,
  locked,
  onUpgrade,
}: {
  siteId: string;
  dayPlan: DayPlanConfig | undefined;
  timeZone?: string;
  notifyEmail?: string;
  onChange: (next: DayPlanConfig) => void;
  locked: boolean;
  onUpgrade: () => void;
}) {
  const t = useT();
  const lang = useOwnerLanguage();
  const d = dayPlan ?? {};
  const set = (patch: Partial<DayPlanConfig>) => onChange({ ...d, ...patch });
  const todayPath = `/today/${encodeURIComponent(siteId)}`;
  const todayUrl = typeof window !== "undefined" ? `${window.location.origin}${todayPath}` : todayPath;

  return (
    <section className="mt-6 rounded-2xl border bg-white p-4">
      <h3 className="font-medium">
        {t("📅 My day")}
        {locked && <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">{t("Pro 🔒")}</span>}
      </h3>
      <p className="mt-1 text-sm text-gray-600">
        {t("Have your whole day ready, even where there's no signal: every visit in order with the address, phone number, pet details, allergies, your notes and what to bring. Both options are off until you turn them on.")}
      </p>

      {locked ? (
        <button type="button" onClick={onUpgrade} className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
          {t("Upgrade to Pro to use My day")}
        </button>
      ) : (
        <>
          {/* ---------- 1. Morning email ---------- */}
          <div className="mt-5 rounded-xl bg-gray-50 p-4">
            <label className="flex items-center gap-2 font-medium text-gray-900">
              <input type="checkbox" checked={d.morningEmail === true} onChange={(e) => set({ morningEmail: e.target.checked })} />
              {t("1. Email me my day every morning")}
            </label>
            <p className="mt-2 text-sm text-gray-600">
              {t("One email with all of the day's visits. Your email app keeps it on your phone, so you can open it without signal. No visits that day, no email.")}
            </p>
            {d.morningEmail && (
              <div className="mt-3 space-y-3 text-sm">
                <label className="flex flex-wrap items-center gap-2 text-gray-700">
                  {t("Send it at")}
                  <select className="rounded-lg border px-2 py-1" value={d.emailHour ?? 6} onChange={(e) => set({ emailHour: Number(e.target.value) })}>
                    {[5, 6, 7, 8, 9].map((h) => (
                      <option key={h} value={h}>
                        {lang === "fr" ? `${h} h` : lang === "es" ? `${h}:00 a. m.` : `${h}:00 AM`}
                      </option>
                    ))}
                  </select>
                  {timeZone ? <span className="text-gray-500">({timeZone})</span> : null}
                </label>
                {!timeZone && (
                  <p className="rounded-lg bg-amber-50 p-2 text-amber-900">
                    {t("Set your time zone (Schedule tab) so the email arrives at the right hour.")}
                  </p>
                )}
                <label className="flex items-center gap-2 text-gray-700">
                  <input type="checkbox" checked={d.emailPrivateNotes !== false} onChange={(e) => set({ emailPrivateNotes: e.target.checked })} />
                  {t("Include my private notes (difficulty, groom time, health, temperament)")}
                </label>
                <ul className="list-disc space-y-1 pl-5 text-gray-600">
                  <li>{notifyEmail ? rich(t("It goes to **{email}**.", { email: notifyEmail })) : t("It goes to the email where you get booking requests.")}</li>
                  <li>
                    {t("It's prepared the evening before, so a booking confirmed late at night may not be in it. The email says when it was prepared.")}
                  </li>
                  <li>{t("Tip: in Gmail or Apple Mail, open it once with signal so it's saved on your phone.")}</li>
                </ul>
              </div>
            )}
          </div>

          {/* ---------- 2. Offline Today screen ---------- */}
          <div className="mt-4 rounded-xl bg-gray-50 p-4">
            <label className="flex items-center gap-2 font-medium text-gray-900">
              <input type="checkbox" checked={d.offline === true} onChange={(e) => set({ offline: e.target.checked })} />
              {t("2. Save my day offline on my phone")}
            </label>
            <p className="mt-2 text-sm text-gray-600">
              {rich(t("The **My day** screen shows today's and tomorrow's visits, always up to date when you have signal. Turn this on to also save them on your phone, locked with a PIN, so they open in dead zones and underground parking."))}
            </p>
            {d.offline && (
              <>
                <p className="mt-3 text-sm font-semibold text-gray-800">{t("How to set it up (once per phone)")}</p>
                <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-gray-700">
                  <li>
                    {rich(t("Click **Save** at the top of the editor."))}
                  </li>
                  <li>
                    {rich(t("On your phone, open **My day** (link below). If asked, enter the code we email you."))}
                  </li>
                  <li>
                    {rich(t("Tap **Save my day on this phone** and choose a 4-digit PIN."))}
                  </li>
                  <li>
                    {rich(t("Add it to your home screen: iPhone: Share ⬆ → **Add to Home Screen**. Android: menu ⋮ → **Add to Home screen**."))}
                  </li>
                  <li>
                    {t("Each morning, open it once with signal and it saves your day. With no signal, open it from the same icon and enter your PIN.")}
                  </li>
                </ol>
                <p className="mt-3 text-sm font-semibold text-gray-800">{t("How your clients' details are protected")}</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-600">
                  <li>{t("Saved encrypted: without your PIN, nobody can read it, even with the phone.")}</li>
                  <li>{t("Only today and tomorrow, never your full client list. It deletes itself when the day is over.")}</li>
                  <li>{t("5 wrong PINs, \"Lock this phone\", or turning this off deletes it.")}</li>
                  <li>{t("It locks again after 10 minutes unused.")}</li>
                </ul>
              </>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <a href={todayPath} target="_blank" rel="noopener noreferrer" className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
              {t("Open My day ↗")}
            </a>
            <button
              type="button"
              className="text-sm font-medium text-indigo-700 underline"
              onClick={() => navigator.clipboard?.writeText(todayUrl)}
            >
              {t("Copy the link (to open it on your phone)")}
            </button>
          </div>
          <p className="mt-2 text-xs text-gray-500">
            {t("Tip: Google Maps and Apple Maps can download your area for offline directions. Calls and texts work with just cell signal.")}
          </p>
        </>
      )}
    </section>
  );
}
