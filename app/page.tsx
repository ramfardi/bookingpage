import HomePage from "@/components/HomePage";
import AvailabilityPage from "@/components/AvailabilityPage";
import CleaningGetQuotePage from "@/components/CleaningGetQuotePage";
import { headers } from "next/headers";
import { getSiteFromHost } from "./lib/getSiteFromHost";
import { getSiteCleaningQuote } from "./lib/getSiteCleaningQuote";

import PricingPage from "@/components/PricingPage";
import { getSitePricing } from "./lib/getSitePricing";
import { getCustomerServer } from "./lib/getCustomerServer";
import { generateSeo } from "./lib/generateSeo";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import JsonLd from "@/components/JsonLd";
import { faqItems } from "@/components/pet/FaqSection";
import { buildLocalBusinessSchema } from "./lib/localBusinessSchema";
import { getRequestHostname } from "./lib/getHostCustomer";
import { previewImage } from "./lib/customerMetadata";
import { clientLanguage, LANGUAGE_INFO } from "./lib/i18n";

export async function generateMetadata() {
  const host =
    (await headers()).get("host") || "";
	
	
  // CLEANING QUOTE WEBSITE SEO
  const siteCleaning = await getSiteCleaningQuote(host);

  if (siteCleaning) {
    const cleaningData = siteCleaning.data;

const businessName =
  typeof cleaningData.businessName === "string"
    ? cleaningData.businessName.trim() || "Cleaning Services"
    : "Cleaning Services";

const serviceArea =
  typeof cleaningData.serviceArea === "string"
    ? cleaningData.serviceArea.trim()
    : "";

    const locationText = serviceArea
      ? ` in ${serviceArea}`
      : "";

    const title =
      `${businessName} | Instant Cleaning Quote`;

    const description =
      `Get an instant cleaning estimate from ${businessName}${locationText}. ` +
      `Explore house, apartment, townhouse, and commercial cleaning options ` +
      `and request your preferred appointment.`;

    const hostname = host
      .trim()
      .toLowerCase()
      .replace(/:\d+$/, "");

    const canonical = `https://${hostname}/`;

    return {
      title,
      description,

      alternates: {
        canonical,
      },

      robots: {
        index: true,
        follow: true,
      },

      openGraph: {
        title,
        description,
        url: canonical,
        siteName: businessName,
        type: "website",
      },
    } satisfies Metadata;
  }

	
	const sitePricing = await getSitePricing(host);

if (sitePricing) {
  const businessName =
    sitePricing.data.businessName || "Our services";

  const title = `${businessName} | Services & Pricing`;
  const description = `View services and pricing for ${businessName}.`;

  // Keep the existing dedicated link as the canonical URL.
  const canonical =
    `https://simplebookme.com/pricing_page/${sitePricing.siteId}`;

  return {
    title,
    description,
    alternates: {
      canonical,
    },
    robots: {
      index: true,
      follow: true,
    },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: businessName,
      type: "website",
    },
  } satisfies Metadata;
}

const siteAvailability = await getSiteFromHost(host);

