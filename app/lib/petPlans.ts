/*
 * Pet grooming plans: Basic and Pro (monthly, USD or CAD). New sites start
 * free with every Pro feature for their first FREE_BOOKINGS bookings, for up
 * to TRIAL_DAYS days (whichever comes first). Pure, safe in the browser.
 *
 * Subscriptions live in public.site_subscriptions (supabase/pet_subscriptions.sql),
 * written only by the Stripe webhook. computeEntitlements() turns a row
 * into what the site may use; app/lib/plan.ts loads the row on the server.
 */

/*
 * The free start: the first 100 bookings are free, for up to 90 days.
 * "Bookings" = rows in booking_appointments (cancelled ones are deleted, so
 * they don't count). Sites created before this keep their old end date.
 */
import { STAFF_FORWARD_TEXTS, STAFF_TEXTS, TRIAL_STAFF_SEATS, staffOffered, staffPriceText, staffReplyPriceText } from "./staff";

export const FREE_BOOKINGS = 100;
export const TRIAL_DAYS = 90;
export const FREE_OFFER = `First ${FREE_BOOKINGS} grooms free`; // ads, badges, headlines
export const FREE_OFFER_DETAIL = `Your first ${FREE_BOOKINGS} bookings are free with every Pro feature, for up to ${TRIAL_DAYS} days. No card, no login.`;

export type PetPlanKey = "basic" | "pro" | "proplus";

/* Pro Plus: texts a site may send each month (reminders + replies). Incoming texts are free. */
export const PRO_PLUS_TEXTS = 300;

/*
 * Pro Plus = everything in Pro + automatic text reminders and two-way
 * texting (Twilio), PRO_PLUS_TEXTS texts a month. It's
 * hidden from pricing pages and Billing until NEXT_PUBLIC_PRO_PLUS=on, so
 * only Basic and Pro are advertised. Subscribers to it count as Pro
 * everywhere (tier "pro") and also get entitlements.autoTexts.
 */
export const proPlusOffered = () => process.env.NEXT_PUBLIC_PRO_PLUS === "on";


/* Plans shown on pricing pages / Billing (Pro Plus only when offered). */
export const shownPlanKeys = (current?: PetPlanKey | null): PetPlanKey[] =>
  proPlusOffered() || current === "proplus" ? ["basic", "pro", "proplus"] : ["basic", "pro"];

export type PetPlan = {
  key: PetPlanKey;
  name: string;
  monthlyPrice: number; // same number in USD and CAD
  priceEnv: string; // Stripe price ID (USD with a CAD currency option)
  tagline: string;
  features: string[];
};

/*
 * Every pet grooming feature, in one place: who it is for (mobile
 * groomers or every groomer) and which plan has it. The pricing page,
 * Billing, emails and landing page all read from this list.
 */
export type FeatureAudience = "mobile" | "all";

/*
 * Feature groups: pricing cards and the landing page show one line per
 * group with a "?" that opens its features (components/pet/FeatureGroupList.tsx).
 */
export type FeatureGroupKey =
  | "booking" | "reminders" | "payments" | "accounting" | "clients" | "website" | "marketing" | "team" | "data"
  | "m-route" | "m-optimize" | "m-travel" | "m-zones" | "m-day" | "m-report";

export const FEATURE_GROUPS: { key: FeatureGroupKey; icon: string; label: string; blurb: string }[] = [
  { key: "booking", icon: "📅", label: "Smart booking & calendar", blurb: "Clients book real open times for the services and pets you take." },
  { key: "reminders", icon: "🔔", label: "Reminders & messages", blurb: "Confirmations, reminders and rebook nudges go out for you." },
  { key: "payments", icon: "💳", label: "Integrated payments", blurb: "Deposits, invoices and card payments, paid straight to you." },
  { key: "accounting", icon: "📒", label: "Earnings & accounting", blurb: "Earnings, expenses, real profit and reports for tax time." },
  { key: "clients", icon: "🐾", label: "Clients & pet profiles", blurb: "Every pet's history, notes and vaccines in one place." },
  { key: "website", icon: "🌐", label: "Your grooming website", blurb: "A homepage, gallery and services page that look like you." },
  { key: "marketing", icon: "📣", label: "Marketing & sales", blurb: "Reviews, Instagram posts, sales and a small shop." },
  { key: "team", icon: "👥", label: "Staff & team", blurb: `Add your groomers for ${staffPriceText()}/month each. Working alone? Nothing extra.` },
  { key: "data", icon: "🔒", label: "Your data is yours", blurb: "Private, yours to download, yours to delete." },
  { key: "m-route", icon: "🗺️", label: "Route map & navigation", blurb: "Your whole day on a map, then one tap to Google Maps." },
  { key: "m-optimize", icon: "⚡", label: "Shorter driving days", blurb: "A better order for your stops, and bookings that fit your route." },
  { key: "m-travel", icon: "🚗", label: "Travel fees & drive time", blurb: "Travel fees by distance, and time to drive between visits." },
  { key: "m-zones", icon: "📍", label: "Zone days & service area", blurb: "Each area on its own days, so you're not crossing town." },
  { key: "m-day", icon: "📶", label: "Your day, even without signal", blurb: "Your visits on your phone and in your inbox, ready before you leave." },
  { key: "m-report", icon: "📊", label: "Mileage & travel-fee report", blurb: "Distance, fees and earnings per day, ready for tax time." },
];

