/*
 * The six headline features on /pet-grooming (cards) and their own pages
 * (/pet-grooming/features/{slug}). Screenshots: put them in
 * public/images/pet/features/ with the file names below; until a file is
 * there, the page shows a neat placeholder instead.
 */

export type FeatureIcon = "calendar" | "route" | "card" | "clipboard" | "bell" | "globe";
export type Plan = "basic" | "pro";

export type FeatureSection = {
  title: string;
  text: string;
  bullets: string[];
  shot?: { file: string; alt: string }; // public/images/pet/features/{file}; none: text only
  extra?: { file: string; alt: string }; // a second screenshot under the first
};

export type PetFeaturePage = {
  slug: string;
  icon: FeatureIcon;
  color: string; // icon tile (Tailwind classes, written out in full)
  chip: string;
  chipClass: string;
  isNew?: boolean;
  title: string; // card + page title
  card: string; // one or two sentences on the card
  meta: { title: string; description: string };
  h1: string;
  intro: string;
  sections: FeatureSection[];
  included: { text: string; plan: Plan }[];
};

export const PET_FEATURE_PAGES: PetFeaturePage[] = [
  {
    slug: "smart-booking",
    icon: "calendar",
    color: "bg-indigo-600 shadow-indigo-200",
    chip: "Every groomer",
    chipClass: "bg-indigo-50 text-indigo-700",
    title: "Smart calendar & online booking",
    isNew: true,
    card: "Clients pick their services and only see times you're really free, and new pets answer your questions first, so they can only book what you'll take.",
    meta: {
      title: "Smart Booking Calendar for Dog Groomers | SimpleBookMe",
      description:
        "Online booking for dog groomers: clients add services and packages, see only real open times, and new pets are screened by your service rules. You confirm with one tap. No double-bookings.",
    },
    h1: "A booking calendar that thinks like a groomer",
    intro:
      "Clients book the services they want, see the total time and price, and only get times that really fit. You confirm with one tap, and nothing ever overlaps.",
    sections: [
      {
        title: "Clients book in a few taps",
        text: "Your Services page shows every service and package as a card with its time and price. Clients add what they want and book it all together.",
        bullets: [
          "Several services in one booking, with the total time and price",
          "Packages at your own price, with the saving shown",
          "Sale prices: the old price crossed out, the new one beside it",
          "A big Book Now button that stays on screen on phones",
        ],
        shot: { file: "smart-booking-1.webp", alt: "Services page with service cards and a Book now bar" },
      },
      {
        title: "No double-bookings, ever",
        text: "Each service blocks the time it really takes, inside the weekly hours you set. Mobile groomers also get drive time blocked between visits.",
        bullets: [
          "Real service lengths, from a 15-minute nail trim to a 3-hour doodle groom",
          "Weekly hours and a schedule page that shows them clearly",
          "Drive time between visits for mobile groomers",
          "Every confirmation is checked against your calendar",
        ],
        shot: { file: "smart-booking-2.webp", alt: "Booking page showing only open times" },
      },
      {
        title: "Service rules: only the pets you'll take",
        text: "Clients booking a new pet answer a few quick questions first: dog or cat, weight, breed, coat, matting, age and behaviour. For each service you choose who can book online. If a pet doesn't fit, the client is asked to call or email you instead of booking.",
        bullets: [
          "Weight in lb and kg, breed lists for dogs and cats, coat type",
          "Matted or overdue, puppy or senior, biting or severe anxiety",
          "Per-service limits, e.g. no dogs over 80 lb for Full Groom",
          "The answers are in the booking request and on the pet's profile",
        ],
      },
      {
        title: "You stay in control",
        text: "Every booking starts as a request. Confirm it with one tap, or suggest another time. Clients get a confirmation with a calendar invite, and can ask to cancel from their email.",
        bullets: [
          "Confirm or suggest another time, right from the email",
          "Cancellation requests you approve, so deposits and late cancels stay your call",
          "A waitlist that fills cancelled times automatically",
          "Regulars booked \"every 6 weeks\" in one click",
        ],
        shot: { file: "smart-booking-3.webp", alt: "New booking request email with a Confirm button" },
      },
    ],
    included: [
      { text: "Services page with packages and several services per booking", plan: "basic" },
      { text: "Weekly hours, service lengths and a schedule page", plan: "basic" },
      { text: "Confirm or suggest another time in one tap", plan: "basic" },
      { text: "Client cancellation requests you approve", plan: "basic" },
      { text: "Service rules: new-pet questions decide who can book each service", plan: "basic" },
      { text: "Sale prices on services and packages", plan: "pro" },
      { text: "Waitlist that fills cancellations", plan: "pro" },
      { text: "Recurring appointments", plan: "pro" },
    ],
  },
  {
    slug: "route-optimization",
    icon: "route",
    color: "bg-violet-600 shadow-violet-200",
    chip: "Mobile groomers",
    chipClass: "bg-violet-50 text-violet-700",
    isNew: true,
    title: "Route optimization for mobile groomers",
    card: "See your day on a map, find a shorter driving order, and offer clients new times they accept with one tap. Less driving, more grooming.",
    meta: {
      title: "Route Optimization for Mobile Dog Groomers | SimpleBookMe",
      description:
        "Plan a shorter driving day: see every stop on a map, find a better order, and send clients new times they accept with one tap. Built for mobile groomers.",
    },
    h1: "Spend less time driving and more time grooming",
    intro:
      "Clients book when it suits them, so your day can zig-zag across town. SimpleBookMe shows your day on a map, finds a shorter order, and lets clients accept a new time with one tap.",
    sections: [
      {
        title: "Your whole day on a map",
        text: "Every visit is a 🐶 or 🐱 pin, numbered in time order around your base. Tap a stop for the address, pet notes and buttons to call, text or navigate.",
        bullets: [
          "Kilometres and drive time for the day",
          "Open the whole route in Google Maps",
          "\"Time to leave\" email before each visit",
          "\"On my way\" and \"Running late\" in one tap",
        ],
        shot: { file: "route-optimization-1.webp", alt: "Route map with numbered pet pins" },
      },
      {
        title: "Optimize my route",
        text: "Pick a day at least 3 days ahead. We find a shorter driving order with new times that fit it, and show how much you'd save in km, colour coded so you know if it's worth it.",
        bullets: [
          "Green: worth it. Amber: a small saving. Grey: not worth asking",
          "You review every change before anything is sent",
          "Untick anyone whose time should stay",
          "Nobody is asked to move more than 2 hours",
        ],
        shot: { file: "route-optimization-2.webp", alt: "Optimize my route panel showing the km saved" },
      },
      {
        title: "Clients answer with one tap",
        text: "Each client gets an email: \"Yes, move it\" or \"Keep my time\". When they say yes, the appointment moves everywhere by itself.",
        bullets: [
          "Calendar, reminders and texts all move with it",
          "Two clients swapping times? Both must say yes first",
          "No answer means the original time stays",
          "Travel fees stay as booked, so invoices stay right",
        ],
        shot: { file: "route-optimization-3.webp", alt: "Email asking a client to accept a new time" },
      },
    ],
    included: [
      { text: "Client address, travel fee by distance and a maximum distance", plan: "pro" },
      { text: "Zone days: each area on its own days", plan: "pro" },
      { text: "\"We're nearby\" times that keep your route short", plan: "pro" },
      { text: "Route map, daily kilometres and Google Maps navigation", plan: "pro" },
      { text: "Optimize my route with one-tap client answers", plan: "pro" },
      { text: "Monthly mileage and travel-fee report", plan: "pro" },
    ],
  },
  {
    slug: "payments",
    icon: "card",
    color: "bg-emerald-600 shadow-emerald-200",
    chip: "Get paid faster",
    chipClass: "bg-emerald-50 text-emerald-700",
    title: "Integrated payments & invoices",
    card: "Deposits, card payments with tips, invoices with your taxes and no-show fees, paid straight into your own account.",
    meta: {
      title: "Payments, Deposits & Invoices for Dog Groomers | SimpleBookMe",
      description:
        "Take deposits, card payments with tips and no-show fees, and send invoices with GST/PST/HST after each groom. Money goes straight to your own Stripe account.",
    },
    h1: "Get paid for every groom, without chasing anyone",
    intro:
      "Ask for a deposit when they book, send the invoice when the visit ends, and let clients pay and tip from their phone. The money goes straight to you, with no cut taken.",
    sections: [
      {
        title: "Deposits that cut no-shows",
        text: "Ask for a deposit with your own Stripe, Square or PayPal link. Clients see it in their confirmation, and you tick it off as paid.",
        bullets: [
          "Your own payment link, your own account",
          "Your deposit policy shown to clients",
          "Paid deposits come off the invoice automatically",
        ],
        shot: { file: "payments-1.webp", alt: "Confirmation email with a Pay deposit button" },
      },
      {
        title: "Invoices after every visit",
        text: "When a visit ends, you get its invoice by email: the services, the travel fee, the deposit taken off and your taxes added. Adjust it and send it in one tap.",
        bullets: [
          "GST / PST / HST added for you",
          "Add or remove items, change the price",
          "Clients pay from the invoice, then it's marked paid",
        ],
        shot: { file: "payments-2.webp", alt: "Invoice editor with services, quick add-ons and a Send to client button" },
        extra: { file: "payments-2_2.webp", alt: "Invoice email the client gets, with a Pay button" },
      },
      {
        title: "Card payments, tips and no-show fees",
        text: "Connect Stripe once. Clients pay and tip on their phone with a link or a QR code in the van, and you can charge a no-show fee to a saved card.",
        bullets: [
          "Pay link or QR code, with tips",
          "Card on file and no-show fees in one tap",
          "No cut taken by SimpleBookMe",
        ],
        shot: { file: "payments-3.webp", alt: "Pay page with tip options on a phone" },
      },
    ],
    included: [
      { text: "Deposits with your own Stripe, Square or PayPal link", plan: "basic" },
      { text: "Invoices you review and send after each visit", plan: "pro" },
      { text: "GST / PST / HST on invoices", plan: "pro" },
      { text: "Card payments with tips (pay link or QR code)", plan: "pro" },
      { text: "Card on file and no-show fees", plan: "pro" },
    ],
  },
  {
    slug: "client-history",
    icon: "clipboard",
    color: "bg-teal-600 shadow-teal-200",
    chip: "Know before you go",
    chipClass: "bg-teal-50 text-teal-700",
    isNew: true,
    title: "Client history & groomer prep",
    card: "Every pet's history, difficulty and health notes, and a pet profile the owner fills in too: vaccines, vet and health, with an email to you when they change it.",
    meta: {
      title: "Client & Pet Profiles for Dog Groomers | SimpleBookMe",
      description:
        "Pet profiles with notes, vaccines, groom difficulty and health issues, full visit history, a profile shared with the pet's owner, and alerts for new, loyal and top-spending clients.",
    },
    h1: "Walk into every groom already knowing the pet",
    intro:
      "Every client and pet has a profile with your notes and their full history. Difficulty and health warnings show up on their next appointment, and each booking request tells you who's asking.",
    sections: [
      {
        title: "A profile for every client and pet",
        text: "Breed, temperament, allergies, preferred cut and vaccines, plus every past visit with its notes, report card and payment. Add clients by hand or import them from MoeGo or a spreadsheet.",
        bullets: [
          "Vaccination records with expiry alerts",
          "Visit history, no-shows and cancellations",
          "Add, remove and import clients",
          "Private to you, protected by a code sent to your email",
        ],
        shot: { file: "client-history-1.webp", alt: "Client profile with pets and visit history" },
      },
      {
        title: "Be ready before you arrive",
        text: "Rate each pet's groom as easy, medium or hard, note how long it takes, and flag known health issues. They show up as badges on that pet's next appointment.",
        bullets: [
          "Green, yellow and red difficulty",
          "Usual groom time, updated after each visit",
          "Health warning with your note",
          "Expired vaccine warnings on your schedule",
        ],
        shot: { file: "client-history-2.webp", alt: "Upcoming appointment with difficulty and health badges" },
      },
      {
        title: "A pet profile you share with the owner",
        text: "After a new pet's first booking, the owner gets an email asking them to fill in its profile: vaccinations, vet, health conditions, medications and anything you should know. You both see the same profile and its grooming history from your booking emails, and you get an email whenever they change it.",
        bullets: [
          "Owners add vaccines with expiry dates, vet and emergency contact",
          "What they told you when booking is already filled in",
          "An email to you listing exactly what changed",
          "Your difficulty, health and private notes are never shown to them",
        ],
      },
      {
        title: "Know who's booking",
        text: "Every booking request says whether it's a new client or a regular: how many visits, how long they've been with you and what they've spent.",
        bullets: [
          "New client, Regular, Long-time client and Top spender tags",
          "No-show and cancellation history at a glance",
          "Filter your client list by tag",
        ],
        shot: { file: "client-history-3.webp", alt: "Booking request email showing a returning top-spending client" },
      },
    ],
    included: [
      { text: "New, returning and top-spender details in every booking request", plan: "basic" },
      { text: "Pet profile shared with the owner, with change alerts", plan: "basic" },
      { text: "Client and pet profiles with full visit history", plan: "pro" },
      { text: "Pet difficulty, groom time and health badges", plan: "pro" },
      { text: "Vaccination records with expiry alerts", plan: "pro" },
      { text: "Client tags and filters", plan: "pro" },
      { text: "Import clients from MoeGo or a spreadsheet", plan: "pro" },
    ],
  },
  {
    slug: "reminders",
    icon: "bell",
    color: "bg-amber-500 shadow-amber-200",
    chip: "Fewer no-shows",
    chipClass: "bg-amber-50 text-amber-800",
    title: "Automatic reminders & rebooking",
    card: "Confirmations, day-before reminders, rebook reminders when each pet is due and recurring visits, all sent for you.",
    meta: {
      title: "Automatic Reminders & Rebooking for Dog Groomers | SimpleBookMe",
      description:
        "Confirmations with calendar invites, reminders the day before, rebook reminders when each pet is due, and recurring visits. Fewer no-shows, fuller calendar.",
    },
    h1: "Fewer no-shows. More clients coming back.",
    intro:
      "Clients get a confirmation and a reminder without you lifting a finger. When a pet is due again, the owner gets a button to rebook, so regulars stay regular.",
    sections: [
      {
        title: "Confirmations and reminders, sent for you",
        text: "When you confirm, the client gets a confirmation with a calendar invite. The day before, they get a reminder with the time, the address and your policy.",
        bullets: [
          "Calendar invite for Google, Apple and Outlook",
          "Reminder the day before",
          "A cancellation-request link, so they tell you instead of not showing up",
        ],
        shot: { file: "reminders-1.webp", alt: "Appointment reminder email" },
      },
      {
        title: "Rebook reminders that bring them back",
        text: "Most dogs need a groom every 4 to 8 weeks, but owners forget. A week before each pet is due, the owner gets an email with a button to book again.",
        bullets: [
          "Your interval, from 3 to 12 weeks",
          "Uses the pet's name, so it feels personal",
          "Skipped if they've already rebooked",
        ],
        shot: { file: "reminders-2.webp", alt: "Rebook reminder email with a Book the next groom button" },
      },
      {
        title: "Regulars on autopilot",
        text: "Set a regular to \"every 6 weeks\" and their visits are booked ahead automatically, with reminders. Text clients in one tap from your own phone.",
        bullets: [
          "Recurring appointments in one click",
          "One-tap texts: on my way, running late, all done",
          "Replies come straight to your phone",
        ],
        shot: { file: "reminders-3.webp", alt: "Repeat this appointment every 6 weeks" },
      },
    ],
    included: [
      { text: "Confirmations with calendar invite", plan: "basic" },
      { text: "Reminder the day before", plan: "basic" },
      { text: "Rebook reminders when each pet is due", plan: "basic" },
      { text: "Recurring appointments", plan: "pro" },
      { text: "One-tap texts from your own phone", plan: "pro" },
    ],
  },
  {
    slug: "grooming-website",
    icon: "globe",
    color: "bg-rose-500 shadow-rose-200",
    chip: "Ready in minutes",
    chipClass: "bg-rose-50 text-rose-700",
    isNew: true,
    title: "A website that wins new clients",
    card: "Your own grooming website with services, before-and-after gallery and Google reviews, plus a shop: clients add your products to their groom and you bring them.",
    meta: {
      title: "Dog Grooming Website Builder with Online Booking & Shop | SimpleBookMe",
      description:
        "A professional dog grooming website in minutes: services and prices, before-and-after gallery, Google reviews, report cards, online booking and a shop for your products.",
    },
    h1: "A professional grooming website, ready in minutes",
    intro:
      "Answer a few questions and your website is live: your services and prices, your photos, your reviews, a shop for your favourite products and a Book Now button on every page. No designer, no tech skills.",
    sections: [
      {
        title: "Everything a pet parent looks for",
        text: "A homepage with your story, one-tap Call and Message, whether you're open right now, your services and prices, where you groom and what clients say. It looks great on phones, where most clients find you.",
        bullets: [
          "About us right under the Book Now button",
          "Call, Message and \"Open now\" hours in one row",
          "Amenities: certified groomer, cage-free, cards, e-Transfer and more",
          "Services with photos, packages and sale prices",
          "\"Where we groom\" with a travel-fee check",
          "Weekly schedule showing where you are each day",
          "Keep your home address private",
        ],
        shot: { file: "grooming-website-1.webp", alt: "Pet grooming website homepage" },
      },
      {
        title: "Show off your work",
        text: "A gallery of your best grooms, with a before-and-after slider and a short caption under each photo.",
        bullets: [
          "Before-and-after slider, added when you pick two photos",
          "Captions under your photos",
          "Your own photo, so clients know who's coming",
        ],
        shot: { file: "grooming-website-2.webp", alt: "Gallery of grooms with captions" },
        extra: { file: "grooming-website-2_2.webp", alt: "Before-and-after slider" },
      },
      {
        title: "Know every pet before you arrive",
        text: "Every client who books gets a profile with their pets. Rate how each pet is to groom with three coloured squares, save how long their groom takes, and note any health issues. When they book again, it's all shown on the appointment, so you're reminded before you arrive.",
        bullets: [
          "Groom difficulty at a glance: green easy, yellow medium, red hard",
          "Groom time per pet, so you plan your day realistically",
          "Known health issues, off by default, with a note when on",
          "Shown on the next booking as a reminder, with visit history and vaccines",
        ],
        shot: { file: "grooming-website-3.webp", alt: "Pet cards with groom difficulty squares, groom time and health issues" },
      },
      {
        title: "A shop that sells while you groom",
        text: "Sell the shampoo, bandanas and brushes you already recommend. Clients add them while booking with \"Add items to your booking\", and you bring them to the groom. Match products to your services: before the visit, the reminder email suggests them, and the client adds them with one tap. No shipping, no extra app.",
        bullets: [
          "\"Add items to your booking\" right on your Services page",
          "Match products to services, e.g. a slicker brush with De-shedding Treatment",
          "Suggested in the reminder email, added before the groom in one tap",
          "You get a \"Bring to this visit\" note, and items go on the invoice",
          "Your own Shop page, with sale prices and an optional Buy now link",
        ],
        shot: { file: "grooming-website-4.webp", alt: "Services page with an Add items to your booking button" },
        extra: { file: "grooming-website-4_4.webp", alt: "Shop page with products, prices and Add buttons" },
      },
    ],
    included: [
      { text: "Your own website and booking link", plan: "basic" },
      { text: "About us, Call / Message / Hours row and amenities", plan: "basic" },
      { text: "Gallery and before-and-after slider", plan: "basic" },
      { text: "Review requests after each visit", plan: "basic" },
      { text: "Photos on service cards and gallery captions", plan: "pro" },
      { text: "Grooming report cards with photos", plan: "pro" },
      { text: "Pet difficulty, groom time and health notes on bookings", plan: "pro" },
      { text: "Shop: products added to bookings and suggested in reminders", plan: "pro" },
      { text: "No SimpleBookMe branding", plan: "pro" },
    ],
  },
];

export const featurePage = (slug: string) => PET_FEATURE_PAGES.find((f) => f.slug === slug) ?? null;
export const featureHref = (slug: string) => `/pet-grooming/features/${slug}`;

/* Shown under every "Create your site" button. */
export const CREATE_NOTE = "Free to try · no login or payment needed · takes a few minutes";
