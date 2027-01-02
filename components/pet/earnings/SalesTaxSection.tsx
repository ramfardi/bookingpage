"use client";

import { useState } from "react";

import { useT } from "@/components/OwnerLanguage";
import CanadaFlag from "@/components/CanadaFlag";
import { PROVINCES, federalKind, provinceOf, taxKind } from "@/app/lib/canadaTax";
import type { SalesTax, TaxMonth } from "@/app/lib/revenue";
import SimpleTaxReport from "./SimpleTaxReport";
import { groupKey, type Freq } from "./taxPeriods";

/*
 * Editor → 💰 Earnings → Sales tax report (businesses in Canada only).
 * Tax collected on invoices sent each month, tax paid on expenses (input tax
 * credits), and the net to remit, grouped by how often the groomer files.
 * The province decides which taxes apply (app/lib/canadaTax.ts).
 */


type Row = { key: string; label: string; GST: number; HST: number; QST: number; PST: number; other: number; gstPaid: number; qstPaid: number; invoices: number };

function group(months: TaxMonth[], freq: Freq): Row[] {
  const rows = new Map<string, Row>();
  for (const m of months) {
    const g = groupKey(m.month, freq);
    const r = rows.get(g.key) ?? { ...g, GST: 0, HST: 0, QST: 0, PST: 0, other: 0, gstPaid: 0, qstPaid: 0, invoices: 0 };
    rows.set(g.key, r);
    r.GST += m.collected.GST;
    r.HST += m.collected.HST;
    r.QST += m.collected.QST;
    r.PST += m.collected.PST;
    r.other += m.other;
    r.gstPaid += m.gstPaid;
    r.qstPaid += m.qstPaid;
    r.invoices += m.invoices;
  }
  return [...rows.values()].reverse();
}

/*
 * Sales tax: the simple estimate (every country, from where you're based),
 * and in Canada also the report from your invoices.
 */
export default function SalesTaxSection({
  salesTax,
  money,
  post,
  saving,
}: {
  salesTax: SalesTax;
  money: (n: number) => string;
  post: (body: unknown) => Promise<boolean>;
  saving: boolean;
}) {
  const t = useT();
  const tabs = salesTax.canada ? (
    <div className="inline-flex rounded-full border bg-white p-0.5 text-xs">
      {(["simple", "invoices"] as const).map((m) => (
        <button
          key={m}
          type="button"
          aria-pressed={salesTax.mode === m}
          disabled={saving}
          onClick={() => salesTax.mode !== m && post({ action: "settings", taxMode: m })}
          className={`rounded-full px-3 py-1 font-medium ${salesTax.mode === m ? "bg-slate-900 text-white" : "text-gray-700"}`}
        >
          {m === "simple" ? t("Simple estimate") : t("From my invoices")}
        </button>
      ))}
    </div>
  ) : null;
  return salesTax.mode === "invoices" && salesTax.canada ? (
    <InvoiceTaxReport salesTax={salesTax} money={money} post={post} saving={saving} tabs={tabs} />
  ) : (
    <SimpleTaxReport salesTax={salesTax} money={money} post={post} saving={saving} tabs={tabs} />
  );
}

