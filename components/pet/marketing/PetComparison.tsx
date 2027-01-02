import Link from "next/link";

import { FREE_BOOKINGS } from "@/app/lib/petPlans";

/*
 * /pet-grooming: SimpleBookMe Pro next to MoeGo, DaySmart Pet and Gingr.
 *
 * Facts about other products come only from their public websites and
 * pricing pages (and reviews of them), as of COMPARED_ON. Rows where
 * they're better are included on purpose. Where a feature isn't listed
 * publicly, the cell says "not listed" rather than claiming it doesn't
 * exist. Re-check every few months: prices change.
 */

export const COMPARED_ON = "January 2027";

type Mark = "yes" | "paid" | "partial" | "no" | "unlisted";
type Cell = { mark: Mark; note?: string; price?: 1 | 2 | 3 | 4 }; // price: $ to $$$$, cheapest to most expensive
type Row = { feature: string; cells: [Cell, Cell, Cell, Cell] };

const COLUMNS = ["SimpleBookMe Pro", "MoeGo", "DaySmart Pet", "Gingr"];

const ROWS: Row[] = [
  {
    feature: "Price per month",
    cells: [
      { mark: "yes", price: 1 },
      { mark: "paid", price: 3, note: "Per van or per location" },
      { mark: "paid", price: 2 },
      { mark: "paid", price: 4, note: "Grooming plan" },
    ],
  },
  {
    feature: "Free to start",
    cells: [
      { mark: "yes", note: `First ${FREE_BOOKINGS} bookings, no card` },
      { mark: "no", note: "No free plan" },
      { mark: "yes", note: "14-day trial" },
      { mark: "unlisted", note: "Demo first" },
    ],
  },
  {
    feature: "Online booking and automatic reminders",
    cells: [{ mark: "yes" }, { mark: "yes" }, { mark: "yes" }, { mark: "yes" }],
  },
  {
    feature: "Text reminders (SMS)",
    cells: [
      { mark: "partial", note: "Canada only (Pro Plus); email everywhere" },
      { mark: "yes", note: "Texts included" },
      { mark: "yes", note: "Texts included" },
      { mark: "paid", note: "Add-on" },
    ],
  },
  {
    feature: "Two-way texting with clients",
    cells: [
      { mark: "partial", note: "Canada only (Pro Plus)" },
      { mark: "yes" },
      { mark: "paid", note: "Higher plan" },
      { mark: "paid", note: "Add-on" },
    ],
  },
  {
    feature: "Route optimization for mobile groomers",
    cells: [
      { mark: "yes", note: "Shorter order, clients accept in one tap" },
      { mark: "yes" },
      { mark: "partial", note: "Maps and directions" },
      { mark: "unlisted" },
    ],
  },
  {
    feature: "Earnings reports by week, month and year",
    cells: [{ mark: "yes" }, { mark: "yes" }, { mark: "yes" }, { mark: "yes" }],
  },
  {
    feature: "Commissions, tips and hourly pay for your team",
    cells: [
      { mark: "yes", note: "A new rate never changes past pay. Small fee per groomer" },
      { mark: "yes", note: "A new rate recalculates past pay" },
      { mark: "paid", note: "Higher plan" },
      { mark: "partial", note: "Payroll and hours" },
    ],
  },
  {
    feature: "Expenses, real profit and tax set-aside",
    cells: [
      { mark: "yes", note: "Monthly repeats, profit after team pay" },
      { mark: "unlisted", note: "Through QuickBooks" },
      { mark: "paid", note: "Expense tracking on top plan" },
      { mark: "unlisted", note: "Through QuickBooks" },
    ],
  },
  {
    feature: "Sales tax report",
    cells: [
      { mark: "yes", note: "Canada (GST/HST, QST, PST) and VAT/GST estimate" },
      { mark: "partial", note: "Tax synced to QuickBooks" },
      { mark: "yes", note: "Sales tax report" },
      { mark: "partial", note: "In sales receipt report" },
    ],
  },
  {
    feature: "Year-end file for your accountant",
    cells: [
      { mark: "yes", note: "One CSV, plus a January summary email" },
      { mark: "unlisted" },
      { mark: "unlisted" },
      { mark: "unlisted" },
    ],
  },
  {
    feature: "QuickBooks connection",
    cells: [
      { mark: "no", note: "CSV exports your accountant can import" },
      { mark: "yes", note: "Automatic sync" },
      { mark: "paid", note: "Add-on on some plans" },
      { mark: "partial", note: "File export via a paid third-party app" },
    ],
  },
  {
    feature: "Native phone app",
    cells: [
      { mark: "no", note: "Works in your phone's browser, add to home screen" },
      { mark: "yes" },
      { mark: "yes" },
      { mark: "yes" },
    ],
  },
  {
    feature: "Card terminal / Tap to Pay built in",
    cells: [
      { mark: "no", note: "Use your own terminal; online card payments included" },
      { mark: "yes" },
      { mark: "yes" },
      { mark: "yes" },
    ],
  },
  {
    feature: "Daycare and boarding",
    cells: [
      { mark: "no", note: "Made for grooming only" },
      { mark: "paid", note: "Custom pricing" },
      { mark: "paid", note: "Add-on" },
      { mark: "yes" },
    ],
  },
];