if (siteAvailability) {
  const businessName =
    siteAvailability.data.businessName?.trim() || "Availability";

  const title = `${businessName} | Weekly Availability`;

  const description =
    `View weekly availability for ${businessName} and contact the business to arrange an appointment.`;

  const hostname = host
    .trim()
    .toLowerCase()
    .replace(/:\d+$/, "");

  const canonical = `https://${hostname}/`;

  return {
    title,
    description,

    alternates: {
      canonical,
    },

    robots: {
      index: true,
      follow: true,
    },

    openGraph: {
      title,
      description,
      url: canonical,
      siteName: businessName,
      type: "website",
    },
  } satisfies Metadata;
}

  const customer =
    await getCustomerServer(host);
	
	const isMainSite =
  host === "simplebookme.com" ||
  host === "www.simplebookme.com" ||
  host.includes("localhost") ||
  host.includes("vercel.app");
  
  if (!customer && !isMainSite) {
  return {
    title: "Site Not Found",
    robots: {
      index: false,
      follow: false,
    },
  };
}

  // MAIN SIMPLEBOOKME SITE
  if (!customer && isMainSite) {
    return {
      metadataBase: new URL("https://simplebookme.com"),

      title:
        "Booking Website Builder for Cleaners, Salons & Service Businesses | SimpleBookMe",

      description:
        "Create a professional booking website for your cleaning business, salon, handyman service, or freelance business. Accept online bookings, share your availability, and get customers fast.",

      alternates: {
        canonical: "https://simplebookme.com/",
      },

      robots: {
        index: true,
        follow: true,
      },

      openGraph: {
        title:
          "Booking Website Builder for Service Businesses | SimpleBookMe",

        description:
          "Create a professional booking website with scheduling, quote tools, and availability pages.",

        url: "https://simplebookme.com",

        siteName: "SimpleBookMe",

        images: [
          {
            url: "https://simplebookme.com/images/og-home.jpg",
            width: 1200,
            height: 630,
            alt: "SimpleBookMe Homepage",
          },
        ],

        locale: "en_US",
        type: "website",
      },
    };
  }
  
  if (!customer) {
  return {
    title: "Site Not Found",
    robots: {
      index: false,
      follow: false,
    },
  };
}

  // CUSTOMER SUBDOMAIN
  // Worked out from the site on every visit (not the copy saved with it),
  // so improvements to generateSeo reach every site without a re-save.
  const seo = generateSeo(customer);
  const origin = `https://${customer.subdomain}.simplebookme.com`;
  // Link previews (WhatsApp, Facebook, iMessage): the hero photo, else the logo.
  const image =
    previewImage(customer.heroImage, origin) ??
    previewImage(customer.branding?.logoUrl, origin);
  const lang = clientLanguage(customer);

  return {
    title: seo.title,

    description: seo.description,

    keywords: seo.keywords,

    robots: {
      index: true,
      follow: true,
    },

    // In full: a partial openGraph / twitter would inherit the
    // SimpleBookMe card from the root layout.
    openGraph: {
      title: seo.title,
      description: seo.description,
      url: origin,
      siteName: customer.businessName,
      type: "website",
      ...(lang === "en" ? {} : { locale: LANGUAGE_INFO[lang].ogLocale }),
      ...(image ? { images: [{ url: image, alt: customer.businessName }] } : {}),
    },

    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: seo.title,
      description: seo.description,
      ...(image ? { images: [image] } : {}),
    },

    alternates: {
      canonical: origin,
    },
  };
}

export default async function Page() {
  const host = (await headers()).get("host") || "";
  const isMainSite =
    host === "simplebookme.com" ||
    host === "www.simplebookme.com" ||
    host.includes("localhost") ||
    host.includes("vercel.app");

  // 🔥 try both
  const site = await getSiteFromHost(host);
  const siteCleaning = await getSiteCleaningQuote(host);
  const sitePricing = await getSitePricing(host);

  // 🔥 PRIORITY 1: cleaning quote
  if (siteCleaning) {
    return <CleaningGetQuotePage data={siteCleaning.data} />;
  }

  // 🔥 PRIORITY 2: availability
  if (site) {
    return <AvailabilityPage data={site.data} />;
  }
  
    if (sitePricing) {
    return <PricingPage data={sitePricing.data} />;
  }

  // 🔥 fallback: homepage
  const customer =
  await getCustomerServer(host);

if (customer) {
  // LocalBusiness structured data, built on the server (M2).
  const businessSchema = buildLocalBusinessSchema(
    customer,
    await getRequestHostname()
  );

  // Pet grooming: the owner's questions and answers as FAQ structured data.
  const faq = customer.templateId === "pet" ? faqItems(customer) : [];
  const faqSchema = faq.length
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      }
    : null;

  return (
    <>
      {businessSchema && <JsonLd data={businessSchema} />}
      {faqSchema && <JsonLd data={faqSchema} />}
      <HomePage
        activeCustomer={customer}
      />
    </>
  );
}

// Unknown subdomain → 404
if (!isMainSite) {
  notFound();
}

// Main site → homepage
return <HomePage />;
}