export type PetFeature = {
  title: string; // short, for plan lists
  text: string; // one sentence, for the landing page
  audience: FeatureAudience;
  plan: PetPlanKey;
  group: FeatureGroupKey;
};

export const PET_FEATURES: PetFeature[] = [
  /* ---- every groomer, Basic ---- */
  { audience: "all", plan: "basic", group: "booking", title: "Your own booking page and link", text: "Clients see your services and prices and request a time, any hour of the day." },
  { audience: "all", plan: "basic", group: "booking", title: "Smart calendar: service lengths and weekly hours, no double-bookings", text: "Each service blocks the time it really takes, and clients only see times you are free." },
  { audience: "all", plan: "basic", group: "reminders", title: "Confirmations with calendar invite, reminder the day before", text: "Clients get a confirmation and a reminder automatically, so fewer no-shows." },
  { audience: "all", plan: "basic", group: "marketing", title: "Review requests after each visit", text: "A friendly email asks happy clients for a Google review." },
  { audience: "all", plan: "basic", group: "reminders", title: "Automatic rebook reminders when each pet is due", text: "A week before each pet is due, the owner gets a button to book again." },
  { audience: "all", plan: "basic", group: "booking", title: "Instant price estimate and \"Ask the groomer\" messages", text: "Owners pick size, coat and add-ons to see a price before they message you." },
  { audience: "all", plan: "basic", group: "payments", title: "Deposits with your own Stripe, Square or PayPal link", text: "Ask for a deposit to cut no-shows; it goes straight to your account." },
  { audience: "all", plan: "basic", group: "website", title: "Gallery, before-and-after slider and your photo", text: "Show your work and your face, so new clients trust you." },
  { audience: "all", plan: "basic", group: "booking", title: "Services page: clients add several services and book them together", text: "Each service is a card with its time and price; clients tap Add on what they want and see only times long enough for all of it." },
  { audience: "all", plan: "basic", group: "booking", title: "Packages: bundle services at your own price", text: "Bath, nails and teeth as one \"Spa package\": pick the services, set the price, and clients see how much they save." },
  { audience: "all", plan: "basic", group: "website", title: "Keep your home address private", text: "Show only your city or area: no street address and no map on your website." },
  { audience: "all", plan: "basic", group: "clients", title: "Digital agreement: clients accept your grooming policy", text: "Matting, senior pets, late cancellations: clients tick \"I agree\" when booking, and you keep a record." },

  { audience: "all", plan: "basic", group: "booking", title: "Clients can request a cancellation; you approve in one tap", text: "A link in every confirmation and reminder lets clients ask to cancel. You approve it, the time opens up and their reminders stop." },
  { audience: "all", plan: "basic", group: "payments", title: "Get paid your way: cash, card machine, e-Transfer or online", text: "Choose how clients pay you; they only get a payment link if you take online payments, and confirmations say how to pay." },
  { audience: "all", plan: "basic", group: "booking", title: "Service rules: new-pet questions decide who can book each service", text: "Weight, breed, coat, matting, age and behaviour: pets a service can't take are asked to contact you instead of booking." },
  { audience: "all", plan: "basic", group: "clients", title: "Pet profile shared with the owner", text: "Owners fill in vaccines, vet and health after the first booking; you both see the history, and you're emailed when they change it." },
  { audience: "all", plan: "basic", group: "marketing", title: "Instagram posts made for you: sale, open spots and price list", text: "Your logo, prices and open times on a ready-to-share image with a caption. Pro removes the small SimpleBookMe credit." },
  { audience: "all", plan: "basic", group: "website", title: "Homepage About us, Call / Message / Hours and amenities", text: "Clients call or message in one tap, see if you're open now, and see what you offer, with Book Now always on screen on phones." },
  { audience: "all", plan: "basic", group: "clients", title: "Know who's booking: new, returning and top-spending clients", text: "Each booking request says if it's a new client, how many times they've been before and roughly what they've spent." },

  /* ---- every groomer, Pro ---- */
  { audience: "all", plan: "pro", group: "clients", title: "Client profiles: pets, notes and full visit history", text: "Breed, temperament, allergies, preferred cut and every past visit, private to you." },
  { audience: "all", plan: "pro", group: "booking", title: "Upcoming appointments with totals", text: "Every confirmed appointment in order, with what you will earn before tax." },
  { audience: "all", plan: "pro", group: "website", title: "A photo on each service card", text: "Show what a teddy-bear cut or a spa bath looks like, right on your Services page." },
  { audience: "all", plan: "pro", group: "website", title: "Descriptions under your gallery photos", text: "Tell the story of each groom: breed, cut and what made it special." },
  { audience: "all", plan: "pro", group: "website", title: "No SimpleBookMe branding on your site or emails", text: "Your website and emails show only your business." },
  { audience: "all", plan: "pro", group: "clients", title: "Vaccination records with expiry alerts", text: "Rabies, DHPP, Bordetella and more on each pet, with a warning on your schedule when one has expired." },
  { audience: "all", plan: "pro", group: "clients", title: "Import your clients from MoeGo or a spreadsheet", text: "Upload a CSV and your clients, pets, phone numbers, notes and vaccine dates come with you." },
  { audience: "all", plan: "pro", group: "payments", title: "GST / PST / HST on invoices", text: "Set your tax rates once and they're added to every invoice automatically." },
  { audience: "all", plan: "pro", group: "reminders", title: "Text clients in one tap from your own phone", text: "On my way, running late, reminders, all done: the message is written for you; it sends from your number, so replies come straight back." },
  { audience: "all", plan: "pro", group: "booking", title: "Run your day from your phone", text: "Upcoming visits, route, clients, payments and invoices all work on your phone, right from the van." },
  { audience: "all", plan: "pro", group: "booking", title: "Recurring appointments: \"every 6 weeks\" in one click", text: "Regulars are booked ahead automatically, with reminders, and clients get their dates by email." },
  { audience: "all", plan: "pro", group: "reminders", title: "Grooming report cards with photos", text: "After each visit, send photos and notes with a \"Book the next groom\" button and your review link." },
  { audience: "all", plan: "pro", group: "booking", title: "Waitlist that fills cancellations automatically", text: "When you cancel, people waiting for that day get an email with a link straight to the free time." },
  { audience: "all", plan: "pro", group: "payments", title: "Invoices you review and send after each visit", text: "When a visit ends you get the invoice by email: add or remove items, adjust the price, and send it with a Pay button or your ways to pay." },
  { audience: "all", plan: "pro", group: "payments", title: "Card payments with tips (pay link or QR code)", text: "Clients pay and tip on their phone; the money goes straight to your own Stripe account, no cut taken." },
  { audience: "all", plan: "pro", group: "payments", title: "Card on file and no-show fees", text: "Clients can save a card when booking, so you can charge your no-show fee in one tap." },

  { audience: "all", plan: "pro", group: "accounting", title: "Earnings per week, month and year", text: "Services, travel fees, shop sales and tips add up from your bookings, compared with the period before. Add cash tips or refunds by hand." },
  { audience: "all", plan: "pro", group: "accounting", title: "Expenses and real profit", text: "Add products, fuel, rent and more in seconds (rent and insurance repeat monthly) and see your profit after expenses and team pay." },
  { audience: "all", plan: "pro", group: "accounting", title: "Set aside for taxes", text: "Choose a share of your profit to put aside, and see each month what to save and what's yours to spend." },
  { audience: "all", plan: "pro", group: "accounting", title: "Year-end pack for your accountant", text: "One file with the year's income, expenses by category, team pay, profit, sales tax and distance driven, and your numbers by email every January." },
  { audience: "all", plan: "pro", group: "accounting", title: "Sales tax report (Canada)", text: "GST/HST, PST or QST collected on your invoices, tax paid on expenses and what to remit, monthly, quarterly or yearly." },

  { audience: "all", plan: "pro", group: "clients", title: "Pet difficulty, groom time and health notes on every appointment", text: "Rate each groom easy, medium or hard, note how long it takes and flag health issues; they show as badges on the pet's next visit." },
  { audience: "all", plan: "pro", group: "clients", title: "Client tags: Regular, Long-time, Top spender, No-shows", text: "Add, remove and filter clients, and see at a glance who your best and newest clients are." },
  { audience: "all", plan: "pro", group: "marketing", title: "Sale prices on any service or package", text: "Put a service on sale by a percentage: the old price is crossed out and the sale price shown beside it." },
  { audience: "all", plan: "pro", group: "booking", title: "Cancel any appointment in one tap, client told automatically", text: "Reminders, invoices and texts for it stop, the waitlist hears about the free time, and the client gets an email." },

  { audience: "all", plan: "pro", group: "marketing", title: "Shop: sell your favourite products, brought to the visit", text: "Shampoo, bandanas, brushes: clients add them when they book, to their next groom, or from a suggestion in their reminder email. You bring them, and they're on the invoice." },

  /* ---- mobile groomers, Pro ---- */
  { audience: "mobile", plan: "pro", group: "m-travel", title: "Client address, travel fee by distance and a maximum distance", text: "Clients enter their address and see your travel fee before they book." },
  { audience: "mobile", plan: "pro", group: "m-travel", title: "Drive-time blocking between visits", text: "Your calendar leaves room to drive, so you are never double-booked across town." },
  { audience: "mobile", plan: "pro", group: "m-zones", title: "Zone days: each area on its own days", text: "Burnaby on Tuesdays, North Van on Thursdays: clients in a zone only see its days." },
  { audience: "mobile", plan: "pro", group: "m-optimize", title: "\"We're nearby\" times that keep your route short", text: "Times right before or after a visit close by are highlighted, so clients fill your route." },
  { audience: "mobile", plan: "pro", group: "m-zones", title: "\"Where we groom\" on your homepage with a travel-fee check", text: "Visitors see your areas and days, type their address and find out if you come to them and what the trip costs." },
  { audience: "mobile", plan: "pro", group: "m-zones", title: "Your service area on the booking page (optional)", text: "A map of roughly where you work and your zone days; never your exact address." },
  { audience: "mobile", plan: "pro", group: "m-day", title: "Your day without signal: saved on your phone with a PIN", text: "Today's and tomorrow's visits, addresses and pet notes open in dead zones, encrypted and deleted when the day is over." },
  { audience: "mobile", plan: "pro", group: "m-day", title: "\"Your day\" email every morning", text: "Every visit in order with addresses, phone numbers, pet details and your notes, at the hour you choose." },
  { audience: "mobile", plan: "pro", group: "m-day", title: "\"Time to leave\" email before each visit", text: "We email you when it is time to head out, with directions." },
  { audience: "mobile", plan: "pro", group: "m-route", title: "Route map of your day with 🐶 and 🐱 pins", text: "See the whole day on a map and tap any stop for the details." },
  { audience: "mobile", plan: "pro", group: "m-day", title: "\"On my way\" and \"Running late\" emails in one tap", text: "From your route or upcoming list, tell the client when you'll arrive." },
  { audience: "mobile", plan: "pro", group: "m-route", title: "Daily driving and Google Maps navigation", text: "See how far you'll drive each day and open the whole route in Google Maps." },
  { audience: "mobile", plan: "pro", group: "m-optimize", title: "Optimize my route: a shorter day, new times clients accept in one tap", text: "Find a shorter driving order, see the km you'd save, review it, then clients accept or keep their time with one tap." },
  { audience: "mobile", plan: "pro", group: "m-zones", title: "Weekly schedule that shows which area you're in each day", text: "Your schedule page lists your hours and, next to each day, the area you groom in." },
  /* ---- Pro Plus (shown only when offered) ---- */
  { audience: "all", plan: "proplus", group: "reminders", title: "Automatic text reminders the day before", text: "Clients who ask get a reminder text before each visit, sent for you, so fewer no-shows. Your one-tap texts keep working too." },
  { audience: "all", plan: "proplus", group: "reminders", title: "Two-way texting: clients reply, you answer from your editor", text: "When a client replies to a reminder, you get an email and see it in your Texts inbox, where you can text them back." },
  { audience: "all", plan: "proplus", group: "reminders", title: `${PRO_PLUS_TEXTS} texts a month included`, text: `Reminders and your replies count toward the ${PRO_PLUS_TEXTS}; texts clients send you are free. Canadian mobile numbers only.` },

  { audience: "mobile", plan: "pro", group: "m-report", title: "Monthly mileage and travel-fee report (CSV)", text: "Distance driven, travel fees and earnings per day, ready for your accountant." },
];

