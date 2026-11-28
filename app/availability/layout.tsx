import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Shareable Weekly Availability Calendar Link | 14-Day Free Trial | SimpleBookMe",
  description:
    "Create an online calendar of your weekly availability and share it as one link in your Instagram bio, WhatsApp or a QR code. Update your hours anytime. Free for 14 days, then a one-time $9.99, no subscription.",

  keywords: [
    "availability link generator",
    "weekly availability calendar",
    "share availability schedule",
    "availability calendar link",
    "editable availability calendar",
    "dynamic availability scheduler",
    "share working hours online",
    "availability page for clients",
    "availability link for business",
    "instagram availability link",
    "qr code for availability link",
    "weekly schedule generator",
    "simple booking availability",
    "freelancer availability page",
    "service business availability tool",
  ],

  alternates: {
    canonical: "https://simplebookme.com/availability",
  },

  openGraph: {
    title: "Shareable Weekly Availability Calendar Link | SimpleBookMe",
    description:
      "Generate a shareable availability link with your weekly schedule. Update anytime and let clients easily view when you're available. 14-day free trial.",
    url: "https://simplebookme.com/availability",
    siteName: "SimpleBookMe",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "Weekly Availability Link Generator",
    description:
      "Create and share your availability with a simple link. Perfect for freelancers and service businesses.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

export default function AvailabilityLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}