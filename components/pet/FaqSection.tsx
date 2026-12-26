import type { CustomerConfig } from "@/app/lib/customerConfig";
import SectionTitle from "@/components/pet/SectionTitle";
import { pick } from "@/app/lib/i18n";
import { home } from "@/app/lib/i18n/text/home";

/*
 * Pet grooming homepage, last section (every plan, optional): the owner's
 * own questions and answers (homepage.faq, up to 5, editor About tab).
 * Each question opens with the + beside it.
 */

export const MAX_FAQ = 5;

/* The questions with both a question and an answer. */
export function faqItems(customer: Pick<CustomerConfig, "homepage">) {
  return (customer.homepage?.faq ?? [])
    .map((f) => ({ q: f.q?.trim() ?? "", a: f.a?.trim() ?? "" }))
    .filter((f) => f.q && f.a)
    .slice(0, MAX_FAQ);
}

export default function FaqSection({ customer }: { customer: CustomerConfig }) {
  const items = faqItems(customer);
  if (!items.length) return null;

  return (
    <section className="px-5 py-16 sm:px-6 sm:py-20">
      <SectionTitle>{pick(home, customer).qa}</SectionTitle>
      <div className="mx-auto mt-10 max-w-3xl space-y-3">
        {items.map((f, i) => (
          <details key={i} className="group rounded-2xl bg-white shadow-sm ring-1 ring-black/5 open:ring-indigo-200">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-start font-semibold text-gray-900 [&::-webkit-details-marker]:hidden">
              <span>{f.q}</span>
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-xl font-bold leading-none text-indigo-600 transition-transform duration-200 group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="whitespace-pre-line px-5 pb-5 leading-relaxed text-gray-700">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
