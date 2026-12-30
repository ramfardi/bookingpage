import Link from "next/link";
import JsonLd from "@/components/JsonLd";
import PlanCards from "@/components/billing/PlanCards";
import { PET_PLANS } from "@/app/lib/petPlans";
import { CREATE_NOTE } from "@/app/lib/petFeaturePages";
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
  const tiered = industry.slug === "pet-grooming";

  const faq = [
    tiered
      ? {
          q: "How do the 100 free grooms work?",
          a: `Create your booking page with no card and no login. Your first ${plan.freeBookings} bookings are free with every Pro feature, for up to ${plan.trialDays} days. Cancelled bookings don't count. Then choose Basic (${formatMonthly({ ...plan, monthlyPrice: PET_PLANS.basic.monthlyPrice })}/month) or Pro (${formatMonthly({ ...plan, monthlyPrice: PET_PLANS.pro.monthlyPrice })}/month). If you don't choose a plan, your website stays online but online booking pauses until you do.`,
        }
      : {
          q: "How does the free trial work?",
          a: `Create your booking page and use everything for ${plan.trialDays} days, free. After the trial, the plan is ${price}/month.`,
        },
    ...(tiered
      ? [
          {
            q: "What's the difference between Basic and Pro?",
            a: "Basic has everything to take bookings online: your website, smart calendar, confirmations and reminders, rebook reminders, deposits and cancellation requests. Pro adds the tools to run your business: client and pet profiles with full history, invoices and card payments with tips, recurring visits, report cards, your shop, and for mobile groomers the route map and route optimization.",
          },
          {
            q: "Do you take a cut of my payments?",
            a: "No. Card payments and tips go straight to your own Stripe account, and deposits and shop \"Buy now\" links use your own Stripe, Square or PayPal link. Only your payment provider's usual fees apply.",
          },
          {
            q: "What happens if I move from Pro to Basic?",
            a: "Your website, bookings, clients and visit history are all kept. Pro tools such as Clients, Route and your shop pause until you switch back, and everything is still there when you do.",
          },
          {
            q: "Does it work for salons, not just mobile groomers?",
            a: "Yes. Mobile features are optional: turn them off and you get the same booking, client and payment tools for a salon or home studio.",
          },
          {
            q: "Can I switch plans or cancel?",
            a: "Yes, anytime from Subscription in your editor. Switching is prorated, and if you cancel your plan stays on until the end of the month you paid for.",
          },
          {
            q: "Which currency and taxes?",
            a: "Pay in US or Canadian dollars. Sales tax such as GST/HST is added at checkout based on your billing address.",
          },
        ]
      : []),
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
          offers: tiered
            ? {
                "@type": "AggregateOffer",
                lowPrice: PET_PLANS.basic.monthlyPrice.toFixed(2),
                highPrice: PET_PLANS.pro.monthlyPrice.toFixed(2),
                priceCurrency: "USD",
                offerCount: 2,
              }
            : {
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
          {tiered ? "Simple plans. No commission." : "One plan. Everything included."}
        </h1>
        <p className="max-w-xl text-lg text-slate-700">
          {tiered
            ? `Your first ${plan.freeBookings} grooms are free, with every Pro feature. No card, no login. Then pick the plan that fits: no contract, cancel anytime.`
            : `Start free for ${plan.trialDays} days. After that, one low monthly price with no contract and no commission on your bookings.`}
        </p>
        {tiered && <p className="text-[15px] font-medium text-slate-700">✓ {CREATE_NOTE}</p>}
      </section>

      {tiered && (
        <section className="mx-auto max-w-4xl px-6 pb-20">
          <PlanCards
            action={(key) => (
              <Link
                href={key === "proplus" ? `${setupHref(industry)}&plan=proplus` : setupHref(industry)}
                className={`block rounded-xl px-6 py-4 text-center font-semibold transition ${
                  key === "pro"
                    ? `text-white ${accent.bg} ${accent.bgHover}`
                    : `border ${accent.border} ${accent.text} hover:bg-teal-50`
                }`}
              >
                {key === "proplus" ? "Set up, then activate Pro Plus" : `Start free: ${plan.freeBookings} grooms on us`}
              </Link>
            )}
          />
          <p className="mt-6 text-center text-sm text-slate-500">
            Prices in USD or CAD, plus applicable tax · Switch or cancel anytime ·{" "}
            <Link href={industry.path} className={`underline ${accent.text} ${accent.textHover}`}>
              See how it works for {industry.shortName}
            </Link>
          </p>
        </section>
      )}

      {!tiered && (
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
      )}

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
