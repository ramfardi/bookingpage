import type { Metadata } from "next";
import { customerPageMetadata } from "@/app/lib/customerMetadata";

// simplebookme.com/pricing
const marketingMetadata: Metadata = {
  title: "Pricing | Free Booking Website, $9.99 One-Time Tools | SimpleBookMe",
  description:
    "The SimpleBookMe booking website is free. Availability Page, Pricing Page and Cleaning Quote Generator each include a 14-day free trial, then a one-time $9.99 USD payment. No subscriptions.",

  keywords: [
    "booking website pricing",
    "free booking website",
    "no subscription website builder",
    "small business website cost",
    "booking system pricing",
    "affordable booking website",
    "website builder without monthly fee",
    "service business website pricing",
    "free booking website for small business",
    "one-time payment business tools",
  ],

  alternates: {
    canonical: "https://simplebookme.com/pricing",
  },

  openGraph: {
    title: "SimpleBookMe Pricing | Free Booking Website",
    description:
      "Create your booking website for free. Optional tools are a one-time $9.99 after a 14-day free trial. No recurring fees.",
    url: "https://simplebookme.com/pricing",
    siteName: "SimpleBookMe",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "SimpleBookMe Pricing",
    description:
      "Free booking website. Optional tools are a one-time $9.99. No subscriptions or hidden fees.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

// On a customer subdomain ({sub}.simplebookme.com/pricing) use the
// customer's own title, description, canonical and link preview.
export async function generateMetadata(): Promise<Metadata> {
  return customerPageMetadata("pricing", marketingMetadata);
}

export default function PricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}