const MARKS: Record<Mark, { symbol: string; label: string; className: string }> = {
  yes: { symbol: "✓", label: "Included", className: "bg-emerald-100 text-emerald-700" },
  paid: { symbol: "+", label: "Costs more: a higher plan or an add-on", className: "bg-amber-100 text-amber-800" },
  partial: { symbol: "◐", label: "Partly", className: "bg-sky-100 text-sky-700" },
  no: { symbol: "✗", label: "Not available", className: "bg-rose-100 text-rose-700" },
  unlisted: { symbol: "—", label: "Not listed on their website", className: "bg-slate-100 text-slate-500" },
};

/* Price: $ to $$$$ (filled up to the level), then the actual price. */
function Price({ cell }: { cell: Cell }) {
  const level = cell.price ?? 1;
  const labels = ["", "Least expensive", "Less expensive", "More expensive", "Most expensive"];
  return (
    <div className="flex flex-col gap-1">
      <span aria-label={labels[level]} title={labels[level]} className="text-lg font-extrabold tracking-wider">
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

function Mark({ cell }: { cell: Cell }) {
  if (cell.price) return <Price cell={cell} />;
  const m = MARKS[cell.mark];
  return (
    <div className="flex items-start gap-2">
      <span aria-label={m.label} title={m.label} className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-sm font-bold ${m.className}`}>
        {m.symbol}
      </span>
      {cell.note && <span className="text-sm leading-5 text-slate-600">{cell.note}</span>}
    </div>
  );
}

export default function PetComparison({ pricingHref, setupHref }: { pricingHref: string; setupHref: string }) {
  return (
    <section id="compare" className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-sm font-semibold uppercase tracking-widest text-teal-700">How we compare</span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-balance md:text-4xl">SimpleBookMe Pro vs MoeGo, DaySmart Pet and Gingr</h2>
          <p className="mt-3 text-lg text-slate-600">
            The grooming essentials for a fraction of the price. Here&apos;s an honest side-by-side, including where the others do more.
          </p>
        </div>

        <p className="mt-8 text-right text-sm font-medium text-slate-500 sm:hidden">Swipe to compare →</p>
        <div className="mt-2 overflow-x-auto rounded-2xl border border-slate-200 shadow-sm sm:mt-10">
          <table className="w-full min-w-[800px] border-collapse text-left">
            <caption className="sr-only">Pet grooming software compared: SimpleBookMe Pro, MoeGo, DaySmart Pet and Gingr</caption>
            <thead>
              <tr className="bg-slate-50">
                <th scope="col" className="sticky left-0 z-10 w-32 bg-slate-50 px-3 py-4 text-sm font-semibold text-slate-500 sm:w-56 sm:px-4">
                  Feature
                </th>
                {COLUMNS.map((c, i) => (
                  <th key={c} scope="col" className={`px-4 py-4 text-base font-bold ${i === 0 ? "bg-teal-50 text-teal-800" : "text-slate-900"}`}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r) => (
                <tr key={r.feature} className="border-t border-slate-200 align-top">
                  <th scope="row" className="sticky left-0 z-10 bg-white px-3 py-4 text-sm font-semibold text-slate-900 shadow-[1px_0_0_#e2e8f0] sm:px-4 sm:text-[15px]">
                    {r.feature}
                  </th>
                  {r.cells.map((cell, i) => (
                    <td key={i} className={`min-w-[170px] px-4 py-4 ${i === 0 ? "bg-teal-50/60" : ""}`}>
                      <Mark cell={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <ul className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-600">
          {(Object.keys(MARKS) as Mark[]).map((k) => (
            <li key={k} className="flex items-center gap-1.5">
              <span className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold ${MARKS[k].className}`}>{MARKS[k].symbol}</span>
              {MARKS[k].label}
            </li>
          ))}
        </ul>

        <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-5 text-slate-500">
          Based on each company&apos;s public website, pricing and reviews as of {COMPARED_ON}. Price levels compare each entry plan that fits a grooming
          business, and prices can change. MoeGo, DaySmart Pet and Gingr are trademarks of their owners; we&apos;re not affiliated with them. Something out of date?
          Tell us at{" "}
          <a href="mailto:support@simplebookme.com" className="underline">
            support@simplebookme.com
          </a>{" "}
          and we&apos;ll fix it.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={setupHref} className="rounded-xl bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800">
            Start free: {FREE_BOOKINGS} grooms on us
          </Link>
          <Link href={pricingHref} className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-900 hover:bg-slate-50">
            See all Pro features
          </Link>
        </div>
      </div>
    </section>
  );
}