const titles = (audience: FeatureAudience, plan: PetPlanKey) =>
  PET_FEATURES.filter((f) => f.audience === audience && f.plan === plan).map((f) => f.title);

/* Basic: for every groomer. */
export const BASIC_FEATURES = titles("all", "basic");
/* Pro adds, for every groomer: */
export const PRO_EXTRA_FEATURES = titles("all", "pro");
/* Pro adds, for mobile groomers: */
export const PRO_MOBILE_FEATURES = titles("mobile", "pro");
/* Pro Plus adds: */
export const PRO_PLUS_FEATURES = titles("all", "proplus");

/* The feature list to show publicly: Pro Plus features only when it's offered. */
/*
 * Staff & team (app/lib/staff.ts): an add-on, so it's not in PET_FEATURES
 * (plan cards and emails leave it out). Shown on the landing pages
 * (English and translated) when NEXT_PUBLIC_STAFF is on.
 */
export const TEAM_FEATURES: PetFeature[] = [
  { audience: "all", plan: "pro", group: "team", title: `Add your groomers: ${staffPriceText()}/month each`, text: `Each groomer you add is a seat on your Pro plan, and you're never counted. Working alone? You pay nothing extra. Up to ${TRIAL_STAFF_SEATS} groomers are free during your free start.` },
  { audience: "all", plan: "pro", group: "team", title: "Own hours and calendar for each groomer", text: "Set the days and hours each groomer works and the services they do. Their bookings never clash with each other." },
  { audience: "all", plan: "pro", group: "team", title: "Clients choose a groomer, or anyone available", text: "Clients see your team with photos. \"Anyone available\" shows the most open times and gives the visit to whoever is free (the closest van for mobile visits)." },
  { audience: "all", plan: "pro", group: "team", title: "Day view with a column per groomer", text: "See the whole team's day side by side, filter Upcoming by groomer and move a visit to someone else in one tap." },
  { audience: "all", plan: "pro", group: "team", title: "A private \"My day\" page for each groomer", text: "No logins: each groomer gets their own link with today's and tomorrow's visits, pet details and notes. Client phone numbers only if you allow it." },
  { audience: "all", plan: "pro", group: "team", title: "Morning email for each groomer", text: "Each groomer can get their day by email every morning, with only their own visits." },
  { audience: "all", plan: "pro", group: "team", title: "A route for each van", text: "Mobile teams see each groomer's route on the map and optimize each van's day on its own." },
  { audience: "all", plan: "pro", group: "team", title: "Commissions, tips and payroll export", text: "Set each groomer's commission with a start date (past pay never changes), see their card tips, and download a payroll CSV." },
  { audience: "all", plan: "proplus", group: "team", title: `${STAFF_TEXTS} more texts a month per groomer`, text: `On Pro Plus, every groomer seat adds to your monthly texts, so reminders never run out: ${STAFF_TEXTS} with two-way seats, ${STAFF_FORWARD_TEXTS} with forward-only seats.` },
  { audience: "all", plan: "proplus", group: "team", title: "Clients' replies go to their groomer", text: `Clients text your one business number. When they answer, the reply is forwarded to the groomer they're booked with, on the groomer's own phone. Included in the ${staffPriceText()} seat.` },
  { audience: "all", plan: "proplus", group: "team", title: "Groomers can reply from their own phone", text: `Optional: groomers answer by replying to the forwarded text, and the client gets it from your business number, in the same conversation. ${staffReplyPriceText()}/month per groomer instead of ${staffPriceText()}.` },
];

