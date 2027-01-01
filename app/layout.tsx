import "./globals.css";
import Navbar from "@/components/navbar/Navbar";
import { Providers } from "./providers";
import type { Metadata } from "next";
import { headers } from "next/headers";
import SiteAnalytics from "@/components/SiteAnalytics";
import { SpeedInsights } from "@vercel/speed-insights/next";
import GoogleAdsTag from "@/components/GoogleAdsTag";
import MarketingFooter from "@/components/MarketingFooter";
import JsonLd from "@/components/JsonLd";
import { ORGANIZATION_SCHEMA } from "./lib/siteProfiles";
import { getHostCustomer } from "./lib/getHostCustomer";
import { clientLanguage, langDir } from "./lib/i18n";
import { Alexandria } from "next/font/google";

/*
 * Arabic pages (anything inside dir="rtl": Arabic client sites, the
 * /ar/pet-grooming marketing site): Alexandria, via globals.css. Not
 * preloaded, so other pages never download it.
 */
const arabicFont = Alexandria({ subsets: ["arabic", "latin"], variable: "--font-arabic", display: "swap", preload: false });

const BASE_METADATA: Metadata = {
  metadataBase: new URL("https://simplebookme.com"),

  title:
    "Free Booking Website with Reminders & Review Follow-Ups | SimpleBookMe",

  description:
    "Create a professional booking website for your service business. Accept appointments online, send booking confirmations, calendar invites and automatic appointment reminders, request Google reviews after appointments, display pricing, availability and portfolios. Free to create, no monthly fee.",

  keywords: [
    // Core booking
    "booking website builder",
    "appointment booking website",
    "online booking system",
    "online appointment scheduling",
    "service business website",
    "small business booking website",

    // Email automation
    "appointment reminder email",
    "automatic appointment reminders",
    "booking confirmation email",
    "appointment confirmation email",
    "customer appointment reminders",
    "automated booking reminders",

    // Reviews
    "automatic review request",
    "google review request",
    "google review follow up",
    "customer review request",
    "google review automation",

    // Calendar / scheduling
    "availability calendar",
    "booking calendar",
    "appointment calendar",
    "calendar invite booking",
    "appointment rescheduling",

    // Business website
    "small business website",
    "website builder for service business",
    "no monthly fee website builder",
    "one time payment website builder",

    // Portfolio
    "before and after gallery",
    "portfolio website for service business",
    "before and after slider",
    "service business portfolio",
    "customer testimonial website",
    "google review showcase",

    // Social
    "instagram booking page",
    "instagram bio link",
    "tiktok booking page",
    "social media booking link",

    // Cleaning
    "cleaning business website",
    "cleaning booking system",
    "cleaner schedule",
    "house cleaning booking system",

    // Hair / beauty
    "hair salon website",
    "hair salon booking",
    "hair salon appointment",
    "hair salon appointment book",
    "beauty salon website",

    // Nails
    "nail salon booking system",
    "nail salon schedule online",

    // Pet
    "pet grooming booking software",
    "pet grooming booking platform",
    "pet care booking system",

    // Automotive
    "car detailing booking system",
    "mobile car wash booking app",
    "car detailing website",

    // Home services
    "handyman website",
    "handyman booking system",
    "landscaping website",
    "home service booking system",
  ],

  alternates: {
    canonical: "https://simplebookme.com",
  },

  openGraph: {
    title:
      "Booking Website with Automatic Reminders & Review Requests | SimpleBookMe",

    description:
      "Accept bookings online, send appointment reminders automatically and request Google reviews after appointments. Build your service business website for free.",

    url: "/",

    siteName: "SimpleBookMe",

    type: "website",

    images: [
      {
        url: "/images/og-home.jpg",
        width: 1200,
        height: 630,
        alt: "SimpleBookMe Booking Website Builder",
      },
    ],
  },

  // Explicit small sizes, so browsers pick the pixel-sharp 16/32 icons
  // for tabs instead of shrinking the 192px one (which looked blurry).
  // "?v=2" makes browsers drop their cached copy of the old icon.
  icons: {
    icon: [
      { url: "/favicon.ico?v=2", sizes: "16x16 32x32 48x48 64x64" },
      { url: "/favicon_16.png?v=2", sizes: "16x16", type: "image/png" },
      { url: "/favicon_32.png?v=2", sizes: "32x32", type: "image/png" },
      {
        url: "/favicon_192.png?v=2",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/favicon_512.png?v=2",
        sizes: "512x512",
        type: "image/png",
      },
    ],

    apple: [
      {
        url: "/favicon_180.png?v=2",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",

    title:
      "Booking Website with Automatic Reminders | SimpleBookMe",

    description:
      "Create a booking website that confirms appointments, sends automatic reminders and asks customers for Google reviews. Free to create.",

    images: ["/images/og-home.jpg"],
  },

  robots: {
    index: true,
    follow: true,
  },

  other: {
    "google-site-verification":
      "_9XPHh7SY5Gvnydgm5jhkLwhbaswIr3RsACqQhq580A",
  },
};

/* Pet grooming websites get a paw as their browser-tab / home-screen icon. */
const PAW_ICONS: Metadata["icons"] = {
  icon: [
    { url: "/images/pet/paw.svg", type: "image/svg+xml" },
    { url: "/images/pet/paw-16.png", sizes: "16x16", type: "image/png" },
    { url: "/images/pet/paw-32.png", sizes: "32x32", type: "image/png" },
    { url: "/images/pet/paw-48.png", sizes: "48x48", type: "image/png" },
    { url: "/images/pet/paw-192.png", sizes: "192x192", type: "image/png" },
    { url: "/images/pet/paw-512.png", sizes: "512x512", type: "image/png" },
  ],
  apple: [{ url: "/images/pet/paw-180.png", sizes: "180x180", type: "image/png" }],
};

export async function generateMetadata(): Promise<Metadata> {
  // Customer sites (subdomains) only; cached, shared with the layout.
  const customer = await getHostCustomer().catch(() => null);
  if (customer?.templateId === "pet") {
    return { ...BASE_METADATA, icons: PAW_ICONS };
  }
  return BASE_METADATA;
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const host = requestHeaders.get("host") || "";
  // Translated marketing pages (/fr, /es, /ar): set by middleware.ts.
  const pageLang = requestHeaders.get("x-page-lang") as "fr" | "es" | "ar" | null;

  const cleanHost = host.split(":")[0];

  const isSubdomain =
    cleanHost.endsWith("simplebookme.com") &&
    cleanHost !== "simplebookme.com" &&
    cleanHost !== "www.simplebookme.com";

  // Customer sites: load the business once (shared with the page via
  // React cache) so the navbar shows its logo and links in the HTML.
  const hostCustomer = isSubdomain ? await getHostCustomer() : null;

  const htmlLang = hostCustomer ? clientLanguage(hostCustomer) : pageLang ?? "en";

  return (
    <html lang={htmlLang} dir={langDir(htmlLang)} className={arabicFont.variable}>
      <head>
        {/* Google Ads tag: rendered in <body> by <GoogleAdsTag />,
            which skips private pages (edit/activation links). */}

        {/* =====================================================
            SIMPLEBOOKME STRUCTURED DATA
            Only shown on the main SimpleBookMe domain.
            Customer subdomains can have their own SEO/schema.
            ===================================================== */}
        {/* Who runs SimpleBookMe + its official profiles (SaaSHub...) */}
        {!isSubdomain && <JsonLd data={ORGANIZATION_SCHEMA} />}

        {/* English description of SimpleBookMe: not on the translated pages. */}
        {!isSubdomain && !pageLang && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "SoftwareApplication",

                name: "SimpleBookMe",

                applicationCategory: "BusinessApplication",

                applicationSubCategory:
                  "Appointment Scheduling Software",

                operatingSystem: "Web",

                url: "https://simplebookme.com",

                image:
                  "https://simplebookme.com/images/og-home.jpg",

                description:
                  "SimpleBookMe helps service businesses create a professional booking website, accept appointment requests, send booking confirmations and calendar invitations, automatically remind customers before appointments, and request Google reviews after appointments.",

                featureList: [
                  "Professional booking website",
				  "Free booking website",
                  "Online appointment booking",
                  "Custom business subdomain",
                  "Customer booking confirmation emails",
                  "Calendar invitation attachments",
                  "Automatic appointment reminder emails",
                  "Post-appointment review request emails",
                  "Google review link integration",
                  "Customer rescheduling links",
                  "Availability calendar",
                  "Service and pricing display",
                  "Portfolio gallery",
                  "Before and after portfolio slider",
                  "Video portfolio",
                  "Customer testimonials",
                  "Google Maps location",
                  "Business contact information",
                  "Social media links",
                  "Instagram bio booking link",
                  "Custom business logo",
                  "Mobile-friendly booking pages",
                ],


                creator: {
                  "@type": "Organization",

                  name: "SimpleBookMe",

                  url: "https://simplebookme.com",
                },

                provider: {
                  "@type": "Organization",

                  name: "SimpleBookMe",

                  url: "https://simplebookme.com",
                },
              }),
            }}
          />
        )}
      </head>

      <body className="bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        <Providers>
          {/* Server picks the navbar from the host, so it is in the HTML */}
          <Navbar
            initialCustomer={hostCustomer}
            isSubdomain={isSubdomain}
          />

          {/* Offset for fixed navbar height */}
          <main className="pt-16 min-h-screen">
            {children}
          </main>

          {/* Links to every public marketing page (main domain only) */}
          {!isSubdomain && <MarketingFooter />}
        </Providers>

        {/* Ads measurement on SimpleBookMe's own pages only, never on a business's site for its clients. */}
        {!isSubdomain && <GoogleAdsTag />}

        <SiteAnalytics />

        <SpeedInsights />
      </body>
    </html>
  );
}