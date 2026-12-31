"use client";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { isHttpsUrl } from "@/app/lib/deposit";
import { rich, useT } from "@/components/OwnerLanguage";

/*
 * Deposit settings (setup + editor). The owner uses their own payment
 * link; clients get it in their confirmation email.
 */

type Deposit = CustomerConfig["deposit"];

const input =
  "w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-teal-600 focus:outline-none";

export default function DepositSettings({
  deposit,
  onChange,
}: {
  deposit?: Deposit | null;
  onChange: (next: Deposit) => void;
}) {
  const d: Deposit = deposit ?? { enabled: false };
  const set = (patch: Partial<Deposit>) => onChange({ ...d, ...patch });
  const t = useT();
  const link = d.stripePaymentLink?.trim() ?? "";
  const linkInvalid = Boolean(link) && !isHttpsUrl(link);
  const incomplete = d.enabled && (!d.amountLabel?.trim() || !link || linkInvalid);

  return (
    <div className="rounded-2xl border bg-white p-4 space-y-3">
      <div>
        <h3 className="font-semibold">{t("Appointment deposit")}</h3>
        <p className="mt-1 text-sm text-gray-500">
          {t("Optional. Ask clients for a deposit to cut no-shows. Clients see it when they book, and get your payment link in their confirmation email, so they only pay after you accept the time.")}
        </p>
      </div>

      <label className="flex items-center gap-3 text-sm">
        <input
          type="checkbox"
          checked={d.enabled}
          onChange={(e) => set({ enabled: e.target.checked })}
        />
        <span>{t("Ask for a deposit")}</span>
      </label>

      {d.enabled && (
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">{t("Deposit amount")}</label>
            <input
              className={input}
              placeholder={t("$20 deposit, taken off your groom price")}
              maxLength={120}
              value={d.amountLabel ?? ""}
              onChange={(e) => set({ amountLabel: e.target.value })}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">{t("Your payment link")}</label>
            <input
              className={input}
              placeholder={t("https://buy.stripe.com/… or your Square / PayPal link")}
              inputMode="url"
              value={d.stripePaymentLink ?? ""}
              onChange={(e) => set({ stripePaymentLink: e.target.value })}
            />
            {linkInvalid && (
              <p className="mt-1 text-xs text-red-600">{t("Use the full link starting with https://")}</p>
            )}
            <p className="mt-1 text-xs text-gray-500">
              {t("Create a fixed-amount payment link in Stripe (Payment Links), Square (Online Checkout links) or PayPal, then paste it here. Payments go straight to your account.")}
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-600">
              {t("Deposit policy")} <span className="font-normal text-gray-400">{t("(optional)")}</span>
            </label>
            <input
              className={input}
              placeholder={t("Non-refundable if cancelled less than 24 hours before")}
              maxLength={200}
              value={d.policy ?? ""}
              onChange={(e) => set({ policy: e.target.value })}
            />
          </div>

          {incomplete ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
              {t("Add the amount and a valid payment link to turn deposits on.")}
            </p>
          ) : (
            <p className="rounded-lg bg-teal-50 p-3 text-sm text-teal-900">
              {rich(t("Mark deposits as paid in **Clients** once you see the payment in your payment app."))}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