/*
 * Your data (every plan): privacy, export and deletion (app/lib/dataExport.ts,
 * app/lib/accountDeletion.ts). Landing pages only, English and translated.
 */
export const DATA_FEATURES: PetFeature[] = [
  { audience: "all", plan: "basic", group: "data", title: "Your clients and bookings belong to you", text: "Your clients, their pets and your booking history are yours. We never sell them or use them for advertising." },
  { audience: "all", plan: "basic", group: "data", title: "Private: only you can open your client list", text: "It's protected by your private link and a code sent to your email. Other businesses and the public can't see it." },
  { audience: "all", plan: "basic", group: "data", title: "Take it with you: download everything as CSV", text: "Clients, pets, appointments, invoices and payments in one click, to open in Excel or move to another app, whenever you want." },
  { audience: "all", plan: "basic", group: "data", title: "Delete your account and data anytime", text: "A few clicks. You have 7 days to change your mind, then everything is erased." },
];

export const visibleFeatures = () =>
  [...PET_FEATURES, ...(staffOffered() ? TEAM_FEATURES : []), ...DATA_FEATURES].filter((f) => f.plan !== "proplus" || proPlusOffered());

export const PET_PLANS: Record<PetPlanKey, PetPlan> = {
  basic: {
    key: "basic",
    name: "Basic",
    monthlyPrice: 4.99,
    priceEnv: "STRIPE_PRICE_PET_BASIC",
    tagline: "Everything you need to take bookings online.",
    features: BASIC_FEATURES,
  },
  pro: {
    key: "pro",
    name: "Pro",
    monthlyPrice: 12.99,
    priceEnv: "STRIPE_PRICE_PET_PRO",
    tagline: "For busy and mobile groomers.",
    features: PRO_EXTRA_FEATURES,
  },
  proplus: {
    key: "proplus",
    name: "Pro Plus",
    // Shown price: NEXT_PUBLIC_PRO_PLUS_PRICE (e.g. 19.99), default 15.99.
    // Must match the Stripe price in STRIPE_PRICE_PET_PRO_PLUS.
    monthlyPrice: Number(process.env.NEXT_PUBLIC_PRO_PLUS_PRICE) > 0 ? Number(process.env.NEXT_PUBLIC_PRO_PLUS_PRICE) : 15.99,
    priceEnv: "STRIPE_PRICE_PET_PRO_PLUS",
    tagline: "Pro, plus reminder texts and two-way texting with clients.",
    features: PRO_PLUS_FEATURES,
  },
};

