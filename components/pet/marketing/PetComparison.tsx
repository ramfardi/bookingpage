import Link from "next/link";

import { COMPARISON_EN, type ComparisonCell, type ComparisonData, type Mark } from "@/app/lib/comparisons";

/*
 * "How we compare": SimpleBookMe Pro next to three other grooming tools
 * (app/lib/comparisons.ts has the content per marketing site and the rules
 * for it). Price: $ to $$$$; everything else a mark and a short note.
 */

export const COMPARED_ON = COMPARISON_EN.comparedOn;

const MARK_STYLE: Record<Mark, { symbol: string; className: string }> = {
  yes: { symbol: "✓", className: "bg-emerald-100 text-emerald-700" },
  paid: { symbol: "+", className: "bg-amber-100 text-amber-800" },
  partial: { symbol: "◐", className: "bg-sky-100 text-sky-700" },
  no: { symbol: "✗", className: "bg-rose-100 text-rose-700" },
  unlisted: { symbol: "—", className: "bg-slate-100 text-slate-500" },
};

function Price({ cell, labels }: { cell: ComparisonCell; labels: ComparisonData["text"]["priceLevels"] }) {
  const level = cell.price ?? 1;
  return (
    <div className="flex flex-col gap-1">
      <span aria-label={labels[level - 1]} title={labels[level - 1]} className="text-lg font-extrabold tracking-wider">
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className={i <= level ? (level === 1 ? "text-emerald-600" : level >= 3 ? "text-rose-600" : "text-amber-600") : "text-slate-200"}>
            $
          </span>
        ))}
      </span>
      {cell.note && <span className="text-sm leading-5 text-slate-600">{cell.note}</span>}
    </div>
  );
}

function CellView({ cell, data }: { cell: ComparisonCell; data: ComparisonData }) {
  if (cell.price) return <Price cell={cell} labels={data.text.priceLevels} />;
  const m = MARK_STYLE[cell.mark];
  const label = data.text.marks[cell.mark];
  return (
    <div className="flex items-start gap-2">
      <span aria-label={label} title={label} className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${m.className}`}>
        {m.symbol}
      </span>
      {cell.note && <span className="text-sm leading-5 text-slate-600">{cell.note}</span>}
    </div>
  );
}

export default function PetComparison({
  data = COMPARISON_EN,
  pricingHref,
  setupHref,
  fullPageHref,
}: {
  data?: ComparisonData;
  pricingHref: string;
  setupHref: string;
  fullPageHref?: string;
}) {
  const tx = data.text;
  return (
    <section id="compare" lang={data.lang} className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">{tx.eyebrow}</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-balance md:text-4xl">{tx.h2}</h2>
          <p className="mt-3 text-lg text-slate-600">{tx.intro}</p>
        </div>

        <p className="mt-8 text-right text-sm font-medium text-slate-500 sm:hidden">{tx.swipe}</p>
        <div className="mt-2 overflow-x-auto rounded-2xl border border-slate-200 shadow-sm sm:mt-10">
          <table className="w-full min-w-[800px] border-collapse text-left">
            <caption className="sr-only">{tx.caption}</caption>
            <thead>
              <tr className="bg-slate-50">
                <th scope="col" className="sticky left-0 z-10 w-32 bg-slate-50 px-3 py-4 text-sm font-semibold text-slate-500 sm:w-56 sm:px-4">
                  {tx.feature}
                </th>
                {data.columns.map((c, i) => (
                  <th key={c} scope="col" className={`px-4 py-4 text-base font-bold ${i === 0 ? "bg-teal-50 text-teal-800" : "text-slate-900"}`}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.feature} className="border-t border-slate-200 align-top">
                  <th scope="row" className="sticky left-0 z-10 bg-white px-3 py-4 text-sm font-semibold text-slate-900 shadow-[1px_0_0_#e2e8f0] sm:px-4 sm:text-[15px]">
                    {r.feature}
                  </th>
                  {r.cells.map((cell, i) => (
                    <td key={i} className={`min-w-[170px] px-4 py-4 ${i === 0 ? "bg-teal-50/60" : ""}`}>
                      <CellView cell={cell} data={data} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-600">
          {(Object.keys(MARK_STYLE) as Mark[]).map((k) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${MARK_STYLE[k].className}`}>{MARK_STYLE[k].symbol}</span>
              {tx.marks[k]}
            </li>
          ))}
        </ul>

        <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-5 text-slate-500">
          {tx.footnote}{" "}
          <a href="mailto:support@simplebookme.com" className="underline">
            support@simplebookme.com
          </a>{" "}
          {tx.footnoteAfter}
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={setupHref} className="rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800">
            {tx.startFree}
          </Link>
          <Link href={pricingHref} className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-900 hover:bg-slate-50">
            {tx.allFeatures}
          </Link>
          {fullPageHref && (
            <Link href={fullPageHref} className="rounded-xl px-6 py-3 font-semibold text-teal-700 underline hover:text-teal-900">
              {tx.fullPage}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
