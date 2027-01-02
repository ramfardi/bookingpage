// app/lib/customerConfig.ts

import type { PetQuoteConfig, RebookReminderConfig } from "./petGrooming";
import type { PublicEntitlements } from "./petPlans";
import type { StaffConfig } from "./staff";

export type PricingRow = {
  id: string;          // stable key for React & future edits
  name: string;        // service name (e.g. "Haircut")
  price: string;       // string on purpose: "$60", "From $80", etc.
  includes?: string;   // optional description
  durationMinutes?: number; // how long the service takes (default 60)
};

export type PricingItem = {
  label: string;
  description?: string;
  price?: string;
  durationMinutes?: number; // how long the service takes (default 60)
  // Packages: the services bundled in this one (names from the price
  // list). A package has its own price and time (app/lib/serviceCombo.ts).
  includes?: string[];
  // Pro: a small photo shown in the middle of the service's card.
  imageUrl?: string;
  // Pro: a sale, in percent (1-90). The price shows crossed out with the
  // sale price beside it, and bookings use the sale price (servicePrice.ts).
  discountPercent?: number;
  // Teams (pet): only this groomer can be booked for it, e.g. a copy
  // "Full groom with Maxime" at a sale price (app/lib/staff.ts groomerDoes).
  // Hidden from clients when that groomer can't be booked.
  onlyStaffId?: string;
};

export type PricingSection = {
  title: string;               // existing
  subtitle?: string;           // existing

  // ✅ OLD (keep working)
  rows?: PricingRow[];

  // ✅ NEW (editor-based)
  items?: PricingItem[];

  // Arabic sites: the currency picked in the editor ("AED"); prices are
  // rewritten to it (app/lib/servicePrice.ts applySiteCurrency).
  currency?: string;
};

export type ScheduleDay =
  | "Mon"
  | "Tue"
  | "Wed"
  | "Thu"
  | "Fri"
  | "Sat"
  | "Sun";

export type MobileZone = {
  id: string;
  name: string; // "Burnaby"
  days: ScheduleDay[]; // days the groomer works there
  lat?: number; // centre (from "Check" in the editor)
  lon?: number;
  label?: string; // what the centre address matched
  radius?: number; // in the site's unit (km / mi); default 5
};

export type ScheduleConfig = {
  enabled: boolean;
  startHour: string; // "08:00"
  endHour: string;   // "20:00"
  intervalMinutes: number; // 30
  days: Partial<Record<ScheduleDay, string[]>>;
};



