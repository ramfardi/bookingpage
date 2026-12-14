import type { IndustrySlug } from "./industries";

/*
 * Copy for the industry landing pages, taken from the original
 * landing/*.html drafts. Layout lives in components/industry/.
 *
 * The prices in `mockup.services` are example prices of a made-up
 * business in the hero preview, not SimpleBookMe's price.
 */

export type MockupVisual =
  | { kind: "beforeAfter" }
  | { kind: "sizePicker"; label: string; options: string[]; selected: number }
  | { kind: "portfolio"; colors: string[] };

export type IndustryLandingContent = {
  meta: {
    title: string;
    description: string;
    keywords: string[];
    ogDescription: string;
  };
  badge: string; // "for detailers"
  eyebrow: string;
  h1: string;
  intro: string;
  chips: [string, string]; // shown after the trial chip
  mockup: {
    initials: string;
    roundLogo?: boolean;
    name: string;
    tagline: string;
    visual: MockupVisual;
    services: { name: string; price?: string; highlight?: boolean }[];
    day: string;
    times: string[];
    selected: number;
  };
  why: { h2: string; intro: string; cards: { title: string; text: string }[] };
  how: { h2: string; steps: { title: string; text: string }[] };
  compare: {
    before: { title: string; text: string };
    after: { title: string; text: string };
  };
  faq: { h2: string; items: { q: string; a: string }[] };
  cta: string;
};

