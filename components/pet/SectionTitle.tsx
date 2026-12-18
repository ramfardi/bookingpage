import type { ReactNode } from "react";

/*
 * Pet grooming homepage section titles: the SimpleBookMe landing page's
 * "EASY BOOKING" label style (indigo, uppercase, wide letter spacing),
 * larger. No subtitle underneath.
 */
export default function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <h2 className="text-center text-xl font-semibold uppercase tracking-[0.25em] text-indigo-600 sm:text-2xl md:text-3xl">
      {children}
    </h2>
  );
}

/* Photo descriptions: the landing page's light italic quote style, smaller. */
export const captionClass = "font-light italic text-gray-900";
