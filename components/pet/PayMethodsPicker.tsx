"use client";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { PAY_METHODS, cleanMethods, type PayMethod } from "@/app/lib/payMethods";
import { useT } from "@/components/OwnerLanguage";

/*
 * "How do you get paid?" (pet grooming): setup and the editor. The groomer
 * ticks one or more methods; only online ones put a Pay link in front of
 * clients (app/lib/payMethods.ts).
 */

type Payments = NonNullable<CustomerConfig["payments"]>;

const input = "mt-2 w-full rounded-lg border border-gray-300 p-2.5 text-sm focus:border-teal-600 focus:outline-none";

export default function PayMethodsPicker({
  payments,
  onChange,
  where = "editor",
  error,
}: {
  payments: Payments | undefined;
  onChange: (next: Payments) => void;
  where?: "setup" | "editor";
  error?: string;
}) {
  const p = payments ?? {};
  const t = useT();
  const methods = cleanMethods(p.methods) ?? [];
  const toggle = (id: PayMethod, on: boolean) =>
    onChange({ ...p, methods: on ? [...methods.filter((m) => m !== id), id] : methods.filter((m) => m !== id) });
  const linkOk = !p.invoiceLink?.trim() || /^https:\/\/\S+\.\S+/.test(p.invoiceLink.trim());
  const onlineChosen = methods.includes("card_online") || methods.includes("link");

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-lg font-semibold text-gray-900">{t("How do you get paid?")}</h3>
        <p className="mt-1 text-sm text-gray-600">
          {t("Tick every way clients can pay you. Clients only get a payment link after the visit if you choose an online method; otherwise their invoice and confirmation simply tell them how to pay.")}
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {PAY_METHODS.map((m) => {
          const on = methods.includes(m.id);
          return (
            <div key={m.id} className={`rounded-xl border p-3 ${on ? "border-teal-600 bg-teal-50/60" : "bg-white"}`}>
              <label className="flex cursor-pointer items-start gap-3">
                <input type="checkbox" className="mt-1" checked={on} onChange={(e) => toggle(m.id, e.target.checked)} />
                <span>
                  <span className="block font-medium text-gray-900">
                    <span aria-hidden="true">{m.emoji}</span> {t(m.label)}
                    {m.online && <span className="ml-1.5 rounded-full bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-indigo-700">{t("link")}</span>}
                  </span>
                  <span className="block text-xs text-gray-500">{t(m.hint)}</span>
                </span>
              </label>

              {on && m.id === "link" && (
                <>
                  <input
                    className={input}
                    inputMode="url"
                    placeholder="https://paypal.me/yourname"
                    value={p.invoiceLink ?? ""}
                    onChange={(e) => onChange({ ...p, invoiceLink: e.target.value })}
                  />
                  <p className={`mt-1 text-xs ${linkOk ? "text-gray-500" : "text-red-600"}`}>
                    {linkOk ? t("PayPal.me links get the exact amount; others ask the client to enter it.") : t("Please enter a full link starting with https://")}
                  </p>
                </>
              )}
              {on && m.id === "etransfer" && (
                <input
                  className={input}
                  placeholder={t("Email or phone for e-Transfers")}
                  maxLength={120}
                  value={p.etransferTo ?? ""}
                  onChange={(e) => onChange({ ...p, etransferTo: e.target.value })}
                />
              )}
              {on && m.id === "card_online" && (
                <p className="mt-2 text-xs text-gray-600">
                  {where === "setup"
                    ? t("After setup, connect your Stripe account in the editor (Booking & payments). Pro feature, free for your first 100 grooms.") : t("Connect your Stripe account below (Card payments & tips).")}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {methods.length > 0 && (
        <p className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700">
          {onlineChosen
            ? t("After each visit, the client's invoice has a Pay button") : t("No payment links: after each visit, the client's invoice just lists the total and how to pay")}
          {methods.some((m) => !PAY_METHODS.find((x) => x.id === m)?.online) && onlineChosen ? t(", plus your other ways to pay.") : "."}
        </p>
      )}
      {error && <p className="text-sm font-medium text-red-600">{t(error)}</p>}
    </div>
  );
}
