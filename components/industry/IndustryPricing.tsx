import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import {
  formatMonthly,
  planSummary,
  setupHref,
  type Industry,
} from "@/app/lib/industries";

/*
 * Pricing page for one industry (/detailing/pricing etc.). Each
 * industry has its own plan and price in app/lib/industries.ts; the
 * generic /pricing page is not used for these industries.
 */
export default function IndustryPricing({ industry }: { industry: Industry }) {
  const { accent, plan } = industry;
  const price = formatMonthly(plan);

  const faq = [
    {
      q: "How does the free trial work?",
      a: `Create your booking page and use everything for ${plan.trialDays} days, free. After the trial, the plan is ${price}/month.`,
    },
    {
      q: "Is there a contract or setup fee?",
      a: "No. You pay month to month and can cancel anytime. There's no setup fee and no commission on your bookings.",
    },
    {
      q: "Do my clients pay anything to book?",
      a: "No. Booking with you is free for your clients.",
    },
    {
      q: "Can I change my page after it's live?",
      a: "Yes. Edit your services, prices, photos and hours whenever you like.",
    },
  ];

  return (
    <div className="bg-stone-50 text-slate-900">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: `SimpleBookMe for ${industry.shortName}`,
          applicationCategory: "BusinessApplication",
          operatingSystem: "Web",
          url: `https://simplebookme.com${industry.path}`,
          offers: {
            "@type": "Offer",
            price: plan.monthlyPrice.toFixed(2),
            priceCurrency: "USD",
            priceSpecification: {
              "@type": "UnitPriceSpecification",
              price: plan.monthlyPrice.toFixed(2),
              priceCurrency: "USD",
              billingDuration: "P1M",
              unitCode: "MON",
            },
          },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faq.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }}
      />

      <section className="mx-auto flex max-w-3xl flex-col items-center gap-4 px-6 pb-12 pt-14 text-center md:pt-20">
        <span
          className={`text-sm font-semibold uppercase tracking-widest ${accent.text}`}
        >
          Pricing for {industry.shortName}
        </span>
        <h1 className="text-4xl font-extrabold tracking-tight text-balance md:text-5xl">
          One plan. Everything included.
        </h1>
        <p className="max-w-xl text-lg text-slate-700">
          Start free for {plan.trialDays} days. After that, one low monthly
          price with no contract and no commission on your bookings.
        </p>
      </section>

      <section className="mx-auto max-w-md px-6 pb-20">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_24px_48px_-24px_rgba(17,24,39,0.25)]">
          <div className="flex flex-col gap-2 border-b border-slate-100 p-8">
            <h2 className="text-lg font-semibold">{plan.name}</h2>
            <div className="flex items-baseline gap-1.5">
              <span className="text-5xl font-extrabold tracking-tight">
                {price}
              </span>
              <span className="text-slate-600">USD / month</span>
            </div>
            <span
              className={`mt-1 w-fit rounded-full px-3 py-1 text-sm font-semibold ${accent.soft} ${accent.softText}`}
            >
              {plan.trialDays}-day free trial
            </span>
          </div>

          <ul className="flex flex-col gap-3 p-8">
            {industry.features.map((feature) => (
              <li key={feature} className="flex gap-3 text-[15px]">
                <span aria-hidden="true" className={`font-bold ${accent.text}`}>
                  ✓
                </span>
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-3 px-8 pb-8">
            <Link
              href={setupHref(industry)}
              className={`rounded-xl px-6 py-4 text-center font-semibold text-white transition ${accent.bg} ${accent.bgHover}`}
            >
              Create your free booking page
            </Link>
            <span className="text-center text-sm text-slate-500">
              {planSummary(plan)} · Cancel anytime
            </span>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-500">
          <Link
            href={industry.path}
            className={`underline ${accent.text} ${accent.textHover}`}
          >
            See how it works for {industry.shortName}
          </Link>
        </p>
      </section>

      <section className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-3xl flex-col gap-6 px-6 py-20">
          <h2 className="text-3xl font-bold tracking-tight">Pricing questions</h2>
          {faq.map((item, i) => (
            <div
              key={item.q}
              className={`flex flex-col gap-1.5 ${
                i < faq.length - 1 ? "border-b border-slate-200 pb-5" : ""
              }`}
            >
              <h3 className="text-lg font-semibold">{item.q}</h3>
              <p className="text-base text-slate-600">{item.a}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
