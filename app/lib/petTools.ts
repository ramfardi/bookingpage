/*
 * /pet-grooming/tools: free tools and guides for groomers.
 *
 * groomingTools: tools made for groomers (e.g. a dog grooming price
 * calculator). Put new ones under /pet-grooming/... and add them here
 * and to app/sitemap.ts. The section is hidden while the list is empty.
 * marketingTools: the general SimpleBookMe tools, described for groomers.
 */

export type PetTool = {
  title: string;
  href: string;
  description: string;
  emoji: string;
  badge?: string; // e.g. "Free", "New"
};

export const GROOMING_TOOLS: PetTool[] = [
  {
    title: "Before & After Instagram Carousel Maker",
    href: "/pet-grooming/before-after-carousel",
    emoji: "↔️",
    description:
      "Turn a before and after photo into Instagram slides that feel like a slider when followers swipe, with a hand-drawn \"swipe\" arrow. Photos stay on your phone.",
  },
  {
    title: "Dog Grooming Price Calculator",
    href: "/pet-grooming/dog-grooming-price-calculator",
    emoji: "💲",
    description:
      "Full-groom and bath prices for small to extra-large dogs, worked out from your time, costs and the pay you want. Plus a de-matting rate and a price list to copy.",
  },
  {
    title: "Grooming Consent Form Generator",
    href: "/pet-grooming/grooming-consent-form",
    emoji: "📝",
    description:
      "A clear grooming policy and consent form: matting, health, behaviour, vaccinations, vet care, cancellations. Copy it or print it as a PDF.",
  },
  {
    title: "Mobile Grooming Travel Fee Calculator",
    href: "/pet-grooming/mobile-grooming-travel-fee-calculator",
    emoji: "🚐",
    description:
      "What each km or mile really costs you in fuel, van wear and driving time, and a fair \"free within X, then $Y per km\" travel fee.",
  },
];

export const MARKETING_TOOLS: PetTool[] = [
  {
    title: "Google Review QR Code",
    href: "/google_review_qr",
    emoji: "⭐",
    description:
      "A QR code that opens your Google review page. Stick it in the van or on your table so happy owners leave a review before they leave.",
  },
  {
    title: "Instagram Booking Link",
    href: "/instagram_setup",
    emoji: "📸",
    description:
      "Turn your Instagram bio into a booking link, so followers who love your grooms can book you without sending a DM.",
  },
  {
    title: "Promo Flyer Generator",
    href: "/flyer",
    emoji: "🎉",
    description:
      "Make a post or story for a slow week: \"Spring de-shedding special\", \"New client 10% off\". Download a ready-to-post image.",
  },
  {
    title: "Availability Calendar Image",
    href: "/calendar",
    emoji: "🗓️",
    description:
      "Show the days and areas you're free this week as an Instagram-ready image. Great for mobile groomers posting open spots.",
  },
  {
    title: "Instagram Grid Maker",
    href: "/tools/instagram-grid-maker",
    emoji: "🔲",
    description:
      "Split a sale or grand-opening picture into 3, 6 or 9 posts that form one big image on your profile, or into a seamless swipe carousel.",
  },
  {
    title: "Business Card with QR Code",
    href: "/tools/business-card",
    emoji: "🪪",
    description:
      "Print-ready business cards with a QR code to your booking page. Hand one to every owner and leave a few at the vet and pet store.",
  },
  {
    title: "Service Price Calculator",
    href: "/service-price-calculator",
    emoji: "🧮",
    description:
      "Work out what a groom should cost from your time, supplies, van or salon costs and the profit you want, so you stop underpricing.",
  },
  {
    title: "QR Code Generator",
    href: "/qr-code-generator",
    emoji: "🔳",
    description:
      "A QR code for anything: your website, price list or Facebook page. Download PNG or SVG for the van wrap, flyers or receipts.",
  },
];

export const GROOMER_GUIDES: PetTool[] = [
  {
    title: "How to price your services",
    href: "/guide/pricing-guide",
    emoji: "💲",
    description: "Set prices that cover your time and costs, and raise them without losing regulars.",
  },
  {
    title: "Getting your first clients",
    href: "/guide/getting-first-clients",
    emoji: "🐾",
    description: "Practical ways to fill your first weeks: neighbours, vets, pet stores and local groups.",
  },
  {
    title: "Get on Google Maps",
    href: "/guide/google-business",
    emoji: "📍",
    description: "Add your grooming business to Google Maps step by step, so owners nearby can find you.",
  },
];
