"use client";

import { useState } from "react";

import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import CanadaFlag from "@/components/CanadaFlag";
import { placeGroups, placeOf, ratesFor, simpleTax, type SimpleRate } from "@/app/lib/salesTaxSimple";
import type { SalesTax } from "@/app/lib/revenue";
import { groupKey, type Freq } from "./taxPeriods";

/*
 * Editor → 💰 Earnings → Sales tax → Simple estimate (every country).
 * The groomer picks where they're based; the tax is worked out from their
 * earnings and expenses with that place's rates, shown and editable
 * (app/lib/salesTaxSimple.ts).
 */

type Row = { key: string; label: string; sales: number; taxableExpenses: number };

function group(months: SalesTax["months"], freq: Freq): Row[] {
  const rows = new Map<string, Row>();
  for (const m of months) {
    const g = groupKey(m.month, freq);
    const r = rows.get(g.key) ?? { ...g, sales: 0, taxableExpenses: 0 };
    rows.set(g.key, r);
    r.sales += m.sales;
    r.taxableExpenses += m.taxableExpenses;
  }
  return [...rows.values()].reverse();
}

export default function SimpleTaxReport({
  salesTax,
  money,
  post,
  saving,
  tabs,
}: {
  salesTax: SalesTax;
  money: (n: number) => string;
  post: (body: unknown) => Promise<boolean>;
  saving: boolean;
  tabs: React.ReactNode;
}) {
  const t = useT();
  const lang = useOwnerLanguage();
  // Tax names in the editor's language (GST -> TPS in French, VAT -> IVA in Spanish).
  const ratesText = (list: SimpleRate[]) => list.map((r) => `${t(r.name)} ${r.rate}%`).join(" + ");
  const [freq, setFreq] = useState<Freq>("quarter");
  const [draft, setDraft] = useState<SimpleRate[] | null>(null); // rates being edited
  const s = salesTax.simple;
  const place = placeOf(s.place);
  const rates = ratesFor(place, s.customRates);
  const includeTax = s.pricesIncludeTax ?? Boolean(place?.includeTax);
  const canadaPlace = Boolean(place?.code.startsWith("CA-"));

  const title = (
    <h3 className="flex items-center gap-2 font-semibold">
      {canadaPlace || (!place && salesTax.canada) ? <CanadaFlag className="h-3 w-6 rounded-[2px] ring-1 ring-red-200" /> : <span aria-hidden="true">🧾</span>}
      {t("Sales tax estimate")}
    </h3>
  );

  const picker = (
    <label className="flex items-center gap-2 text-sm">
      {t("Where you're based")}
      <select
        value={s.place ?? ""}
        disabled={saving}
        onChange={(e) => {
          setDraft(null);
          post({ action: "settings", taxPlace: e.target.value });
        }}
        className="rounded-lg border bg-white p-1.5"
      >
        {!place && <option value="">{t("Choose…")}</option>}
        {placeGroups(lang).map((g) => (
          <optgroup key={g.region} label={t(g.label)}>
            {g.places.map((p) => (
              <option key={p.code} value={p.code}>
                {t(p.name)}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
    </label>
  );

  // Automatic (from Contact info, the place's rates) or manual (you choose).
  const modeSwitch = (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <div className="inline-flex rounded-full border bg-white p-0.5 text-xs">
        <button
          type="button"
          aria-pressed={s.auto}
          disabled={saving || !s.autoAvailable}
          title={s.autoAvailable ? undefined : t("Add your country and province in Contact info to use Automatic.")}
          onClick={() => !s.auto && post({ action: "settings", taxManual: false })}
          className={`rounded-full px-3 py-1 font-medium disabled:opacity-50 ${s.auto ? "bg-teal-700 text-white" : "text-gray-700"}`}
        >
          {t("Automatic")}
        </button>
        <button
          type="button"
          aria-pressed={!s.auto}
          disabled={saving}
          onClick={() => s.auto && post({ action: "settings", taxManual: true, startPlace: s.place })}
          className={`rounded-full px-3 py-1 font-medium ${!s.auto ? "bg-slate-900 text-white" : "text-gray-700"}`}
        >
          {t("Manual")}
        </button>
      </div>
      {s.auto && place && <span className="text-gray-600">{t("From your Contact info: {place}", { place: t(place.name) })}</span>}
      {!s.autoAvailable && <span className="text-xs text-gray-500">{t("Add your country and province in Contact info to use Automatic.")}</span>}
    </div>
  );

  if (!place) {
    return (
      <section className="rounded-2xl border bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {title}
          {tabs}
        </div>
        <div className="mt-3">{modeSwitch}</div>
        <p className="mt-2 text-sm text-gray-500">{t("Choose where your business is based. We'll use its sales tax rates to estimate the tax on your earnings and what you can claim back on expenses.")}</p>
        <div className="mt-3">{picker}</div>
      </section>
    );
  }

  const editing = draft ?? rates;
  const changed = draft !== null && JSON.stringify(draft) !== JSON.stringify(rates);
  const rows = group(salesTax.months, freq);
  const noTax = rates.every((r) => r.rate === 0);

  return (
    <section className="rounded-2xl border bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {title}
        {tabs}
      </div>
      <div className="mt-3">{modeSwitch}</div>
      {s.suggested && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          <span>{t("We guessed {place} from where you signed up. Confirm it, or choose your place.", { place: t(place.name) })}</span>
          <button type="button" disabled={saving} onClick={() => post({ action: "settings", taxPlace: place.code })} className="rounded-lg bg-amber-600 px-3 py-1.5 font-semibold text-white disabled:opacity-50">
            {t("Confirm {place}", { place: t(place.name) })}
          </button>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {!s.auto && picker}
        <label className="flex items-center gap-2 text-sm">
          {t("I file")}
          <select value={freq} onChange={(e) => setFreq(e.target.value as Freq)} className="rounded-lg border bg-white p-1.5">
            <option value="month">{t("Monthly")}</option>
            <option value="quarter">{t("Quarterly")}</option>
            <option value="year">{t("Yearly")}</option>
          </select>
        </label>
      </div>

      {/* The numbers used, editable */}
      <div className="mt-3 rounded-xl bg-gray-50 p-3 text-sm">
        <p className="font-semibold">{t("Rates used")}</p>
        <div className="mt-2 flex flex-wrap items-end gap-3">
          {editing.map((r, i) => (
            <label key={i} className="flex flex-col">
              {t(r.name)}
              <span className="flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={30}
                  step="0.001"
                  value={r.rate}
                  disabled={s.auto}
                  onChange={(e) => setDraft(editing.map((x, j) => (j === i ? { ...x, rate: Number(e.target.value) } : x)))}
                  className="w-24 rounded-lg border bg-white p-1.5 disabled:bg-gray-100 disabled:text-gray-700"
                />
                %
              </span>
            </label>
          ))}
          {changed && (
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                if (await post({ action: "settings", taxRates: draft })) setDraft(null);
              }}
              className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white disabled:opacity-50"
            >
              {saving ? t("Saving…") : t("Save rates")}
            </button>
          )}
          {s.customRates && !changed && (
            <button type="button" disabled={saving} onClick={() => post({ action: "settings", taxRates: null })} className="text-xs font-semibold text-indigo-700 underline">
              {t("Reset to {place} rates ({rates})", { place: t(place.name), rates: ratesText(place.rates) })}
            </button>
          )}
        </div>
        <p className="mt-2 text-xs text-gray-500">
          {s.auto
            ? t("{place} rates as of 2026. If a rate has changed, switch to Manual to update it.", { place: t(place.name) })
            : s.customRates
              ? t("You changed these rates. {place} default: {rates}.", { place: t(place.name), rates: ratesText(place.rates) })
              : t("{place} rates as of 2026. Rates can change: update them here if yours are different.", { place: t(place.name) })}
        </p>
        <label className="mt-2 flex items-center gap-2">
          <input
            type="checkbox"
            checked={includeTax}
            disabled={saving}
            onChange={(e) => post({ action: "settings", pricesIncludeTax: e.target.checked })}
          />
          {t("My prices already include tax")}
        </label>
        {place.note && <p className="mt-2 text-xs text-gray-500">{t(place.note)}</p>}
      </div>

      {noTax ? (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{t("Your rate is 0%, so there's no sales tax to estimate. Enter your rate above if you charge one.")}</p>
      ) : (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-3 py-2">{t("Period")}</th>
                <th className="px-3 py-2 text-right">{t("Sales before tax")}</th>
                <th className="px-3 py-2 text-right">{t("Tax on sales")}</th>
                <th className="px-3 py-2 text-right">{t("Tax in expenses")}</th>
                <th className="px-3 py-2 text-right">{t("To pay")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const est = simpleTax(r, rates, includeTax);
                const onSales = est.lines.reduce((n, l) => n + l.onSales, 0);
                const inExp = est.lines.reduce((n, l) => n + l.inExpenses, 0);
                const many = est.lines.length > 1;
                return (
                  <tr key={r.key} className="border-t align-top">
                    <td className="px-3 py-2 font-medium">{r.label}</td>
                    <td className="px-3 py-2 text-right">{money(est.salesBeforeTax)}</td>
                    <td className="px-3 py-2 text-right">
                      {money(onSales)}
                      {many && <span className="block text-xs text-gray-500">{est.lines.map((l) => `${t(l.name)} ${money(l.onSales)}`).join(" · ")}</span>}
                    </td>
                    <td className="px-3 py-2 text-right">
                      {inExp ? money(inExp) : "—"}
                      {many && inExp > 0 && (
                        <span className="block text-xs text-gray-500">
                          {est.lines.filter((l) => l.recoverable).map((l) => `${t(l.name)} ${money(l.inExpenses)}`).join(" · ")}
                        </span>
                      )}
                    </td>
                    <td className={`px-3 py-2 text-right font-semibold ${est.net < 0 ? "text-emerald-700" : ""}`}>
                      {money(est.net)}
                      {many && <span className="block text-xs font-normal text-gray-500">{est.lines.map((l) => `${t(l.name)} ${money(l.net)}`).join(" · ")}</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <p className="mt-3 text-xs text-gray-500">
        {t("An estimate to plan with. Sales: your services, travel fees and shop items from visits that took place (tips and amounts added by hand aren't taxed). Tax in expenses: worked out from your expenses, except insurance and bank fees, for taxes you can claim back. A negative amount means a refund. Check with your accountant before you file.")}
        {rates.some((r) => !r.recoverable && r.rate > 0) ? ` ${t("{taxes} can't be claimed back on expenses.", { taxes: rates.filter((r) => !r.recoverable && r.rate > 0).map((r) => t(r.name)).join(", ") })}` : ""}
      </p>
    </section>
  );
}