export const INDUSTRY_LANDING_CONTENT: Record<IndustrySlug, IndustryLandingContent> = {
  detailing: {
    meta: {
      title: "Booking Website for Mobile Car Detailers | SimpleBookMe",
      description:
        "Booking page for mobile detailers: packages, prices, before-and-after photos and open time slots in one link.",
      keywords: [
        "car detailing booking website",
        "mobile detailing booking app",
        "detailing scheduling software",
        "car detailing website builder",
        "auto detailing online booking",
        "mobile car wash booking page",
      ],
      ogDescription:
        "One link with your packages, prices, before-and-after photos and open time slots. Clients pick a time; reminders go out on their own.",
    },
    badge: "for detailers",
    eyebrow: "For mobile car detailers",
    h1: "Stop booking jobs in your DMs.",
    intro:
      "One link with your packages, prices, before-and-after photos and open time slots. Clients pick a time. Confirmations and reminders go out on their own.",
    chips: ["Set up in minutes", "Looks right on any phone"],
    mockup: {
      initials: "SD",
      name: "Shine Mobile Detailing",
      tagline: "We come to your driveway",
      visual: { kind: "beforeAfter" },
      services: [
        { name: "Maintenance wash · 1.5 h", price: "$79" },
        { name: "Full interior detail · 3 h", price: "$189", highlight: true },
        { name: "Paint correction" },
      ],
      day: "Thursday",
      times: ["9:00 AM", "11:30 AM", "2:00 PM"],
      selected: 1,
    },
    why: {
      h2: "Built for how detailers actually work",
      intro:
        "You're on a job most of the day. Your booking page answers the \"how much\" and \"when are you free\" questions while your hands are busy.",
      cards: [
        {
          title: "Your schedule, not your inbox",
          text: "Set the hours you work each week. Clients only see the times you're actually free, so no more back-and-forth.",
        },
        {
          title: "Before-and-after sells the job",
          text: "A portfolio gallery and a drag slider show the difference you make, right next to the Book button.",
        },
        {
          title: "Quotes for the big jobs",
          text: "Paint correction, coatings, RVs and boats: let clients request a quote instead of forcing a fixed price.",
        },
        {
          title: "Fewer no-shows",
          text: "Email confirmations, a calendar invite and a reminder 24 hours before. Clients can reschedule instead of ghosting.",
        },
        {
          title: "Reviews on autopilot",
          text: "After each job, clients get a request to review you. Your Google reviews show on your page.",
        },
        {
          title: "Get found nearby",
          text: "Built-in SEO, a map of your service area and your own logo, so you look like a real business, not a DM.",
        },
      ],
    },
    how: {
      h2: "Live before your next wash",
      steps: [
        {
          title: "Add your packages",
          text: "Washes, interiors, add-ons and quote-only work, with your prices and how long each takes.",
        },
        {
          title: "Set your weekly hours",
          text: "Pick the days and times you take jobs. Booked slots disappear on their own.",
        },
        {
          title: "Share one link",
          text: "Put it in your Instagram bio, your Facebook page and your Google profile. Reply to every \"how much?\" with it.",
        },
      ],
    },
    compare: {
      before: {
        title: "Booking by DMs",
        text: "\"How much for an SUV?\" at 10 pm. Three messages to settle a time. A client who forgot. No reviews to show for it.",
      },
      after: {
        title: "Booking with your own page",
        text: "Prices and photos answer the question. The client picks a slot. Reminders go out. A review request follows the job.",
      },
    },
    faq: {
      h2: "Questions detailers ask",
      items: [
        {
          q: "Do I need a website already?",
          a: "No. SimpleBookMe builds the page for you: services, photos, booking and contact in one place.",
        },
        {
          q: "Can I price by vehicle size or quote big jobs?",
          a: "List each package separately, like sedan and SUV, or turn on quotes for work you price on sight.",
        },
        {
          q: "What if a client needs to move their booking?",
          a: "They can reschedule from their confirmation, and you can too. Both of you get the update.",
        },
      ],
    },
    cta: "Your next booking could come from your bio link.",
  },

  "pet-grooming": {
    meta: {
      title: "Booking Website for Mobile Pet Groomers | SimpleBookMe",
      description:
        "Booking page for mobile and home-based dog groomers: services by size, open slots and automatic reminders.",
      keywords: [
        "dog grooming booking website",
        "mobile pet grooming booking app",
        "pet grooming scheduling software",
        "dog groomer website builder",
        "pet grooming online booking",
        "home dog grooming booking page",
      ],
      ogDescription:
        "Pet parents pick the right service for their dog, choose an open slot and get reminders on their own. No marketplace in between.",
    },
    badge: "for groomers",
    eyebrow: "For mobile and home-based groomers",
    h1: "Fill your calendar without answering every text.",
    intro:
      "Pet parents pick the right service for their dog, choose an open slot and get reminders on their own. They book you directly, with no marketplace in between.",
    chips: ["Your clients stay yours", "Looks right on any phone"],
    mockup: {
      initials: "HT",
      name: "Happy Tails Mobile Grooming",
      tagline: "Grooming van · comes to your door",
      visual: {
        kind: "sizePicker",
        label: "Your dog's size",
        options: ["Small", "Medium", "Large"],
        selected: 1,
      },
      services: [
        { name: "Bath and tidy · 1 h", price: "$55" },
        { name: "Full groom · 2 h", price: "$85", highlight: true },
        { name: "Nail trim add-on · 15 min", price: "$15" },
      ],
      day: "Tuesday",
      times: ["8:30 AM", "11:00 AM", "1:30 PM"],
      selected: 0,
    },
    why: {
      h2: "Made for groomers with their hands full",
      intro:
        "You can't answer messages mid-groom. Your page answers them for you: what you offer, what it costs and when you can come.",
      cards: [
        {
          title: "A price for every size and coat",
          text: "List each service with its price and time, so a doodle and a chihuahua don't book the same slot.",
        },
        {
          title: "Days that match your route",
          text: "Set the hours you groom each week. Clients only see times you can actually make.",
        },
        {
          title: "Show the transformation",
          text: "A photo gallery and a before-and-after slider let your work do the selling.",
        },
        {
          title: "Fewer missed appointments",
          text: "Confirmation emails, a calendar invite and a reminder the day before. Owners can reschedule instead of forgetting.",
        },
        {
          title: "Reviews after every groom",
          text: "Happy owners get a review request after the visit, and your Google reviews show on your page.",
        },
        {
          title: "Your brand, not an app's",
          text: "Your logo, your colours and your service area on the map. It matches the name on your van.",
        },
      ],
    },
    how: {
      h2: "Ready before your next appointment",
      steps: [
        {
          title: "Add your services",
          text: "Baths, full grooms, add-ons and cats if you do them, each with a price and length.",
        },
        {
          title: "Set your weekly hours",
          text: "Pick the days you're on the road. Booked slots close on their own.",
        },
        {
          title: "Share your link",
          text: "Send it to your regulars, put it on your van, your Facebook page and your Google profile.",
        },
      ],
    },
    compare: {
      before: {
        title: "Booking through a marketplace app",
        text: "A cut of every booking goes to the app. Your profile sits next to every other groomer's. The clients you win belong to the platform.",
      },
      after: {
        title: "Booking through your own page",
        text: "Clients book you by name, on a page with your logo and your prices. The relationship, and the repeat visits, stay with you.",
      },
    },
    faq: {
      h2: "Questions groomers ask",
      items: [
        {
          q: "I already have regulars. Why do I need this?",
          a: "So they can rebook in a minute without texting you, and so their friends can find you and book the same way.",
        },
        {
          q: "Can I charge differently for big or matted dogs?",
          a: "Yes. List separate services by size or coat, or let owners request a quote for special cases.",
        },
        {
          q: "What if an owner needs to change the time?",
          a: "They can reschedule from their confirmation, and so can you. Both of you get the update.",
        },
      ],
    },
    cta: "Let the bookings come in while you groom.",
  },

  photographers: {
    meta: {
      title: "Booking Website for Photographers | SimpleBookMe",
      description:
        "Booking page for photographers: portfolio, session menu and open dates, with confirmations and reminders.",
      keywords: [
        "photography booking website",
        "photographer booking app",
        "photography session scheduling",
        "mini session booking page",
        "photographer website builder",
        "portrait photographer online booking",
      ],
      ogDescription:
        "Your portfolio, your session types and your open dates on one page. Clients pick a time and get a confirmation, a calendar invite and a reminder.",
    },
    badge: "for photographers",
    eyebrow: "For portrait and family photographers",
    h1: "Let clients book the shoot, not email about it.",
    intro:
      "Your portfolio, your session types and your open dates on one page. Clients pick a time and get a confirmation, a calendar invite and a reminder, without you writing a word.",
    chips: ["Portfolio included", "Looks right on any phone"],
    mockup: {
      initials: "GH",
      roundLogo: true,
      name: "Golden Hour Photography",
      tagline: "Families, portraits and headshots",
      visual: {
        kind: "portfolio",
        colors: ["#D6A77A", "#8C6A4F", "#E8CDB0", "#A8B5A2", "#C98E5E", "#5E4B3C"],
      },
      services: [
        { name: "Mini session · 20 min", price: "$150", highlight: true },
        { name: "Family session · 1 h", price: "$350" },
        { name: "Weddings and events" },
      ],
      day: "Saturday",
      times: ["3:00 PM", "3:30 PM", "4:00 PM"],
      selected: 2,
    },
    why: {
      h2: "Less inbox, more shooting",
      intro:
        "Every \"what are your prices?\" and \"are you free on the 14th?\" email is time you're not editing. Your booking page answers both before anyone asks.",
      cards: [
        {
          title: "Your work up front",
          text: "A portfolio gallery sits right above your sessions, so clients book because they've seen what you do.",
        },
        {
          title: "A clear session menu",
          text: "Minis, family sessions, headshots: each with its price and length, so nobody books the wrong thing.",
        },
        {
          title: "Quotes for weddings and events",
          text: "Work that needs a conversation gets a quote request instead of a fixed price.",
        },
        {
          title: "Fewer no-shows",
          text: "Confirmation emails, a calendar invite and a 24-hour reminder. Clients can reschedule instead of missing the light.",
        },
        {
          title: "Reviews that sell the next shoot",
          text: "Clients get a review request after their session, and your Google reviews show on your page.",
        },
        {
          title: "Found by local search",
          text: "Built-in SEO and a map of where you shoot help nearby families find you.",
        },
      ],
    },
    how: {
      h2: "Open for bookings tonight",
      steps: [
        {
          title: "Upload your best work",
          text: "Add the photos that win you clients and your logo.",
        },
        {
          title: "List sessions and hours",
          text: "Set each session's price and length, then the times you shoot each week.",
        },
        {
          title: "Share one link",
          text: "Post it with your next session announcement, in your Instagram bio and in every inquiry reply.",
        },
      ],
    },
    compare: {
      before: {
        title: "Booking by inquiry email",
        text: "They ask the price. You send a PDF. They ask about dates. You list three. A week later, they pick one that's gone.",
      },
      after: {
        title: "Booking with your own page",
        text: "They see your work and your prices, pick an open slot and get a confirmation. You get a booked session.",
      },
    },
    faq: {
      h2: "Questions photographers ask",
      items: [
        {
          q: "I already have a portfolio site. Do I need this?",
          a: "Keep your site and link to your booking page from it. Or use SimpleBookMe as your whole site: gallery, sessions and booking in one.",
        },
        {
          q: "Can I offer short mini sessions?",
          a: "Yes. Add a mini session with its own length and price, and open the hours you want to fill.",
        },
        {
          q: "What if a client needs to reschedule?",
          a: "They can move it from their confirmation, and so can you. Both of you get the update and a fresh calendar invite.",
        },
      ],
    },
    cta: "Spend your evenings editing, not emailing.",
  },
};
