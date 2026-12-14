/*
 * SimpleBookMe's official profiles on other sites.
 *
 * - PROFILE_URLS feeds the Organization "sameAs" structured data in
 *   app/layout.tsx, which tells Google these profiles are the same
 *   company as simplebookme.com. Add each new live profile here
 *   (AlternativeTo, Capterra, G2, Instagram, LinkedIn...).
 * - SAASHUB_BADGE is the "approved" badge shown in the site footer.
 */

export const SAASHUB_URL = "https://www.saashub.com/simplebookme";

export const PROFILE_URLS: string[] = [SAASHUB_URL];

export const SAASHUB_BADGE = {
  href: `${SAASHUB_URL}?utm_source=badge&utm_campaign=badge&utm_content=simplebookme&badge_variant=color&badge_kind=approved`,
  image: "https://cdn-b.saashub.com/img/badges/approved-color.png?v=1",
  alt: "SimpleBookMe badge",
};

export const ORGANIZATION_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://simplebookme.com/#organization",
  name: "SimpleBookMe",
  url: "https://simplebookme.com",
  logo: "https://simplebookme.com/logo.png",
  email: "support@simplebookme.com",
  contactPoint: {
    "@type": "ContactPoint",
    contactType: "customer support",
    email: "support@simplebookme.com",
    url: "https://simplebookme.com/support",
  },
  sameAs: PROFILE_URLS,
};
