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

export type SpotlightPreview =
  | { kind: "email"; subject: string; lines: string[]; button: string }
  | { kind: "estimate"; rows: [string, string][]; total: string; note: string };

export type IndustryLandingContent = {
  meta: {
    title: string;
    description: string;
    keywords: string[];
    ogDescription: string;
    /* Share image (1200x630), path under public/. */
    ogImage?: string;
  };
  badge: string; // "for detailers"
  eyebrow: string;
  h1: string;
  intro: string;
  chips: [string, string]; // shown after the trial chip
  /* Hero visual: a before/after photo slider, or else the booking-page mockup. */
  heroBeforeAfter?: {
    before: string;
    after: string;
    beforeAlt: string;
    afterAlt: string;
    caption?: string;
    labels?: { before: string; after: string }; // the badges; English "Before / After" when unset
  };
  mockup?: {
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
  /* Optional highlight of industry-only features, shown after the hero. */
  spotlight?: {
    eyebrow: string;
    h2: string;
    intro: string;
    items: {
      title: string;
      text: string;
      points: string[];
      preview: SpotlightPreview;
    }[];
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
      title: "Dog Grooming Software for Mobile Groomers | SimpleBookMe",
      description:
        "Grooming software with online booking, reminders, pet profiles, invoices, a shop, route optimization and offline mode",
      keywords: [
        "dog grooming software",
        "pet grooming software",
        "mobile grooming software",
        "dog grooming route optimization",
        "dog grooming booking software",
        "mobile dog grooming software",
        "pet grooming scheduling software",
        "dog grooming rebooking reminders",
        "dog grooming price calculator",
        "dog grooming price estimate",
        "dog grooming booking website",
        "mobile pet grooming booking app",
        "dog groomer website builder",
        "pet grooming online booking",
        "home dog grooming business software",
        "mobile grooming app offline",
        "dog grooming software that works offline",
        "pet grooming shop software",
        "mobile groomer fuel saving route planner",
        "dog grooming instagram post maker",
        "moego alternative",
        "daysmart pet alternative",
        "gingr alternative",
        "pet grooming software comparison",
      ],
      ogDescription:
        "Online booking, reminders, pet profiles, invoices and a shop on your own grooming website, plus route optimization and offline mode for mobile groomers.",
      ogImage: "/images/pet/og-pet-grooming.jpg",
    },
    badge: "for groomers",
    eyebrow: "Dog grooming software for mobile and home-based groomers",
    h1: "Fill your grooming calendar without answering every text.",
    intro:
      "Pet parents get an instant price for their dog, pick an open slot and get a reminder when the next groom is due. They book you directly, with no marketplace in between.",
    chips: ["Zone days & route map for mobile groomers", "Automatic rebook reminders"],
    spotlight: {
      eyebrow: "Made for grooming",
      h2: "Two tools generic booking apps don't give groomers",
      intro:
        "Repeat visits and \"how much for my dog?\" are most of your business. These two handle both for you. Turn either one on or off anytime.",
      items: [
        {
          title: "Rebook reminders that bring them back",
          text: "Most dogs need a groom every 4 to 8 weeks, but owners forget. A week before each pet is due, the owner gets an email with a button to book again.",
          points: [
            "Set your usual interval, from 3 to 12 weeks",
            "Uses the pet's name, so it feels personal",
            "Skipped if the owner has already rebooked",
          ],
          preview: {
            kind: "email",
            subject: "Bella is almost due for a groom 🐾",
            lines: [
              "Hi Sarah,",
              "It's been about 5 weeks since Bella's last visit with Happy Tails Mobile Grooming, so Bella will be due for a groom next week.",
            ],
            button: "Book the next groom",
          },
        },
        {
          title: "Instant price estimates by size and coat",
          text: "Owners pick their dog's size, the service, coat condition and add-ons, and see an estimated price before they message you. The request lands in your inbox.",
          points: [
            "Your prices for each size, coat and add-on",
            "Extra charge for tangles or matting, set by you",
            "Fewer \"how much?\" texts, fewer surprises at the van",
          ],
          preview: {
            kind: "estimate",
            rows: [
              ["Full groom · Medium (21–50 lb)", "$80"],
              ["Coat: some tangles", "+$15"],
              ["Nail trim", "+$15"],
            ],
            total: "$110",
            note: "Estimate only · the groomer confirms the final price",
          },
        },
      ],
    },
    heroBeforeAfter: {
      before: "/images/pet/before-after/before-pomeranian-santa.webp",
      after: "/images/pet/before-after/after-pomeranian-santa.webp",
      beforeAlt: "Before: a fluffy, untidy Pomeranian in a Santa hat",
      afterAlt: "After: the same Pomeranian in a Santa hat and bow tie, groomed into a neat round shape",
      caption: "Drag to compare. Your before-and-after photos sit right next to the Book button.",
    },
    why: {
      h2: "Made for groomers with their hands full",
      intro:
        "You can't answer messages mid-groom. Your page answers them for you: what you offer, what it costs and when you can come.",
      cards: [
        {
          title: "A price for every size and coat",
          text: "Set prices by size, coat condition and add-on, so a doodle and a chihuahua never get the same quote.",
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
          q: "How does SimpleBookMe compare to MoeGo, DaySmart Pet or Gingr?",
          a: "It covers the grooming essentials (online booking, reminders, pet profiles, payments, route optimization, commissions and accounting) for a fraction of their price, and your first 100 bookings are free. They offer more for big operations, like native apps, card terminals and daycare. See the side-by-side table on this page.",
        },
        {
          q: "I already have regulars. Why do I need this?",
          a: "So they can rebook in a minute without texting you, and so their friends can find you and book the same way.",
        },
        {
          q: "Can I charge differently for big or matted dogs?",
          a: "Yes. The price estimate uses your own price for each size, plus the extra charge you set for tangles or matting. Owners see it before they book.",
        },
        {
          q: "How do rebook reminders work?",
          a: "You choose how often most pets come back, like every 6 weeks. After you confirm an appointment, the owner automatically gets an email a week before their pet is due, with a button to book again. If they rebook sooner, the reminder is skipped.",
        },
        {
          q: "Can I turn the price estimate or reminders off?",
          a: "Yes. Both are optional. Switch either one on or off, and change your prices or interval, in your website editor anytime.",
        },
        {
          q: "What if an owner needs to change the time?",
          a: "They can reschedule from their confirmation, and so can you. Both of you get the update.",
        },
        {
          q: "Does it plan my route as a mobile groomer?",
          a: "Yes, on Pro. Your day shows on a map in visiting order, and Optimize my route finds a shorter order at least 3 days ahead. You review the new times first, clients accept or keep their time with one tap, and the km saved and travel fees update for you.",
        },
        {
          q: "I only take cash or e-Transfer. Will clients still get a payment link?",
          a: "No. When you set up your site you choose how you get paid: cash, card on your own machine, Interac e-Transfer, card online with tips, or your own payment link. Clients only get a Pay button if you choose an online method; otherwise their confirmation and invoice simply say how to pay you.",
        },
        {
          q: "Can it make Instagram posts for my grooming business?",
          a: "Yes, on every plan. Open Marketing in your editor and get a ready-to-share post or story: a sale with the old price crossed out, this week's open spots from your real schedule, or your price list, with your logo, booking link and a caption. Pro removes the small SimpleBookMe credit.",
        },
        {
          q: "Does it work where I have no signal?",
          a: "Yes, on Pro. Turn on My day and your visits, addresses, phone numbers and pet notes are saved on your phone, locked with a PIN, so they open in dead zones and underground parking. You can also get your whole day by email every morning.",
        },
        {
          q: "Can clients buy products when they book?",
          a: "Yes, on Pro. Add the shampoos, brushes and bandanas you recommend, and clients add them to their booking or to the reminder email for the service they booked. You get a note of what to bring, and the items go on the invoice.",
        },
        {
          q: "Does it work for grooming salons too?",
          a: "Yes. Leave travel off and clients book at your salon with the same services, packages, reminders, client history and invoices.",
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
