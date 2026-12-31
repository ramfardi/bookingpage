"use client";

import {
  ARAB_CURRENCIES,
  DEFAULT_CURRENCIES,
  DEFAULT_PET_QUOTE,
  DEFAULT_REBOOK_REMINDER,
  REBOOK_WEEK_OPTIONS,
  newOptionId,
  type PetQuoteConfig,
  type RebookReminderConfig,
} from "@/app/lib/petGrooming";
import { useT } from "@/components/OwnerLanguage";

/*
 * Pet grooming options, shown in setup and in the website editor for
 * pet sites: rebook reminders and the grooming estimate calculator.
 * Each can be turned on or off by the business.
 */

const field =
  "rounded-lg border border-gray-300 p-2 text-sm focus:border-teal-600 focus:outline-none";
// Name grows; price stays narrow (also on phones).
const input = `${field} min-w-0 flex-1`;
const priceInput = `${field} w-20 shrink-0`;
const removeButton =
  "shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-40";
const addButton = "text-sm font-medium text-teal-700 hover:text-teal-900";

function num(value: string): number {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export default function PetGroomingSettings({
  rebookReminder,
  onRebookReminderChange,
  petQuote,
  onPetQuoteChange,
  clientLanguage,
}: {
  rebookReminder?: RebookReminderConfig;
  onRebookReminderChange: (next: RebookReminderConfig) => void;
  petQuote?: PetQuoteConfig;
  onPetQuoteChange: (next: PetQuoteConfig) => void;
  /* Arabic sites: Gulf / Arab currencies in the menu. */
  clientLanguage?: string;
}) {
  const rebook = rebookReminder ?? { ...DEFAULT_REBOOK_REMINDER, enabled: false };
  const t = useT();
  const quote = petQuote ?? { ...DEFAULT_PET_QUOTE, enabled: false };

  const baseCurrencies: [string, string][] =
    clientLanguage === "ar" ? ARAB_CURRENCIES : DEFAULT_CURRENCIES.map((c): [string, string] => [c, ""]);
  // Keep a currency chosen before (e.g. after switching the site language).
  const currencyOptions = baseCurrencies.some(([c]) => c === quote.currency)
    ? baseCurrencies
    : [...baseCurrencies, [quote.currency, ""] as [string, string]];

  function setQuote(patch: Partial<PetQuoteConfig>) {
    onPetQuoteChange({ ...quote, ...patch });
  }

  return (
    <div className="space-y-6">
      {/* ---------------- REBOOK REMINDERS ---------------- */}
      <div className="rounded-2xl border bg-white p-4 space-y-3">
        <div>
          <h3 className="font-semibold">{t("Rebook reminders")}</h3>
          <p className="mt-1 text-sm text-gray-500">
            {t("A week before a pet is due for the next groom, the owner gets an email with a button to book again. Sent automatically after you confirm an appointment.")}
          </p>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={rebook.enabled}
            onChange={(e) =>
              onRebookReminderChange({ ...rebook, enabled: e.target.checked })
            }
          />
          <span>{t("Send rebook reminders")}</span>
        </label>

        {rebook.enabled && (
          <label className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
            {t("Most pets come back every")}
            <select
              className="rounded-lg border border-gray-300 p-2 text-sm"
              value={rebook.weeks}
              onChange={(e) =>
                onRebookReminderChange({ ...rebook, weeks: Number(e.target.value) })
              }
            >
              {REBOOK_WEEK_OPTIONS.map((weeks) => (
                <option key={weeks} value={weeks}>
                  {t("{n} weeks", { n: weeks })}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {/* ---------------- GROOMING ESTIMATE ---------------- */}
      <div className="rounded-2xl border bg-white p-4 space-y-4">
        <div>
          <h3 className="font-semibold">{t("Grooming price estimate")}</h3>
          <p className="mt-1 text-sm text-gray-500">
            {t("Adds a \"Get a price estimate\" button to your website. Owners pick their dog's size, service, coat condition and add-ons, see an estimated price and send you the request.")}
          </p>
        </div>

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={quote.enabled}
            onChange={(e) => setQuote({ enabled: e.target.checked })}
          />
          <span>{t("Show the price estimate on my website")}</span>
        </label>

        {quote.enabled && (
          <div className="space-y-5">
            {/* Sizes */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-gray-800">
                {t("Full-groom price by size")}
              </legend>
              {quote.sizes.map((size, i) => (
                <div key={size.id} className="flex items-center gap-2">
                  <input
                    className={input}
                    value={size.label}
                    placeholder={t("Size")}
                    onChange={(e) =>
                      setQuote({
                        sizes: quote.sizes.map((s, j) =>
                          j === i ? { ...s, label: e.target.value } : s
                        ),
                      })
                    }
                  />
                  <input
                    className={priceInput}
                    type="number"
                    min={0}
                    value={size.price}
                    aria-label={`${size.label} price`}
                    onChange={(e) =>
                      setQuote({
                        sizes: quote.sizes.map((s, j) =>
                          j === i ? { ...s, price: num(e.target.value) } : s
                        ),
                      })
                    }
                  />
                  <button
                    type="button"
                    className={removeButton}
                    disabled={quote.sizes.length <= 1}
                    onClick={() =>
                      setQuote({ sizes: quote.sizes.filter((_, j) => j !== i) })
                    }
                    aria-label="Remove size"
                  >
                    {t("Remove")}
                  </button>
                </div>
              ))}
              <button
                type="button"
                className={addButton}
                onClick={() =>
                  setQuote({
                    sizes: [
                      ...quote.sizes,
                      { id: newOptionId(), label: t("New size"), price: 0 },
                    ],
                  })
                }
              >
                {t("+ Add size")}
              </button>
            </fieldset>

            {/* Services */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-gray-800">
                {t("Services (% of the full-groom price)")}
              </legend>
              {quote.services.map((service, i) => (
                <div key={service.id} className="flex items-center gap-2">
                  <input
                    className={input}
                    value={service.name}
                    placeholder={t("Service")}
                    onChange={(e) =>
                      setQuote({
                        services: quote.services.map((s, j) =>
                          j === i ? { ...s, name: e.target.value } : s
                        ),
                      })
                    }
                  />
                  <input
                    className={priceInput}
                    type="number"
                    min={0}
                    max={300}
                    value={service.percent}
                    aria-label={`${service.name} percent`}
                    onChange={(e) =>
                      setQuote({
                        services: quote.services.map((s, j) =>
                          j === i ? { ...s, percent: num(e.target.value) } : s
                        ),
                      })
                    }
                  />
                  <span className="text-sm text-gray-500">%</span>
                  <button
                    type="button"
                    className={removeButton}
                    disabled={quote.services.length <= 1}
                    onClick={() =>
                      setQuote({
                        services: quote.services.filter((_, j) => j !== i),
                      })
                    }
                    aria-label="Remove service"
                  >
                    {t("Remove")}
                  </button>
                </div>
              ))}
              <button
                type="button"
                className={addButton}
                onClick={() =>
                  setQuote({
                    services: [
                      ...quote.services,
                      { id: newOptionId(), name: t("New service"), percent: 100 },
                    ],
                  })
                }
              >
                {t("+ Add service")}
              </button>
            </fieldset>

            {/* Coat */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-gray-800">
                {t("Coat condition (extra charge)")}
              </legend>
              {quote.coats.map((coat, i) => (
                <div key={coat.id} className="flex items-center gap-2">
                  <input
                    className={input}
                    value={coat.label}
                    placeholder={t("Coat condition")}
                    onChange={(e) =>
                      setQuote({
                        coats: quote.coats.map((c, j) =>
                          j === i ? { ...c, label: e.target.value } : c
                        ),
                      })
                    }
                  />
                  <input
                    className={priceInput}
                    type="number"
                    min={0}
                    value={coat.surcharge}
                    aria-label={`${coat.label} extra charge`}
                    onChange={(e) =>
                      setQuote({
                        coats: quote.coats.map((c, j) =>
                          j === i ? { ...c, surcharge: num(e.target.value) } : c
                        ),
                      })
                    }
                  />
                  <button
                    type="button"
                    className={removeButton}
                    disabled={quote.coats.length <= 1}
                    onClick={() =>
                      setQuote({ coats: quote.coats.filter((_, j) => j !== i) })
                    }
                    aria-label="Remove coat condition"
                  >
                    {t("Remove")}
                  </button>
                </div>
              ))}
              <button
                type="button"
                className={addButton}
                onClick={() =>
                  setQuote({
                    coats: [
                      ...quote.coats,
                      { id: newOptionId(), label: t("New condition"), surcharge: 0 },
                    ],
                  })
                }
              >
                {t("+ Add coat condition")}
              </button>
            </fieldset>

            {/* Add-ons */}
            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-gray-800">{t("Add-ons")}</legend>
              {quote.addons.map((addon, i) => (
                <div key={addon.id} className="flex items-center gap-2">
                  <input
                    className={input}
                    value={addon.label}
                    placeholder={t("Add-on")}
                    onChange={(e) =>
                      setQuote({
                        addons: quote.addons.map((a, j) =>
                          j === i ? { ...a, label: e.target.value } : a
                        ),
                      })
                    }
                  />
                  <input
                    className={priceInput}
                    type="number"
                    min={0}
                    value={addon.price}
                    aria-label={`${addon.label} price`}
                    onChange={(e) =>
                      setQuote({
                        addons: quote.addons.map((a, j) =>
                          j === i ? { ...a, price: num(e.target.value) } : a
                        ),
                      })
                    }
                  />
                  <button
                    type="button"
                    className={removeButton}
                    onClick={() =>
                      setQuote({ addons: quote.addons.filter((_, j) => j !== i) })
                    }
                    aria-label="Remove add-on"
                  >
                    {t("Remove")}
                  </button>
                </div>
              ))}
              <button
                type="button"
                className={addButton}
                onClick={() =>
                  setQuote({
                    addons: [
                      ...quote.addons,
                      { id: newOptionId(), label: t("New add-on"), price: 0 },
                    ],
                  })
                }
              >
                {t("+ Add add-on")}
              </button>
            </fieldset>

            <label className="flex items-center gap-2 text-sm text-gray-700">
              {t("Currency")}
              <select
                className="rounded-lg border border-gray-300 p-2 text-sm"
                value={quote.currency}
                onChange={(e) => setQuote({ currency: e.target.value })}
              >
                {currencyOptions.map(([c, name]) => (
                    <option key={c} value={c}>
                      {name ? `${c} – ${name}` : c}
                    </option>
                  ))}
              </select>
            </label>
          </div>
        )}
      </div>
    </div>
  );
}