export type CustomerConfig = {

  // Set only by SimpleBookMe on /admin/plans: treat as a Canadian business
  // for Pro Plus and texts (app/lib/canada.ts). The editor keeps the stored value.
  canadaOverride?: boolean;
  // Country of the visitor's IP when the site was created (Vercel's
  // x-vercel-ip-country, e.g. "CA"). Set only by /api/create-site; the
  // editor keeps the stored value. Used when no country was typed in.
  signupCountry?: string;
  // Region of the signup IP (x-vercel-ip-country-region, e.g. "QC"). Same rules as signupCountry.
  signupRegion?: string;
  // Earnings settings (editor -> 💰 Earnings, app/lib/revenue.ts). Saved only
  // by /api/site/{id}/revenue; the editor keeps the stored value.
  accounting?: {
    setAsidePercent?: number; // "Set aside for taxes": share of profit, 0 = off
    province?: string; // Canada: sales tax report province (app/lib/canadaTax.ts)
    // Simple sales tax estimate (app/lib/salesTaxSimple.ts)
    taxPlace?: string; // "CA-QC", "GB", "US", "OTHER"...
    taxRates?: { name: string; rate: number; recoverable: boolean }[]; // own rates (unset: the place's)
    pricesIncludeTax?: boolean; // unset: the place's usual way
    taxMode?: "simple" | "invoices"; // Canada: which sales tax report shows
    taxManual?: boolean; // true: taxPlace / taxRates chosen by the groomer; otherwise automatic (Contact info, signup place)
  };

  templateId: "hairsalon" | "cleaning" |"beauty" | "fitness" | "home" |"accounting" | "pet" | "auto" | "photo";

  // Industry landing page the site was created from (/setup?industry=...),
  // e.g. "detailing". Absent for sites created from the generic flow.
  industry?: "detailing" | "pet-grooming" | "photographers";

  businessName: string;
  
  siteId: string;
  subdomain?: string;

	isPaid?: boolean;
	paidAt?: string;

  
    heroImage: string;

  landing: {
    header1: string;
    header2: string;
    subheader1: string;
    subheader2: string;
    // Pet grooming: type the subheader out letter by letter (default off).
    typeSubheader?: boolean;
  };

  services: string[];

	pricing: PricingSection;

  // Appointment deposit via the business's own payment link (app/lib/deposit.ts).
  deposit: {
    enabled: boolean;
    amountLabel?: string; // e.g. "$20 deposit, taken off your groom price"
    stripePaymentLink?: string; // any https payment link (Stripe, Square, PayPal…)
    policy?: string; // e.g. "Non-refundable within 24 hours of the appointment"
  };

	booking: {
	  is_external: boolean;
	  bookingLink?: string;
	  // false: clients can't book online; the owner adds appointments (app/lib/messaging.ts onlineBooking).
	  online?: boolean;
	};

  // Service name -> minutes. Used to block booked time (app/lib/bookingSlots.ts).
  serviceDurations?: Record<string, number>;

  // Mobile services: travel fee, drive-time buffer, time-to-leave email
  // (app/lib/mobileService.ts). base* fields are private (toPublicConfig).
  mobile?: {
    enabled: boolean;
    services: string[]; // older per-service list, no longer used (see serviceModes)
    // Where each service is done (by name): "salon" (no location asked, the
    // client gets the salon address) or "both" (the client chooses). Missing =
    // at the client's place (app/lib/mobileService.ts serviceMode).
    serviceModes?: Record<string, "mobile" | "salon" | "both">;
    baseAddress?: string; // where the owner drives from
    baseLat?: number;
    baseLon?: number;
    baseLabel?: string; // what the address was matched to
    unit?: "km" | "mi";
    freeDistance?: number; // no fee up to this distance
    feePerUnit?: number; // then this much per km/mi
    maxDistance?: number; // 0 / empty = no limit
    currency?: string; // "$"
    leaveNoticeMinutes?: number; // "time to leave" email this long before leaving

    // Zone days: "Burnaby on Tue & Thu". Clients in a zone can only book
    // on its days, so the groomer's day stays in one area.
    zones?: MobileZone[];

    // Show the groomer's approximate area (and zones) on the booking page.
    showArea?: boolean;
    // Pet grooming homepage: "Where we groom" section with the travel
    // fee check (components/pet/ServiceAreaSection.tsx). Default on.
    showOnHomepage?: boolean;
    areaLabel?: string; // e.g. "Based in Burnaby, serving Metro Vancouver"
    // Public, approximate (about 1 km) centre of the area; derived from the
    // private base when showArea is on (app/lib/mobileService.ts publicMobile).
    areaLat?: number;
    areaLon?: number;
    // Public, rough (about 10 km) centre where the booking form's map
    // picker opens. Always derived from the base (publicMobile).
    mapLat?: number;
    mapLon?: number;
  };

instantQuote?: {
  enabled: boolean;
};

  // Card payments through the owner's own Stripe (app/lib/payments.ts).
  payments?: {
    cardOnFile?: boolean;
    noShowFee?: number;
    // Invoices (app/lib/invoices.ts): "review the invoice" email after each
    // visit (default on), the owner's own payment link when Stripe isn't
    // connected (defaults to the deposit link), and how else to pay.
    invoiceEmail?: boolean;
    invoiceLink?: string;
    payInstructions?: string; // e.g. "Interac e-Transfer to pay@happypaws.ca"
    // How the groomer gets paid (app/lib/payMethods.ts). Unset: old sites, everything as before.
    methods?: import("./payMethods").PayMethod[];
    etransferTo?: string; // e-Transfer email or phone
    // Sales taxes added to invoices, e.g. [{ name: "GST", rate: 5 }] (app/lib/taxes.ts).
    taxes?: { name: string; rate: number }[];
  };

  // Digital agreement (grooming policy) clients accept when booking (app/lib/agreement.ts).
  agreement?: { enabled: boolean; title?: string; text: string };

  // Pet grooming (templateId "pet"), see app/lib/petGrooming.ts.
  rebookReminder?: RebookReminderConfig;
  petQuote?: PetQuoteConfig;
  // Pet grooming (Pro): "My day" morning email + offline Today screen (app/lib/dayPlan.ts).
  dayPlan?: {
    morningEmail?: boolean; // email the day's visits every morning (default off)
    emailHour?: number; // local hour to send it, 5–9 (default 6)
    emailPrivateNotes?: boolean; // include difficulty / health / private notes (default on)
    offline?: boolean; // allow saving the day on the groomer's phones (default off)
  };
  // Pet grooming: questions for new pets + which services they may book online (app/lib/serviceRules.ts).
  serviceRules?: import("./serviceRules").ServiceRulesConfig;
  // Pet grooming (Pro, optional): products clients can add to a visit (app/lib/shop.ts).
  shop?: import("./shop").ShopConfig;

  email?: {
    bookingNotifications?: string;
    replyTo?: string;
    // Optional second address: also gets the website links (welcome email, edit link).
    onboardingCc?: string;
  };
  
  schedule?: ScheduleConfig;

  // Pet grooming: groomers working with the owner (app/lib/staff.ts).
  staff?: StaffConfig;
  
  testimonials?: {
  enabled: boolean;
  googleReviewLink?: string;
  reviews: {
    name: string;
    text: string;
  }[];
};

contact?: {
  address?: string;
  city?: string;
  province?: string;
  country?: string;

  email?: string;
  phone?: string;

  // Keep the street address private: no map, no address on the site,
  // and it's left out of the public config (app/lib/siteAccess.ts).
  hideAddress?: boolean;

  // Pet grooming: messages go through WhatsApp instead of SMS: the site's
  // "Message" button opens a WhatsApp chat with this phone number, and the
  // groomer's one-tap texts open WhatsApp (app/lib/phone.ts whatsappLink).
  whatsapp?: boolean;
};

// Pet grooming: the language the site's CLIENTS see (website, booking
// page, client emails). Unset = English. The editor stays in English.
// app/lib/i18n/languages.ts.
clientLanguage?: string;

// Pet grooming: the language the GROOMER reads ("fr" | "es"; unset = English):
// setup and the welcome email, later the editor. app/lib/i18n/owner.ts.
ownerLanguage?: string;

// Text reminders (app/lib/sms.ts). Off: one-tap texts from the groomer's
// own phone. On (Pro): automatic reminder text the day before.
sms?: {
  autoReminders?: boolean;
};

// Pet grooming: dogs only, cats only or both (app/lib/petKinds.ts). Missing = both.
petsGroomed?: "dogs" | "cats" | "both";

// Email / text for clients and the owner (app/lib/messaging.ts).
messaging?: import("./messaging").MessagingConfig;

// Homepage sections the owner can switch off.
homepage?: {
  showPriceList?: boolean; // pet grooming price list (default on)
  showAbout?: boolean; // pet grooming: About row under the hero (default on)
  amenities?: string[]; // pet grooming: ticked amenity ids; unset = DEFAULT_AMENITIES (app/lib/petAmenities.ts)
  faq?: { q: string; a: string }[]; // pet grooming: up to 5 questions at the end of the homepage (components/pet/FaqSection.tsx)
};

socialLinks?: {
  instagram?: string;
  tiktok?: string;
  x?: string;
  linkedin?: string;
};

beforeAfter?: {
  id: string;
  type: "slider";
  beforeImage: string;
  afterImage: string;
}[];

	about: {
	  title: string;
	  description: string;
	  highlights: string[];
	  gallery?: string[];
	  // Pro: a description under each gallery photo, by photo URL.
	  galleryCaptions?: Record<string, string>;
	  // Optional photo of the owner, top left of the About page
	  // (components/OwnerPhotoUpload.tsx), and its caption.
	  ownerPhoto?: string;
	  ownerName?: string;
	};
	
	branding?: {
  logoUrl?: string;
  servingCity?: string;
  showLogoInHero?: boolean;
};

	seo?: {
  title?: string;
  description?: string;
  keywords?: string[];
};

timeZone?: string;

  // Computed per request from the site's plan (app/lib/plan.ts). Never
  // saved: the site API drops it before writing.
  entitlements?: PublicEntitlements;
	

};
