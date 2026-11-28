import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Small Business Setup Guides: Google Maps, Business Email, Pricing & First Clients",
    description:
      "Free beginner guides for small service businesses: get on Google Maps, create a business email, set your prices, accept payments, advertise and win your first clients.",
    keywords: [
      "small business setup guide",
      "service business guide",
      "small business checklist",
      "create business email",
      "google workspace email",
      "small business setup",
      "local business google maps",
      "online booking for small business",
    ],
    alternates: {
      canonical: "https://simplebookme.com/guide",
    },
    openGraph: {
      title: "Business Guide for Small Businesses",
      description:
        "Learn how to add your business to Google Maps, create a professional business email, and prepare for online bookings.",
      url: "https://simplebookme.com/guide",
      siteName: "SimpleBookMe",
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title: "Business Guide: Google Maps & Business Email Setup",
      description:
        "Step-by-step beginner guide to list your business on Google Maps and create a professional business email.",
    },
  };
}

export default function BusinessGuideLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
