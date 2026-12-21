import type { Metadata } from "next";

import GroomingPriceCalculator from "@/components/pet/tools/GroomingPriceCalculator";
import ToolPage from "@/components/pet/tools/ToolPage";

const PATH = "/pet-grooming/dog-grooming-price-calculator";
const URL = `https://simplebookme.com${PATH}`;
const TITLE = "Dog Grooming Price Calculator: Prices by Size | SimpleBookMe";
const DESCRIPTION =
  "Free dog grooming price calculator. Get full-groom and bath prices for small, medium, large and XL dogs from your time, costs and the pay you want, plus a de-matting rate and a price list to copy.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, siteName: "SimpleBookMe", type: "website",
    images: [{ url: "https://simplebookme.com/images/pet/og-pet-grooming.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <ToolPage
      path={PATH}
      name="Dog grooming price calculator"
      h1="Dog grooming price calculator"
      intro="Work out what to charge for each dog size from your own time and costs, so every groom pays you properly. Change any number and the prices update instantly."
      cta={{
        title: "Put these prices on your own booking page",
        text: "SimpleBookMe shows owners an instant price for their dog's size, coat and add-ons, then lets them book you online. Rebook reminders and invoices included.",
      }}
      guide={
        <>
          <h2>How the prices are worked out</h2>
          <p>
            Each price covers three things: <strong>your time</strong> (hours for that size × the pay you want per hour),{" "}
            <strong>supplies</strong> used on the groom, and a share of your <strong>monthly business costs</strong> (your
            costs divided by the grooms you do in a month). A profit margin is added on top, and the result is rounded up.
          </p>
          <p>
            Bath &amp; tidy uses the same formula with less time. De-matting and extra time are priced per 15 minutes, so a
            badly matted doodle pays for the extra work instead of eating into your day.
          </p>
          <h2>Tips for pricing your grooms</h2>
          <p>
            Price by time, not just by weight: a 20 lb doodle can take longer than a 60 lb lab. Use &quot;from&quot; prices
            on your price list, and tell owners upfront that matting, behaviour and coat condition can add time. Review your
            prices once a year, when your costs go up.
          </p>
        </>
      }
      faq={[
        {
          q: "How much should I charge for dog grooming?",
          a: "Enough to cover your time, supplies and business costs with some profit left. For most groomers that means pricing by size and coat, with extra charges for matting. Enter your own numbers in the calculator to see the prices that work for your business.",
        },
        {
          q: "Should I charge by weight or by breed?",
          a: "Size bands (small, medium, large, extra large) are the simplest for owners to understand. Add a coat surcharge or a per-15-minute rate for doodles, double coats and matting, since those take far longer than the weight suggests.",
        },
        {
          q: "How do I charge for matted dogs?",
          a: "Charge for the extra time, for example a set amount per 15 minutes of de-matting. Say so in your price list and grooming policy, so owners aren't surprised.",
        },
        {
          q: "Do mobile groomers charge more?",
          a: "Usually yes: the van, fuel and driving time are real costs. Include the van in your monthly costs here, and add a travel fee for far-away clients. Our travel fee calculator helps with that.",
        },
      ]}
    >
      <GroomingPriceCalculator />
    </ToolPage>
  );
}