export const isPetPlanKey = (v: unknown): v is PetPlanKey => v === "basic" || v === "pro" || v === "proplus";

export const formatPlanPrice = (plan: PetPlan) => `$${plan.monthlyPrice.toFixed(2)}`;

/* Stripe statuses that keep the plan's features on. past_due: Stripe is retrying the card. */
export const ACTIVE_STATUSES = ["active", "trialing", "past_due"];

export type SubscriptionRow = {
  site_id: string;
  trial_ends_at: string | null;
  plan: string | null;
  status: string | null;
  stripe_customer_id?: string | null;
  stripe_subscription_id?: string | null;
  current_period_end?: string | null;
  cancel_at_period_end?: boolean | null;
  currency?: string | null;
  // Pro Plus given by hand until this time (supabase/proplus_grants.sql), e.g. a 14-day trial.
  proplus_until?: string | null;
  // Extra groomers paid for (Stripe staff line quantity), written by the webhook.
  staff_seats?: number | null;
  // Extra groomers given by hand, no expiry (supabase/staff.sql), e.g. a demo site. Pro only.
  staff_seats_granted?: number | null;
};

export type Entitlements = {
  tier: "pro" | "basic" | "none";
  source: "trial" | "subscription" | "expired" | "not-pet";
  bookingOpen: boolean; // false after the trial without a plan: booking paused
  clients: boolean;
  mobile: boolean;
  route: boolean;
  upcoming: boolean;
  removeBranding: boolean;
  autoTexts: boolean; // Pro Plus: automatic text reminders (app/lib/sms.ts)
  proPlusUntil: string | null; // Pro Plus given by hand (trial), until then
  staffSeats: number; // extra groomers that can be booked (app/lib/staff.ts)
  plan: PetPlanKey | null; // the paid plan, if any
  trialEndsAt: string | null;
  trialDaysLeft: number | null;
  freeBookingsUsed: number | null; // bookings counted toward the free start (null: not counted)
  freeBookingsLeft: number | null; // during the free start only
  trialEndedBy: "bookings" | "time" | null; // why the free start ended (expired only)
  status: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  hasStripeCustomer: boolean;
};

