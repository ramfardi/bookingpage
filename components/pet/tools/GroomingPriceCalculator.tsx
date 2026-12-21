"use client";

import { useState } from "react";

import { CopyButton, NumberField, money, toolCard, toolInput, toolLabel } from "./toolUi";

/*
 * Dog grooming price calculator: suggested full-groom and bath prices for
 * each dog size, from the groomer's time per size, the pay they want per
 * hour, supplies per groom, monthly business costs and a profit margin.
 *
 *   price = (hours × hourly pay + supplies + monthly costs / grooms) × (1 + margin)
 *   rounded up to the nearest $5.
 */

type Size = { id: string; label: string; hours: number };

const START_SIZES: Size[] = [
  { id: "xs", label: "Small (up to 25 lb)", hours: 1.5 },
  { id: "md", label: "Medium (26–50 lb)", hours: 2 },
  { id: "lg", label: "Large (51–90 lb)", hours: 2.5 },
  { id: "xl", label: "Extra large (90+ lb)", hours: 3 },
];

const roundUp = (n: number, to: number) => Math.ceil(n / to) * to;

export default function GroomingPriceCalculator() {
  const [pay, setPay] = useState(35);
  const [monthly, setMonthly] = useState(900);
  const [grooms, setGrooms] = useState(80);
  const [supplies, setSupplies] = useState(6);
  const [margin, setMargin] = useState(15);
  const [bathShare, setBathShare] = useState(60);
  const [roundTo, setRoundTo] = useState(5);
  const [sizes, setSizes] = useState<Size[]>(START_SIZES);

  const overhead = grooms > 0 ? monthly / grooms : 0;
  const m = 1 + margin / 100;
  const priceFor = (hours: number) => roundUp((hours * pay + supplies + overhead) * m, roundTo || 1);
  const rows = sizes.map((s) => ({
    ...s,
    full: priceFor(s.hours),
    bath: priceFor((s.hours * bathShare) / 100),
  }));
  const extra15 = roundUp((pay / 4) * m, roundTo || 1);
  const hourCost = pay + (grooms > 0 ? (overhead + supplies) / ((sizes.reduce((a, s) => a + s.hours, 0) / sizes.length) || 1) : 0);

  const priceList = [
    ...rows.map((r) => `Full Groom: ${r.label}: from ${money(r.full)}`),
    ...rows.map((r) => `Bath & Tidy: ${r.label}: from ${money(r.bath)}`),
    `De-matting / extra time: ${money(extra15)} per 15 minutes`,
  ].join("\n");

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className={toolCard}>
        <h2 className="text-xl font-bold">Your numbers</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <NumberField label="Pay you want per hour" value={pay} onChange={setPay} prefix="$" hint="What your time is worth, before costs." />
          <NumberField label="Profit margin" value={margin} onChange={setMargin} suffix="%" hint="Kept for slow weeks, new equipment, savings." />
          <NumberField label="Monthly business costs" value={monthly} onChange={setMonthly} prefix="$" hint="Van or salon, insurance, phone, software, ads." />
          <NumberField label="Grooms per month" value={grooms} onChange={setGrooms} step="1" hint="Your usual number, not your best month." />
          <NumberField label="Supplies per groom" value={supplies} onChange={setSupplies} prefix="$" hint="Shampoo, blades, towels, treats, water." />
          <NumberField label="Bath & tidy takes" value={bathShare} onChange={setBathShare} suffix="% of a full groom" />
        </div>

        <h3 className="mt-6 font-semibold">Time for a full groom</h3>
        <div className="mt-3 space-y-3">
          {sizes.map((s, i) => (
            <div key={s.id} className="grid grid-cols-[minmax(0,1fr)_7.5rem] items-center gap-3">
              <input
                className={toolInput}
                value={s.label}
                aria-label="Size name"
                onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
              />
              <select
                className={toolInput}
                aria-label={`Hours for ${s.label}`}
                value={s.hours}
                onChange={(e) => setSizes(sizes.map((x, j) => (j === i ? { ...x, hours: Number(e.target.value) } : x)))}
              >
                {[0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.75, 3, 3.5, 4, 4.5, 5].map((h) => (
                  <option key={h} value={h}>
                    {h} h
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
        <label className="mt-5 block max-w-[12rem]">
          <span className={toolLabel}>Round prices up to</span>
          <select className={toolInput} value={roundTo} onChange={(e) => setRoundTo(Number(e.target.value))}>
            <option value={1}>$1</option>
            <option value={5}>$5</option>
            <option value={10}>$10</option>
          </select>
        </label>
      </div>

      <div className="flex flex-col gap-6">
        <div className={`${toolCard} border-teal-200`}>
          <h2 className="text-xl font-bold">Suggested prices</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-200 text-sm text-slate-500">
                  <th className="py-2 pr-3 font-medium">Size</th>
                  <th className="py-2 pr-3 font-medium">Full groom</th>
                  <th className="py-2 font-medium">Bath &amp; tidy</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-b border-slate-100 last:border-0">
                    <td className="py-3 pr-3 text-slate-800">{r.label}</td>
                    <td className="py-3 pr-3 text-2xl font-extrabold text-teal-800">{money(r.full)}</td>
                    <td className="py-3 text-xl font-bold text-slate-800">{money(r.bath)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
            Matting or extra time: charge about <strong>{money(extra15)} per 15 minutes</strong>, so a 45-minute de-matting adds{" "}
            {money(extra15 * 3)}.
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-slate-500">Business costs per groom</dt>
              <dd className="text-lg font-bold">{money(Math.round(overhead * 100) / 100)}</dd>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <dt className="text-slate-500">Your real cost per hour</dt>
              <dd className="text-lg font-bold">{money(Math.round(hourCost))}</dd>
            </div>
          </dl>
        </div>

        <div className={toolCard}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Your price list</h2>
            <CopyButton text={priceList} />
          </div>
          <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-sm text-slate-800">{priceList}</pre>
          <p className="mt-3 text-xs text-slate-500">
            Suggestions only: check them against what groomers near you charge, and adjust for your experience and area.
          </p>
        </div>
      </div>
    </div>
  );
}
