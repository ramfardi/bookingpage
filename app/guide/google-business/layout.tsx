import type { Metadata } from "next";

const OG_IMAGE = "https://simplebookme.com/images/guide/google/og-google-maps.jpg";

export const metadata: Metadata = {
  title: "How to Add Your Business to Google Maps (Free Step-by-Step Guide)",
  description:
    "Add your business to Google Maps for free in about 15 minutes. Real screenshots of each step, verification options, how to hide your home address, fixes for common problems, and how to rank higher.",
  keywords: [
    "add business to Google Maps",
    "how to add my business to google maps",
    "how to get my business on google maps",
    "put my business on google maps",
    "Google Business Profile setup",
    "Google Business verification",
    "service area business google maps",
  ],
  alternates: {
    canonical: "https://simplebookme.com/guide/google-business",
  },
  openGraph: {
    title: "How to Add Your Business to Google Maps (Free Guide)",
    description:
      "Step-by-step with real screenshots: create your Google Business Profile, verify it and start showing up on Google Maps.",
    url: "https://simplebookme.com/guide/google-business",
    siteName: "SimpleBookMe",
    type: "article",
    images: [
      {
        url: OG_IMAGE,
        width: 1200,
        height: 630,
        alt: "How to add your business to Google Maps — free step-by-step guide",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "How to Add Your Business to Google Maps (Free Guide)",
    description:
      "Step-by-step with real screenshots: create your Google Business Profile, verify it and get found on Google Maps.",
    images: [OG_IMAGE],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function GoogleBusinessLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