/* Sites that aren't pet grooming keep everything (they're billed differently). */
export const NOT_PET_ENTITLEMENTS: Entitlements = {
  tier: "pro",
  source: "not-pet",
  bookingOpen: true,
  clients: true,
  mobile: true,
  route: true,
  upcoming: true,
  removeBranding: false,
  autoTexts: false,
  proPlusUntil: null,
  staffSeats: 0,
  plan: null,
  trialEndsAt: null,
  trialDaysLeft: null,
  freeBookingsUsed: null,
  freeBookingsLeft: null,
  trialEndedBy: null,
  status: null,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  hasStripeCustomer: false,
};

const DAY = 86_400_000;

/*
 * bookingsUsed: the site's booking count (app/lib/plan.ts counts it while
 * the free start could still be on). Unknown (null) never ends it.
 */
export function computeEntitlements(row: SubscriptionRow | null, now = Date.now(), bookingsUsed: number | null = null): Entitlements {
  const trialEnd = row?.trial_ends_at ? new Date(row.trial_ends_at).getTime() : NaN;
  const subscribed =
    Boolean(row?.status && ACTIVE_STATUSES.includes(row.status)) && isPetPlanKey(row?.plan);
  const inTime = Number.isFinite(trialEnd) && trialEnd > now;
  const bookingsLeft = bookingsUsed === null ? null : Math.max(0, FREE_BOOKINGS - bookingsUsed);
  const inTrial = inTime && bookingsLeft !== 0;

  // Pro Plus is Pro with automatic texts on top.
  const paidPlan = subscribed ? (row!.plan as PetPlanKey) : null;
  const tier: Entitlements["tier"] = paidPlan ? (paidPlan === "basic" ? "basic" : "pro") : inTrial ? "pro" : "none";
  const pro = tier === "pro";
  const grantEnd = row?.proplus_until ? new Date(row.proplus_until).getTime() : NaN;
  const granted = Number.isFinite(grantEnd) && grantEnd > now;

  return {
    tier,
    source: subscribed ? "subscription" : inTrial ? "trial" : "expired",
    bookingOpen: tier !== "none",
    clients: pro,
    mobile: pro,
    route: pro,
    upcoming: pro,
    // The trial includes every Pro feature, branding removal too.
    removeBranding: pro,
    // The trial is Pro (one-tap texts); automatic texts need a paid Pro
    // Plus plan, or Pro Plus given by hand (proplus_until) on a live plan.
    autoTexts: paidPlan === "proplus" || (granted && tier !== "none"),
    proPlusUntil: granted ? row!.proplus_until! : null,
    // Extra groomers: free (up to TRIAL_STAFF_SEATS) during the free start,
    // then the seats a Pro / Pro Plus subscription pays for. Never with Basic.
    // Seats given by hand (staff_seats_granted) count on top whenever the site has Pro.
    staffSeats: pro
      ? Math.max(paidPlan ? Math.floor(Number(row?.staff_seats) || 0) : TRIAL_STAFF_SEATS, Math.floor(Number(row?.staff_seats_granted) || 0))
      : 0,
    plan: paidPlan,
    trialEndsAt: row?.trial_ends_at ?? null,
    trialDaysLeft: inTrial ? Math.max(1, Math.ceil((trialEnd - now) / DAY)) : null,
    freeBookingsUsed: bookingsUsed,
    freeBookingsLeft: inTrial ? bookingsLeft : null,
    trialEndedBy: subscribed || inTrial || !Number.isFinite(trialEnd) ? null : inTime ? "bookings" : "time",
    status: row?.status ?? null,
    currentPeriodEnd: row?.current_period_end ?? null,
    cancelAtPeriodEnd: Boolean(row?.cancel_at_period_end),
    hasStripeCustomer: Boolean(row?.stripe_customer_id),
  };
}

/* What public pages may see (no Stripe details). */
export type PublicEntitlements = Pick<Entitlements, "tier" | "bookingOpen" | "mobile" | "removeBranding"> & {
  autoTexts?: boolean;
  proPlusUntil?: string | null;
  staffSeats?: number;
};

export function toPublicEntitlements(e: Entitlements): PublicEntitlements {
  return { tier: e.tier, bookingOpen: e.bookingOpen, mobile: e.mobile, removeBranding: e.removeBranding, autoTexts: e.autoTexts, proPlusUntil: e.proPlusUntil, staffSeats: e.staffSeats };
}