/* Canada: from the tax lines on your invoices and the tax noted on expenses. */
function InvoiceTaxReport({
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
  const [freq, setFreq] = useState<Freq>("quarter");
  const province = provinceOf(salesTax.province);

  const picker = (
    <label className="flex items-center gap-2 text-sm">
      {t("Province")}
      <select
        value={salesTax.province ?? ""}
        disabled={saving}
        onChange={(e) => post({ action: "settings", province: e.target.value })}
        className="rounded-lg border bg-white p-1.5"
      >
        {!province && <option value="">{t("Choose your province")}</option>}
        {PROVINCES.map((p) => (
          <option key={p.code} value={p.code}>
            {p.name}
          </option>
        ))}
      </select>
    </label>
  );

  if (!province) {
    return (
      <section className="rounded-2xl border bg-white p-4">
        <h3 className="flex items-center gap-2 font-semibold">
          <CanadaFlag className="h-3 w-6 rounded-[2px] ring-1 ring-red-200" /> {t("Sales tax report")}
        </h3>
        <div className="mt-2">{tabs}</div>
        <p className="mt-1 text-sm text-gray-500">{t("Choose your province to see the GST/HST (and PST or QST) you collected and what you owe, ready for your return.")}</p>
        <div className="mt-3">{picker}</div>
      </section>
    );
  }

  const fed = federalKind(province);
  const hasQst = province.taxes.some((x) => x.kind === "QST");
  const pst = province.taxes.find((x) => x.kind === "PST");
  const rows = group(salesTax.months, freq);
  // Invoice taxes that don't belong to this province (e.g. QST set up outside Quebec).
  const expected = new Set(province.taxes.map((x) => x.kind));
  const invoiceKinds = salesTax.invoiceTaxes.map((x) => taxKind(x.name));
  const missing = province.taxes.filter((x) => !invoiceKinds.includes(x.kind));
  const extra = salesTax.invoiceTaxes.filter((x) => {
    const k = taxKind(x.name);
    return k && !expected.has(k) && !(k === "GST" && fed === "HST");
  });

  return (
    <section className="rounded-2xl border bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <CanadaFlag className="h-3 w-6 rounded-[2px] ring-1 ring-red-200" /> {t("Sales tax report")}
        </h3>
        {tabs}
        <div className="flex flex-wrap items-center gap-3">
          {picker}
          <label className="flex items-center gap-2 text-sm">
            {t("I file")}
            <select value={freq} onChange={(e) => setFreq(e.target.value as Freq)} className="rounded-lg border bg-white p-1.5">
              <option value="month">{t("Monthly")}</option>
              <option value="quarter">{t("Quarterly")}</option>
              <option value="year">{t("Yearly")}</option>
            </select>
          </label>
        </div>
      </div>
      <p className="mt-1 text-sm text-gray-500">
        {t("{province}: {taxes}. Collected = the tax on invoices you sent to clients. Paid = the tax you noted on expenses (input tax credits).", {
          province: province.name,
          taxes: province.taxes.map((x) => `${x.name} ${x.rate}%`).join(" + "),
        })}
      </p>

      {salesTax.invoiceTaxes.length === 0 ? (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {t("Your invoices don't add any sales tax yet. If you're registered, add {taxes} in Payments → Sales taxes.", { taxes: province.taxes.map((x) => `${x.name} ${x.rate}%`).join(" + ") })}
        </p>
      ) : (missing.length > 0 || extra.length > 0) && (
        <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {t("Your invoices add {now}, but {province} uses {taxes}. Check Payments → Sales taxes.", {
            now: salesTax.invoiceTaxes.map((x) => `${x.name} ${x.rate}%`).join(" + "),
            province: province.name,
            taxes: province.taxes.map((x) => `${x.name} ${x.rate}%`).join(" + "),
          })}
        </p>
      )}

      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th className="px-3 py-2">{t("Period")}</th>
              <th className="px-3 py-2 text-right">{t("{tax} collected", { tax: fed === "HST" ? "HST" : "GST" })}</th>
              <th className="px-3 py-2 text-right">{t("{tax} paid", { tax: fed === "HST" ? "HST" : "GST" })}</th>
              <th className="px-3 py-2 text-right">{t("{tax} to remit", { tax: fed === "HST" ? "HST" : "GST" })}</th>
              {hasQst && <th className="px-3 py-2 text-right">{t("QST collected")}</th>}
              {hasQst && <th className="px-3 py-2 text-right">{t("QST paid")}</th>}
              {hasQst && <th className="px-3 py-2 text-right">{t("QST to remit")}</th>}
              {pst && <th className="px-3 py-2 text-right">{t("{tax} collected", { tax: pst.name })}</th>}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const fedCollected = r.GST + r.HST;
              const fedNet = fedCollected - r.gstPaid;
              const qstNet = r.QST - r.qstPaid;
              return (
                <tr key={r.key} className="border-t">
                  <td className="px-3 py-2">
                    <span className="font-medium">{r.label}</span>
                    <span className="block text-xs text-gray-500">{t(r.invoices === 1 ? "1 invoice" : "{n} invoices", { n: r.invoices })}</span>
                  </td>
                  <td className="px-3 py-2 text-right">{money(fedCollected)}</td>
                  <td className="px-3 py-2 text-right">{r.gstPaid ? money(r.gstPaid) : "—"}</td>
                  <td className={`px-3 py-2 text-right font-semibold ${fedNet < 0 ? "text-emerald-700" : ""}`}>{money(fedNet)}</td>
                  {hasQst && <td className="px-3 py-2 text-right">{money(r.QST)}</td>}
                  {hasQst && <td className="px-3 py-2 text-right">{r.qstPaid ? money(r.qstPaid) : "—"}</td>}
                  {hasQst && <td className={`px-3 py-2 text-right font-semibold ${qstNet < 0 ? "text-emerald-700" : ""}`}>{money(qstNet)}</td>}
                  {pst && <td className="px-3 py-2 text-right font-semibold">{money(r.PST)}</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-gray-500">
        {t("A negative amount means a refund. Invoices count in the month they were sent. Only what's on your SimpleBookMe invoices and expenses is included: add anything else yourself, and check with your accountant before you file.")}
        {pst ? ` ${t("{tax} is filed with your province and can't be claimed back on expenses.", { tax: pst.name })}` : ""}
      </p>
    </section>
  );
}
