import { FREE_BOOKINGS } from "./petPlans";
import { staffPriceText } from "./staff";
/*
 * The headline features on /pet-grooming: six main cards, then two under
 * "For salon groomers" (group: "salon": team, accounting) and two under
 * "For mobile groomers" (group: "mobile"), each with its own page
 * (/pet-grooming/features/{slug}). Screenshots: put them in
 * public/images/pet/features/ with the file names below; until a file is
 * there, the page shows a neat placeholder instead.
 */

export type FeatureIcon = "calendar" | "route" | "card" | "clipboard" | "bell" | "globe" | "shop" | "offline" | "team" | "ledger";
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
  group?: "mobile" | "salon"; // shown under "For mobile groomers" / "For salon groomers", not in the six main cards
  icon: FeatureIcon;
  color: string; // icon tile (Tailwind classes, written out in full)
  chip: string;
  chipClass: string;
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
    card: "Clients pick their services and only see times you're really free, and new pets answer your questions first, so they can only book what you'll take.",
    meta: {
      title: "Smart Booking Calendar for Dog Groomers | SimpleBookMe",
      description:
        "Online booking for dog groomers: clients book services and packages in real open times, new pets are screened by your rules, and you confirm in one tap.",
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
    slug: "shop",
    icon: "shop",
    color: "bg-orange-500 shadow-orange-200",
    chip: "Extra income",
    chipClass: "bg-orange-50 text-orange-700",
    title: "Your own small shop",
    card: "Sell the shampoo, bandanas and brushes you already recommend. Clients add them to their booking or from their reminder email, and you bring them to the groom.",
    meta: {
      title: "Sell Products With Every Groom | SimpleBookMe",
      description:
        "Add a small shop to your grooming site: clients add shampoo, brushes and bandanas to their booking or reminder email, and you bring them. No shipping.",
    },
    h1: "Earn more from every groom with your own small shop",
    intro:
      "Sell the products you already recommend. Clients add them while booking or from their reminder email, you bring them to the visit, and they go on the invoice. No shipping, no extra app.",
    sections: [
      {
        title: "Clients add products while booking",
        text: "Your Services page gets an \"Add items to your booking\" button, and your website gets its own Shop page with photos, prices and sale prices. Clients pick what they want with their groom.",
        bullets: [
          "\"Add items to your booking\" right on your Services page",
          "Your own Shop page, with photos, prices and sale prices",
          "An optional Buy now link for products you ship",
        ],
        shot: { file: "grooming-website-4.webp", alt: "Services page with an Add items to your booking button" },
        extra: { file: "grooming-website-4_4.webp", alt: "Shop page with products, prices and Add buttons" },
      },
      {
        title: "Suggested at the right moment",
        text: "Match products to your services. Before the visit, the reminder email suggests them, and the client adds them to the appointment with one tap.",
        bullets: [
          "Match products to services, e.g. a slicker brush with De-shedding Treatment",
          "Suggested in the reminder email the day before",
          "Added to the appointment in one tap, no account needed",
        ],
      },
      {
        title: "You bring it, it's on the invoice",
        text: "Every booking with products shows a \"Bring to this visit\" note, so nothing is forgotten in the van. The items go on the invoice with the groom.",
        bullets: [
          "\"Bring to this visit\" in booking emails and your Upcoming list",
          "Products added to the invoice automatically",
          "Paid with the groom, straight to your account",
        ],
      },
    ],
    included: [
      { text: "Shop page with photos, prices and sale prices", plan: "pro" },
      { text: "\"Add items to your booking\" on your Services page", plan: "pro" },
      { text: "Products suggested in reminder emails, added in one tap", plan: "pro" },
      { text: "\"Bring to this visit\" notes and items on the invoice", plan: "pro" },
    ],
  },
  {
    slug: "route-optimization",
    group: "mobile",
    icon: "route",
    color: "bg-violet-600 shadow-violet-200",
    chip: "Mobile groomers",
    chipClass: "bg-violet-50 text-violet-700",
    title: "Route optimization: less driving, less fuel",
    card: "See your day on a map, find a shorter driving order, and offer clients new times they accept with one tap. Fewer kilometres, less fuel, more grooming.",
    meta: {
      title: "Route Optimization for Mobile Groomers | SimpleBookMe",
      description:
        "Save fuel and driving time: see your stops on a map, find a shorter order, and let clients accept new times in one tap. Built for mobile dog groomers.",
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
    slug: "offline-mode",
    group: "mobile",
    icon: "offline",
    color: "bg-sky-600 shadow-sky-200",
    chip: "Works without signal",
    chipClass: "bg-sky-50 text-sky-700",
    title: "Your day, even without signal",
    card: "Your visits, addresses, phone numbers and pet notes saved on your phone and locked with a PIN, plus a \"Your day\" email every morning. Dead zones and underground parking are no problem.",
    meta: {
      title: "Offline Mode for Mobile Groomers | SimpleBookMe",
      description:
        "Grooming software that works without signal: your day's visits, addresses and pet notes saved on your phone with a PIN, plus a morning email.",
    },
    h1: "No signal? Your whole day is still on your phone",
    intro:
      "Rural roads, underground parking, buildings with no reception: your visits, addresses, phone numbers and pet notes stay on your phone, locked with your PIN. And every morning, your day lands in your inbox.",
    sections: [
      {
        title: "\"Your day\" email every morning",
        text: "Pick a time between 5 and 9 AM. One email lists every visit in order: address, phone, pet, allergies, health, your notes and what to bring. Your email app keeps it, so it opens without signal.",
        bullets: [
          "Every visit in order, with an Open in Maps link",
          "Pet details, allergies, health and behaviour warnings",
          "Your private notes included, or left out: your choice",
          "No visits that day, no email",
        ],
      },
      {
        title: "My day: an app on your home screen",
        text: "Open My day with signal and today's and tomorrow's visits are saved on your phone. No signal? Open it from the same icon, enter your PIN and everything is there, with big Call, Text and Map buttons.",
        bullets: [
          "Today and tomorrow, saved again each time you have signal",
          "Shows when it was saved, so you know what's up to date",
          "Calls and texts work with just cell signal",
          "Tip: download your area in Google or Apple Maps for offline directions",
        ],
      },
      {
        title: "Your clients' details stay protected",
        text: "The saved day is encrypted on your phone. Without your PIN, nobody can read it, even with the phone in their hands.",
        bullets: [
          "Only today and tomorrow, never your full client list",
          "Deletes itself when the day is over",
          "5 wrong PINs, \"Lock this phone\" or turning it off deletes it",
          "Locks again after 10 minutes unused, and it's off until you turn it on",
        ],
      },
    ],
    included: [
      { text: "\"Your day\" email every morning, at the hour you choose", plan: "pro" },
      { text: "My day screen with Call, Text and Map buttons", plan: "pro" },
      { text: "Saved on your phone, opens without signal", plan: "pro" },
      { text: "PIN-protected and deleted when the day is over", plan: "pro" },
    ],
  },
  {
    slug: "payments",
    icon: "card",
    color: "bg-emerald-600 shadow-emerald-200",
    chip: "Get paid faster",
    chipClass: "bg-emerald-50 text-emerald-700",
    title: "Get paid your way",
    card: "Cash, your own card machine, e-Transfer, card online with tips or your own payment link: you choose, and invoices show clients exactly how to pay you.",
    meta: {
      title: "Payments, Deposits & Invoices for Groomers | SimpleBookMe",
      description:
        "Get paid by cash, card machine, e-Transfer, card online or your own link. Deposits, invoices with GST/PST/HST, tips and no-show fees for dog groomers.",
    },
    h1: "Get paid for every groom, without chasing anyone",
    intro:
      "Choose how clients pay you, ask for a deposit when they book, and send the invoice when the visit ends. Clients only get a payment link if you take online payments, and the money goes straight to you, with no cut taken.",
    sections: [
      {
        title: "You choose how clients pay",
        text: "When you set up your site, tick every way you take payment. Cash only? Clients never get a payment link: their confirmation and invoice simply say how to pay. Take payments online? They get a Pay button.",
        bullets: [
          "Cash, or card on your own machine (Square, Clover, Moneris…)",
          "Interac e-Transfer, with your email or phone on the invoice",
          "Card online with tips, or your own PayPal.me, Square or Stripe link",
          "\"How to pay\" in every booking confirmation; change it any time",
        ],
      },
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
        text: "When a visit ends, you get its invoice by email: the services, the travel fee, the deposit taken off and your taxes added. Adjust it and send it in one tap. It shows a Pay button or your other ways to pay, based on what you chose.",
        bullets: [
          "GST / PST / HST added for you",
          "Add or remove items, change the price",
          "A Pay button only if you take online payments",
          "Paid online? It's marked paid automatically",
        ],
        shot: { file: "payments-2.webp", alt: "Invoice editor with services, quick add-ons and a Send to client button" },
        extra: { file: "payments-2_2.webp", alt: "Invoice email the client gets, with a Pay button" },
      },
      {
        title: "Card payments, tips and no-show fees",
        text: "Want card payments online? Connect Stripe once. Clients pay and tip on their phone with a link or a QR code in the van, and you can charge a no-show fee to a saved card.",
        bullets: [
          "Pay link or QR code, with tips",
          "Card on file and no-show fees in one tap",
          "No cut taken by SimpleBookMe",
        ],
        shot: { file: "payments-3.webp", alt: "Pay page with tip options on a phone" },
      },
    ],
    included: [
      { text: "Choose how you get paid: cash, card machine, e-Transfer or online", plan: "basic" },
      { text: "\"How to pay\" in booking confirmations", plan: "basic" },
      { text: "Deposits with your own Stripe, Square or PayPal link", plan: "basic" },
      { text: "Invoices with a Pay button or your ways to pay", plan: "pro" },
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
    title: "Client history & groomer prep",
    card: "Every pet's history, difficulty and health notes, and a pet profile the owner fills in too: vaccines, vet and health, with an email to you when they change it.",
    meta: {
      title: "Client & Pet Profiles for Dog Groomers | SimpleBookMe",
      description:
        "Pet profiles with vaccines, groom difficulty and health notes, full visit history, a profile shared with the owner, and alerts for top-spending clients.",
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
      title: "Reminders & Rebooking for Dog Groomers | SimpleBookMe",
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
    title: "A website that wins new clients",
    card: "Your own grooming website with your story, one-tap Call and Message, prices, gallery and reviews, plus Instagram posts made for you in one tap.",
    meta: {
      title: "Dog Grooming Website Builder with Booking | SimpleBookMe",
      description:
        "A dog grooming website in minutes: About us, Call and Message buttons, open-now hours, prices, gallery, reviews, booking and ready-made Instagram posts.",
    },
    h1: "A professional grooming website, ready in minutes",
    intro:
      "Answer a few questions and your website is live: your services and prices, your photos, your reviews, your amenities and a Book Now button on every page. No designer, no tech skills.",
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
        title: "Instagram posts in one tap",
        text: "Open Marketing in your editor and your next post is ready: a sale with the old price crossed out, this week's open spots from your real schedule, or your price list. Your logo, prices and booking link are already on it. Pick a photo, darken it so the text stands out, and share it to Instagram with a caption written for you.",
        bullets: [
          "Sale posts from the sales on your price list",
          "\"Open spots this week\" from your real open times, with your zone for each day",
          "Your price list as one clean image",
          "Post or story size, a caption with local hashtags, share or download",
        ],
        shot: { file: "grooming-website-5.webp", alt: "Instagram stories made in SimpleBookMe: a 20% off sale and a price list" },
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
    ],
    included: [
      { text: "Your own website and booking link", plan: "basic" },
      { text: "About us, Call / Message / Hours row and amenities", plan: "basic" },
      { text: "Instagram posts: sale, open spots and price list, with captions", plan: "basic" },
      { text: "Instagram posts without the SimpleBookMe credit", plan: "pro" },
      { text: "Gallery and before-and-after slider", plan: "basic" },
      { text: "Review requests after each visit", plan: "basic" },
      { text: "Photos on service cards and gallery captions", plan: "pro" },
      { text: "Grooming report cards with photos", plan: "pro" },
      { text: "Pet difficulty, groom time and health notes on bookings", plan: "pro" },
      { text: "No SimpleBookMe branding", plan: "pro" },
    ],
  },
  {
    slug: "team-management",
    group: "salon",
    icon: "team",
    color: "bg-violet-600 shadow-violet-200",
    chip: "For salons with a team",
    chipClass: "bg-violet-50 text-violet-700",
    title: "Your team on one shared calendar",
    card: "Each groomer with their own hours and services, everyone's day side by side, and commissions and tips worked out for payday, without a spreadsheet.",
    meta: {
      title: "Team Scheduling & Commissions for Grooming Salons | SimpleBookMe",
      description:
        "Grooming salon software for teams: a shared calendar with a column per groomer, their own hours and services, and commission and tips ready for payroll.",
    },
    h1: "Run the whole salon from one calendar",
    intro: `Add your groomers, set who works when and what they do, and see everyone's day side by side. Commissions and tips add up by themselves, so payday takes minutes. Each groomer is ${staffPriceText()}/month on Pro, and you're never counted.`,
    sections: [
      {
        title: "One shared calendar for the whole team",
        text: "Set the days and hours each groomer works and the services they do. The day view shows a column per groomer, so you see the whole salon at a glance, and bookings never clash.",
        bullets: [
          "Own hours, days off and services for each groomer",
          "Day view with a column per groomer",
          "Filter Upcoming by groomer",
          "Move a visit to another groomer in one tap",
        ],
      },
      {
        title: "Clients choose their groomer, or anyone available",
        text: "Your booking page shows your team with photos. Regulars pick their favourite groomer; new clients can choose \"Anyone available\" to get the most open times, and the visit goes to whoever is free.",
        bullets: [
          "Groomer photos and names on your booking page",
          "\"Anyone available\" shows the most open times",
          "Only the services each groomer does can be booked with them",
        ],
      },
      {
        title: "Commissions without the spreadsheet",
        text: "Set each groomer's commission rate with a start date. Every visit is worked out at the rate of that day, so a raise never changes past pay. Card tips go to the groomer who did the visit.",
        bullets: [
          "Commission per groomer, with a start date for every change",
          "Card tips credited to the right groomer",
          "Team pay and what the salon keeps, shown in Earnings",
          "Payroll CSV for your accountant or payroll service",
        ],
      },
      {
        title: "Every groomer knows their day",
        text: "No logins to manage: each groomer gets a private My day link with today's and tomorrow's visits, pet details and notes, and can get their day by email every morning.",
        bullets: [
          "Private My day page for each groomer",
          "Morning email with only their own visits",
          "Client phone numbers only if you allow it",
        ],
      },
    ],
    included: [
      { text: "Own hours, services and calendar for each groomer", plan: "pro" },
      { text: "Day view with a column per groomer", plan: "pro" },
      { text: "Clients pick a groomer or anyone available", plan: "pro" },
      { text: "Commissions with start dates, card tips and payroll CSV", plan: "pro" },
      { text: "Team pay and what you keep, in Earnings", plan: "pro" },
      { text: "Private My day page and morning email for each groomer", plan: "pro" },
    ],
  },
  {
    slug: "accounting",
    group: "salon",
    icon: "ledger",
    color: "bg-lime-600 shadow-lime-200",
    chip: "Know your numbers",
    chipClass: "bg-lime-50 text-lime-800",
    title: "Earnings, expenses and tax-time reports",
    card: "What you earned and what you really kept: expenses, team pay and profit every month, money to set aside for taxes, and a year-end file for your accountant.",
    meta: {
      title: "Accounting for Dog Groomers: Profit & Tax Reports | SimpleBookMe",
      description:
        "Grooming software with earnings, expenses and real profit per month, a tax set-aside, sales tax reports for Canada and a year-end pack for your accountant.",
    },
    h1: "Know what you really made, every month",
    intro:
      "Your earnings add up from your bookings by themselves. Add your expenses and see your real profit, how much to put aside for taxes, and a year-end file your accountant will love.",
    sections: [
      {
        title: "Earnings, week by week",
        text: "Every visit counts automatically: services, travel fees, shop sales and card tips. See each week, month or year next to the one before, and add cash tips or refunds by hand.",
        bullets: [
          "Earnings per week, month and year, from your bookings",
          "Compared with the period before",
          "Cash tips, walk-ins and refunds added by hand",
        ],
      },
      {
        title: "Expenses and your real profit",
        text: "Add an expense in seconds: products, fuel, rent, insurance, tools and more. Rent and insurance repeat every month by themselves. Earnings then shows total earned, minus team pay and expenses, equals your profit.",
        bullets: [
          "Ten categories, with a breakdown for each month",
          "Monthly expenses that repeat on their own",
          "Profit after team pay and expenses, every period",
        ],
      },
      {
        title: "No surprise at tax time",
        text: "Choose a share of your profit to set aside for income tax. Every month shows how much to put away and what's left for you to spend.",
        bullets: [
          "Your own percentage, or off",
          "\"Set aside\" and \"Yours to spend\" every month",
        ],
      },
      {
        title: "Sales tax report for Canada",
        text: "Pick your province and see the GST/HST, PST or QST you collected on your invoices, the tax you paid on expenses, and what to remit, monthly, quarterly or yearly, ready for your return.",
        bullets: [
          "Collected from the tax on the invoices you sent",
          "Input tax credits from the tax on your expenses",
          "Every province, including Quebec's QST",
        ],
      },
      {
        title: "A year-end pack for your accountant",
        text: "One file with the whole year: income by category, team pay, expenses by category, profit, sales tax and distance driven, plus month by month. In January, your year's numbers also arrive by email.",
        bullets: [
          "One CSV that opens in Excel, Numbers or Google Sheets",
          "Your year in numbers, by email every January",
        ],
      },
    ],
    included: [
      { text: "Earnings per week, month and year", plan: "pro" },
      { text: "Expenses with monthly repeats", plan: "pro" },
      { text: "Profit after team pay and expenses", plan: "pro" },
      { text: "Set aside for taxes", plan: "pro" },
      { text: "Sales tax report (Canada)", plan: "pro" },
      { text: "Year-end pack for your accountant", plan: "pro" },
      { text: "GST / PST / HST on invoices", plan: "pro" },
    ],
  },
];

export const featurePage = (slug: string) => PET_FEATURE_PAGES.find((f) => f.slug === slug) ?? null;
export const featureHref = (slug: string) => `/pet-grooming/features/${slug}`;

/* Shown under every "Create your site" button. */
export const CREATE_NOTE = `First ${FREE_BOOKINGS} grooms free · no card, no login · takes a few minutes`;
