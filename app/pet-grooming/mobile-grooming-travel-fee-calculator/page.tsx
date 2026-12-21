import type { Metadata } from "next";

import ToolPage from "@/components/pet/tools/ToolPage";
import TravelFeeCalculator from "@/components/pet/tools/TravelFeeCalculator";

const PATH = "/pet-grooming/mobile-grooming-travel-fee-calculator";
const URL = `https://simplebookme.com${PATH}`;
const TITLE = "Mobile Grooming Travel Fee Calculator | SimpleBookMe";
const DESCRIPTION =
  "Free travel fee calculator for mobile dog groomers. See what each km or mile really costs (fuel, van wear and your driving time) and get a fair \"free within X, then $Y per km\" travel fee.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: URL, siteName: "SimpleBookMe", type: "website",
    images: [{ url: "https://simplebookme.com/images/pet/og-route-optimization.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <ToolPage
      path={PATH}
      name="Mobile grooming travel fee calculator"
      h1="Mobile grooming travel fee calculator"
      intro="Every km you drive costs fuel, wear on your van and your time. Find out what a trip really costs you and set a travel fee that's fair to clients and to you. Works in km or miles."
      cta={{
        title: "Let clients see your travel fee before they book",
        text: "With SimpleBookMe, clients enter their address and see your travel fee automatically. Drive time is blocked on your calendar, and Optimize my route shortens your day.",
      }}
      guide={
        <>
          <h2>How the travel fee is worked out</h2>
          <p>
            The cost of each km (or mile) is your <strong>van cost</strong> (fuel plus wear and maintenance) plus{" "}
            <strong>your time</strong> behind the wheel (your hourly pay divided by your average speed). If you drive to a far
            client and back, both directions count.
          </p>
          <p>
            Most clients accept a fee more easily when nearby visits are free. Pick a small free zone around your base, then
            charge per km beyond it. That&apos;s the same &quot;free within X, then $Y per km&quot; setting you can use in
            SimpleBookMe.
          </p>
          <h2>Ways to keep driving costs down</h2>
          <p>
            Group clients by area on set days (for example, Burnaby on Tuesdays), book neighbours back to back, and set a
            maximum distance you&apos;ll travel. A shorter route means more grooms per day, which earns more than any travel
            fee.
          </p>
        </>
      }
      faq={[
        {
          q: "How much should a mobile groomer charge for travel?",
          a: "Start from your real cost per km (fuel, van wear and your driving time), which this calculator works out. Many groomers make the first few km free and charge per km after that.",
        },
        {
          q: "Should I charge for the drive back?",
          a: "For one-off trips to far-away clients, yes: you have to drive back. If you usually go straight on to another client nearby, count one way only.",
        },
        {
          q: "Is a flat travel fee better than per km?",
          a: "A flat fee is simple but overcharges close clients and undercharges far ones. A free zone plus a per-km rate is fairer and easy to explain.",
        },
        {
          q: "How do I show my travel fee to clients?",
          a: "Put it on your price list and booking page. With SimpleBookMe, clients type their address when booking and see the fee before they confirm.",
        },
      ]}
    >
      <TravelFeeCalculator />
    </ToolPage>
  );
}
