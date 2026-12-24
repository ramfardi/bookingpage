import type { CustomerConfig } from "@/app/lib/customerConfig";
import { chosenAmenities } from "@/app/lib/petAmenities";
import SectionTitle from "@/components/pet/SectionTitle";
import { pick } from "@/app/lib/i18n";
import { home } from "@/app/lib/i18n/text/home";

/*
 * Pet grooming homepage, under the price list (optional): the amenities the
 * owner ticked in the editor (homepage.amenities), as a row of badges.
 */
export default function AmenitiesSection({ customer }: { customer: CustomerConfig }) {
  const items = chosenAmenities(customer.homepage?.amenities);
  if (!items.length) return null;
  const tx = pick(home, customer);

  return (
    <section className="px-5 py-16 sm:px-6 sm:py-20">
      <SectionTitle>{tx.amenities}</SectionTitle>
      <ul className="mx-auto mt-10 flex max-w-5xl flex-wrap justify-center gap-3">
        {items.map((a) => (
          <li
            key={a.id}
            className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-gray-800 shadow-sm ring-1 ring-black/5 sm:text-base"
          >
            <span aria-hidden="true" className="text-lg">{a.emoji}</span>
            {tx.amenityLabels[a.id] ?? a.label}
          </li>
        ))}
      </ul>
    </section>
  );
}
