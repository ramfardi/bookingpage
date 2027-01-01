"use client";

import PayMethodsPicker from "@/components/pet/PayMethodsPicker";
import { cleanMethods } from "@/app/lib/payMethods";
import { useEffect, useRef, useState } from "react";
import { templates } from "@/app/templates";
import { petGrooming, type TemplateService } from "@/app/templates/pet/grooming";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import imageCompression from "browser-image-compression";
import { supabaseBrowser } from "@/app/lib/supabase-browser";
import { generateSeo } from "@/app/lib/generateSeo";
import GalleryUploader from "@/components/GalleryUploader";
import { MAX_GALLERY_FILES } from "@/app/lib/galleryLimits";
import {
  getIndustry,
  type IndustrySlug,
  type TemplateId,
} from "@/app/lib/industries";
import PetGroomingSettings from "@/components/pet/PetGroomingSettings";
import DepositSettings from "@/components/pet/DepositSettings";
import MobileSettings, { type Where as MobileWhere } from "@/components/pet/MobileSettings";
import SmileMeter from "@/components/pet/SmileMeter";

/* Which starter homepage/About texts a new pet site gets (app/lib/i18n/text/salonStarter.ts). */
type StarterKind = "salon" | "mobile";
import MessagingSettings from "@/components/pet/MessagingSettings";
import PetsGroomedSetting from "@/components/pet/PetsGroomedSetting";
import { isCatService, isDogService, type PetsGroomed } from "@/app/lib/petKinds";
import OwnerPhotoUpload from "@/components/OwnerPhotoUpload";
import SiteReady from "@/components/setup/SiteReady";
import { trackSignupConversion } from "@/components/GoogleAdsTag";
import AgreementSettings from "@/components/pet/AgreementSettings";
import { DEFAULT_AGREEMENT_TEXT, DEFAULT_AGREEMENT_TITLE } from "@/app/lib/agreement";
import { capitalizeWords } from "@/app/lib/textFormat";
import { CLIENT_LANGUAGES, LANGUAGE_INFO, isClientLanguage, type ClientLanguage } from "@/app/lib/i18n";
import { setupDefaults, type StarterTexts } from "@/app/lib/i18n/text/setupDefaults";
import { salonStarter } from "@/app/lib/i18n/text/salonStarter";
import { OWNER_LANGUAGE_NAMES, isOwnerLanguage, ownerT, type OwnerLanguage } from "@/app/lib/i18n/owner";
import { OwnerLanguageProvider, rich } from "@/components/OwnerLanguage";
import { SETUP_LANG_EVENT } from "@/components/navbar/SalesNavbar";
import { parsePrice, salePriceText, SALE_OPTIONS, withCurrency } from "@/app/lib/servicePrice";
import {
  DEFAULT_DURATION_MINUTES,
  DURATION_OPTIONS,
  buildServiceDurations,
  formatDuration,
} from "@/app/lib/bookingSlots";
import {
  DEFAULT_PET_QUOTE,
  currencyForTimeZone,
  DEFAULT_REBOOK_REMINDER,
  type PetQuoteConfig,
  type RebookReminderConfig,
} from "@/app/lib/petGrooming";
import { STAFF_COLORS, TRIAL_STAFF_SEATS, newStaffId, staffOffered } from "@/app/lib/staff";

const scheduleDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function sanitizeSubdomain(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")      // spaces -> hyphen
    .replace(/\./g, "")        // remove dots
    .replace(/[^a-z0-9-]/g, "") // remove invalid chars
    .replace(/--+/g, "-")      // no double hyphens
    .replace(/^-+/, "")        // remove starting hyphen
    .replace(/-+$/, "")        // remove ending hyphen
    .slice(0, 25);             // max length
}

function buildTimeSlots(startHour: string, endHour: string) {
  const [startH, startM] = startHour.split(":").map(Number);
  const [endH, endM] = endHour.split(":").map(Number);

  const start = startH * 60 + startM;
  const end = endH * 60 + endM;

  const slots: string[] = [];

  for (let t = start; t < end; t += 30) {
    const h = Math.floor(t / 60);
    const m = t % 60;

    slots.push(
      `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`
    );
  }

  return slots;
}

const emptyWeek = (): Record<string, string[]> => ({ Mon: [], Tue: [], Wed: [], Thu: [], Fri: [], Sat: [], Sun: [] });
/* Pet grooming's starting schedule: Monday to Friday, 9:00 to 17:00. */
function petDefaultWeek(): Record<string, string[]> {
  const day = buildTimeSlots("09:00", "17:00");
  return { ...emptyWeek(), Mon: [...day], Tue: [...day], Wed: [...day], Thu: [...day], Fri: [...day] };
}



/* ---------------- TYPES ---------------- */

type ServiceItem = {
  id: string;
  name: string;
  enabled: boolean;
  price?: string;
  durationMinutes?: number; // default 60
  description?: string; // shown on the service's card
  imageUrl?: string; // pet (Pro): small photo on the card
  includes?: string[]; // pet: a package of these services
  discountPercent?: number; // pet (Pro): a sale, old price crossed out
};

/* First number in a free-text price ("From $85" -> 85). */
function priceNumber(price?: string) {
  const match = String(price ?? "").replace(/,/g, "").match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

type Step = "basic" | "content" | "services" | "booking" | "schedule" | "review";
const STEPS: Step[] = ["basic", "content", "services", "booking", "schedule", "review"];

/* Everything typed in setup, for "Save and finish later" and this
 * device's autosave. Loose on purpose: old saves may miss newer fields. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SetupDraftData = { v: 1; templateId?: TemplateId; step?: Step; [key: string]: any };
const AUTOSAVE_KEY = "sbm_setup_autosave";

type WebsiteHealthItem = {
  id: string;
  label: string;
  points: number;
  max: number;
  step: Step;
  tip: string;
};

/* ---------------- ACCENT CLASSES (SAFE FOR TAILWIND) ---------------- */

const accentClass = {
  hairsalon: {
    text: "text-indigo-600",
    bg: "bg-indigo-600",
  },
  cleaning: {
    text: "text-emerald-600",
    bg: "bg-emerald-600",
  },
  beauty: {
    text: "text-emerald-600",
    bg: "bg-emerald-600",
  },
  
    fitness: {
    text: "text-emerald-600",
    bg: "bg-emerald-600",
  },
  
      home: {
    text: "text-emerald-600",
    bg: "bg-emerald-600",
  },
  
        auto: {
    text: "text-emerald-600",
    bg: "bg-emerald-600",
  },
  
          accounting: {
    text: "text-emerald-600",
    bg: "bg-emerald-600",
  },
  
            pet: {
    text: "text-emerald-600",
    bg: "bg-emerald-600",
  },
  
              photo: {
    text: "text-emerald-600",
    bg: "bg-emerald-600",
  },
};

/* ---------------- COMPONENT ---------------- */

function hasText(value?: string | null) {
  return Boolean(value && value.trim().length > 0);
}

function looksLikeUrl(value?: string | null) {
  if (!value || !value.trim()) return false;

  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function clampScore(value: number, max: number) {
  return Math.max(0, Math.min(value, max));
}

/* Every business type. Arriving from an industry landing page
 * (/setup?industry=...) narrows this to that industry's templates. */
const ALL_TEMPLATE_OPTIONS: { id: TemplateId; label: string }[] = [
  { id: "hairsalon", label: "Hair Salon" },
  { id: "cleaning", label: "Cleaning" },
  { id: "beauty", label: "Beauty" },
  { id: "fitness", label: "Fitness" },
  { id: "home", label: "Home Services" },
  { id: "auto", label: "Automotive Services" },
  { id: "accounting", label: "Accounting Services" },
  { id: "pet", label: "Pet Services" },
  { id: "photo", label: "Photography Services" },
];

export default function SetupPage({
  industry: industrySlug = null,
}: {
  industry?: IndustrySlug | null;
}) {
  const industry = getIndustry(industrySlug);
  const templateOptions = industry?.templates ?? ALL_TEMPLATE_OPTIONS;

  const [templateId, setTemplateId] = useState<TemplateId>(
    templateOptions[0].id
  );

  // Signed up from /pet-grooming: grooming services and wording
  // instead of general pet care (still templateId "pet").
  const template =
    templateId === "pet" && industry?.slug === "pet-grooming"
      ? petGrooming
      : templates[templateId];

  // Starting length of each template service (grooming has its own).
  const templateDurations: Record<string, number> =
    (template.defaultData as { serviceDurations?: Record<string, number> })
      .serviceDurations ?? {};
  const accent = accentClass[templateId];

  const [step, setStep] = useState<Step>("basic");

  /* ---------------- BASIC ---------------- */
  
  const [form, setForm] = useState({
    businessName: "",
    email: "",
    ccEmail: "", // optional: also gets the website links
    subdomain: "",
  });
  
  const [timeZone, setTimeZone] = useState("");
const [timeZoneOptions, setTimeZoneOptions] = useState<string[]>([]);

useEffect(() => {
  let detected = "";

  try {
    detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    // Leave empty so the owner can enter their timezone.
  }

  // This typing also works with older TypeScript Intl definitions.
  const intl = Intl as typeof Intl & {
    supportedValuesOf?: (key: "timeZone") => string[];
  };

  let available: string[] = [];

  try {
    available = intl.supportedValuesOf?.("timeZone") ?? [];
  } catch {
    // Manual entry remains available.
  }

  setTimeZoneOptions(
    Array.from(new Set([...available, detected, "UTC"].filter(Boolean))).sort()
  );

  setTimeZone((current) => current || detected);
}, []);
  
  const [schedule, setSchedule] = useState({
  enabled: true,
  startHour: "08:00",
  endHour: "20:00",
  intervalMinutes: 30,
  days: {
    Mon: [],
    Tue: [],
    Wed: [],
    Thu: [],
    Fri: [],
    Sat: [],
    Sun: [],
  } as Record<string, string[]>,
});

function toggleTime(day: string, time: string) {
  const current = schedule.days[day] || [];
  const exists = current.includes(time);

  setSchedule({
    ...schedule,
    days: {
      ...schedule.days,
      [day]: exists
        ? current.filter((t) => t !== time)
        : [...current, time].sort(),
    },
  });
};

const [testimonials, setTestimonials] = useState({
  enabled: false,
  googleReviewLink: "",
  reviews: [
    { name: "", text: "" },
    { name: "", text: "" },
    { name: "", text: "" },
  ],
});

const [contact, setContact] = useState({
  address: "",
  hideAddress: false,

  city: "",
  province: "",
  country: "",

  email: "",
  phone: "",
});

const [socialLinks, setSocialLinks] = useState({
  instagram: "",
  tiktok: "",
  x: "",
  linkedin: "",
});

const [uploading, setUploading] = useState(false);

const [branding, setBranding] = useState({
  logoUrl: "",
  servingCity: "",
  showLogoInHero: true,
});

/* ---------------- CONTENT ---------------- */

	const [useDefaultHero, setUseDefaultHero] = useState(true);
	const [useDefaultAbout, setUseDefaultAbout] = useState(true);
	
	const [heroImage, setHeroImage] = useState(
  template.defaultData.heroImage);

	const [heroImageWarning, setHeroImageWarning] = useState("");
	
	const [createdSiteId, setCreatedSiteId] = useState<string | null>(null);
	const [createdSubdomain, setCreatedSubdomain] = useState<string | null>(null);
	// Secret part of the owner's edit link (the site ID alone is public).
	const [createdEditToken, setCreatedEditToken] = useState<string | null>(null);
	const [activating, setActivating] = useState(false);

	const [landing, setLanding] = useState(template.defaultData.landing);

	const [about, setAbout] = useState<{
	  title: string;
	  description: string;
	  highlights: string[];
	  gallery: string[];
	  ownerPhoto?: string;
	  ownerName?: string;
	}>({
	  ...template.defaultData.about,
	  gallery: [],
	});


  /* ---------------- SERVICES ---------------- */

  const [services, setServices] = useState<ServiceItem[]>([]);

  // Pet homepage options (same as the editor).
  const [typeSubheader, setTypeSubheader] = useState(false);
  const [showPriceList, setShowPriceList] = useState(true);
  const [galleryCaptions, setGalleryCaptions] = useState<Record<string, string>>({});

  // Change one service by id.
  const updateService = (id: string, patch: Partial<ServiceItem>) =>
    setServices((prev) => prev.map((x) => (x.id === id ? { ...x, ...patch } : x)));

  /* ---------------- BOOKING ---------------- */

const [booking, setBooking] = useState<{
  is_external: boolean;
  bookingLink: string;
  online?: boolean; // false: only the owner books (app/lib/messaging.ts)
}>({
  is_external: template.defaultData.booking.is_external,
  bookingLink: template.defaultData.booking.bookingLink ?? "",
});

const [instantQuote, setInstantQuote] = useState({
  enabled: false,
});

// Pet grooming tools (only saved for the "pet" template). Off by default: the groomer ticks what they want.
const [rebookReminder, setRebookReminder] =
  useState<RebookReminderConfig>({ ...DEFAULT_REBOOK_REMINDER, enabled: false });
const [petQuote, setPetQuote] =
  useState<PetQuoteConfig>({ ...DEFAULT_PET_QUOTE, enabled: false });


  const [deposit, setDeposit] = useState(template.defaultData.deposit);
  // Pet grooming: how the groomer gets paid (app/lib/payMethods.ts).
  const [payments, setPayments] = useState<NonNullable<CustomerConfig["payments"]>>({ methods: ["cash", "card_reader"] });
  // Pet grooming: the language the site's clients see (English by default).
  const [clientLang, setClientLang] = useState<ClientLanguage>("en");
  // Pet grooming: the language the GROOMER reads (setup, welcome email), from
  // the French / Spanish marketing site (?lang=fr|es). offerLang: the one the
  // switch offers next to English (none: no switch, all English).
  const [ownerLang, setOwnerLang] = useState<OwnerLanguage>("en");
  const [offerLang, setOfferLang] = useState<OwnerLanguage | null>(null);
  const t = ownerT(templateId === "pet" ? ownerLang : "en");
  // The top menu follows the switch (components/navbar/SalesNavbar.tsx): French / Spanish site menu, or English.
  useEffect(() => {
    if (!offerLang) return;
    window.dispatchEvent(new CustomEvent(SETUP_LANG_EVENT, { detail: templateId === "pet" ? ownerLang : "en" }));
  }, [ownerLang, offerLang, templateId]);
  // Arabic site in the Gulf / Arab world: price estimates in the local
  // currency (Asia/Dubai -> AED) instead of the US-dollar default.
  useEffect(() => {
    const local = clientLang === "ar" ? currencyForTimeZone(timeZone) : undefined;
    if (!local) return;
    setPetQuote((q) => (q.currency === "USD" ? { ...q, currency: local } : q));
    // Starter prices ("ابتداءً من $115") and the travel fee in the same currency.
    setServices((list) => list.map((s) => (s.price && /\$/.test(s.price) ? { ...s, price: withCurrency(s.price, local) } : s)));
    setMobile((m) => (!m.currency || m.currency === "$" ? { ...m, currency: local } : m));
  }, [clientLang, timeZone]);
  const [payError, setPayError] = useState("");
  // Came from the Pro Plus card (?plan=proplus): offer "Activate Pro Plus" at the end.
  const [wantsProPlus, setWantsProPlus] = useState(false);
  useEffect(() => {
    setWantsProPlus(new URLSearchParams(window.location.search).get("plan") === "proplus");
  }, []);

  // Grooming policy (pet grooming): on by default with our template.
  const [agreement, setAgreement] = useState<NonNullable<CustomerConfig["agreement"]>>({
    enabled: true,
    title: DEFAULT_AGREEMENT_TITLE,
    text: DEFAULT_AGREEMENT_TEXT,
  });

  // Mobile grooming (pet grooming): the groomer answers "Do you ever groom at
  // clients' homes?" (MobileSettings). Off until they say yes.
  const [mobile, setMobile] = useState<NonNullable<CustomerConfig["mobile"]>>({
    enabled: false,
    services: [],
    showArea: true,
  });
  // The answer to "Do you ever groom at clients' homes?" (null: not answered yet = salon texts).
  const [mobileWhere, setMobileWhere] = useState<MobileWhere | null>(null);

  // Email / text for clients and the owner (pet grooming, app/lib/messaging.ts).
  const [messaging, setMessaging] = useState<NonNullable<CustomerConfig["messaging"]>>({});
  // Dogs only / cats only / both (app/lib/petKinds.ts).
  const [petsGroomed, setPetsGroomed] = useState<PetsGroomed>("both");
  const [sms, setSms] = useState<CustomerConfig["sms"]>(undefined);

  // Team (pet grooming, app/lib/staff.ts): names of the groomers who work
  // with the owner. Solo (none) by default; up to TRIAL_STAFF_SEATS here.
  const [teamNames, setTeamNames] = useState<string[]>([]);
  const askTeam = templateId === "pet" && staffOffered();

  /* ---------------- SAVE AND FINISH LATER ---------------- */
  // Everything typed so far: kept on this device as they go, and saved
  // on our server (with an emailed link) by "Save and finish later".

  const [draftToken, setDraftToken] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState<{ tone: "ok" | "error"; text: string; atButton?: boolean } | null>(null);
  const [savingDraft, setSavingDraft] = useState(false);
  // Unfinished setup found on this device: offer to continue it.
  const [localOffer, setLocalOffer] = useState<{ savedAt: number; data: SetupDraftData; token: string | null } | null>(null);
  // Autosave starts once we know whether there's something to bring back.
  const [draftChecked, setDraftChecked] = useState(false);
  // Restoring a different business type: don't refill its default services.
  const skipTemplateReset = useRef<TemplateId | null>(null);

  const draftData: SetupDraftData = {
    v: 1, templateId, step, form, timeZone, schedule, testimonials, contact, socialLinks,
    branding, useDefaultHero, useDefaultAbout, heroImage, landing, about, services,
    typeSubheader, showPriceList, galleryCaptions, booking, instantQuote, rebookReminder,
    petQuote, deposit, agreement, mobile, payments, clientLanguage: clientLang, ownerLanguage: ownerLang, teamNames, messaging, sms, petsGroomed,
  };

  function applyDraft(d: SetupDraftData) {
    if (!d || typeof d !== "object") return;
    if (d.templateId && templateOptions.some((o) => o.id === d.templateId)) {
      if (d.templateId !== templateId) skipTemplateReset.current = d.templateId;
      setTemplateId(d.templateId);
    }
    if (d.form) setForm({ ...form, ...d.form });
    if (d.timeZone) setTimeZone(d.timeZone);
    if (d.schedule) setSchedule(d.schedule);
    if (d.testimonials) setTestimonials(d.testimonials);
    if (d.contact) setContact({ ...contact, ...d.contact });
    if (d.socialLinks) setSocialLinks(d.socialLinks);
    if (d.branding) setBranding(d.branding);
    if (typeof d.useDefaultHero === "boolean") setUseDefaultHero(d.useDefaultHero);
    if (typeof d.useDefaultAbout === "boolean") setUseDefaultAbout(d.useDefaultAbout);
    if (d.heroImage) setHeroImage(d.heroImage);
    if (d.landing) setLanding(d.landing);
    if (d.about) setAbout({ ...d.about, gallery: d.about.gallery ?? [] });
    if (Array.isArray(d.services)) setServices(d.services);
    if (typeof d.typeSubheader === "boolean") setTypeSubheader(d.typeSubheader);
    if (typeof d.showPriceList === "boolean") setShowPriceList(d.showPriceList);
    if (d.galleryCaptions) setGalleryCaptions(d.galleryCaptions);
    if (d.booking) setBooking(d.booking);
    if (d.instantQuote) setInstantQuote(d.instantQuote);
    if (d.rebookReminder) setRebookReminder(d.rebookReminder);
    if (d.petQuote) setPetQuote(d.petQuote);
    if (d.deposit) setDeposit(d.deposit);
    if (d.payments && typeof d.payments === "object") setPayments(d.payments);
    if (d.agreement) setAgreement(d.agreement);
    if (d.mobile) setMobile(d.mobile);
    if (d.messaging && typeof d.messaging === "object") setMessaging(d.messaging);
    if (d.petsGroomed === "dogs" || d.petsGroomed === "cats" || d.petsGroomed === "both") setPetsGroomed(d.petsGroomed);
    if (d.sms && typeof d.sms === "object") setSms(d.sms);
    if (Array.isArray(d.teamNames)) setTeamNames(d.teamNames.filter((n: unknown) => typeof n === "string").slice(0, TRIAL_STAFF_SEATS));
    // Restored texts are already in this language: no swap.
    if (isClientLanguage(d.clientLanguage)) setClientLang(d.clientLanguage);
    if (isOwnerLanguage(d.ownerLanguage) && d.ownerLanguage !== "en") {
      setOwnerLang(d.ownerLanguage);
      setOfferLang(d.ownerLanguage);
    }
    if (d.step && STEPS.includes(d.step)) setStep(d.step);
  }

  // Opened from the emailed link (?draft=...), or unfinished on this device.
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("draft");
    if (token) {
      fetch(`/api/setup-draft?token=${encodeURIComponent(token)}`)
        .then(async (res) => {
          const json = await res.json().catch(() => null);
          if (res.ok && json?.done) {
            setDraftMessage({ tone: "ok", text: "This website was already created. Check your email for its links, or start a new one below." });
          } else if (res.ok && json?.data) {
            applyDraft(json.data);
            setDraftToken(token);
            setDraftMessage({ tone: "ok", text: "Welcome back! Everything you entered is here. Carry on where you left off." });
          } else {
            setDraftMessage({ tone: "error", text: json?.error || "This link has expired. Please start again." });
          }
        })
        .catch(() => setDraftMessage({ tone: "error", text: "Couldn't load your saved setup. Please try the link again." }))
        .finally(() => setDraftChecked(true));
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem(AUTOSAVE_KEY) || "null");
      if (
        saved?.data &&
        (saved.industry ?? null) === industrySlug &&
        Date.now() - Number(saved.savedAt) < 30 * 86_400_000 &&
        (saved.data.form?.businessName || saved.data.form?.email)
      ) {
        setLocalOffer({ savedAt: Number(saved.savedAt), data: saved.data, token: saved.token ?? null });
        return; // autosave waits for their answer
      }
    } catch {
      // storage blocked
    }
    setDraftChecked(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep this device's copy up to date (after they've typed something).
  const draftJson = JSON.stringify(draftData);
  useEffect(() => {
    if (!draftChecked || createdSiteId) return;
    if (!form.businessName.trim() && !form.email.trim()) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          AUTOSAVE_KEY,
          JSON.stringify({ savedAt: Date.now(), industry: industrySlug, token: draftToken, data: JSON.parse(draftJson) })
        );
      } catch {
        // storage full or blocked
      }
    }, 600);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftJson, draftChecked, draftToken, createdSiteId]);

  async function saveForLater() {
    setSavingDraft(true);
    setDraftMessage(null);
    try {
      const res = await fetch("/api/setup-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: draftToken, email: form.email.trim(), step, industry: industrySlug, data: draftData }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.token) {
        setDraftMessage({ tone: "error", text: json?.error || "Couldn't save. Please try again.", atButton: true });
        return;
      }
      setDraftToken(json.token);
      setDraftMessage({
        tone: "ok",
        text: json.emailed
          ? t("Saved! We emailed a link to {email}. Open it any time to finish where you left off. You can close this page.", { email: form.email.trim() })
          : "Saved! Use the link we already emailed you to come back.",
        atButton: true,
      });
    } catch {
      setDraftMessage({ tone: "error", text: "Couldn't save. Please check your connection and try again.", atButton: true });
    } finally {
      setSavingDraft(false);
    }
  }

  /* ---------------- CLIENT LANGUAGE (pet grooming) ---------------- */

  // The starter texts in a language: English is the template itself.
  const englishStarter: StarterTexts = {
    landing: template.defaultData.landing,
    about: {
      title: template.defaultData.about.title,
      description: template.defaultData.about.description,
      highlights: template.defaultData.about.highlights ?? [],
    },
    from: "From",
    services: Object.fromEntries(
      ((template.defaultData as { serviceDetails?: TemplateService[] }).serviceDetails ?? []).map((s) => [
        s.name,
        { name: s.name, description: s.description ?? "" },
      ])
    ),
  };
  /* Starter homepage + About texts: the van ones only for mobile-only groomers
     (MobileSettings answer), salon ones otherwise (also "Both"). */
  const starterKind: StarterKind = templateId === "pet" && mobileWhere === "mobile" ? "mobile" : "salon";
  const starterTexts = (lang: ClientLanguage, kind: StarterKind = starterKind): StarterTexts => {
    const base = lang === "en" ? englishStarter : setupDefaults[lang];
    return templateId === "pet" && kind === "salon" ? { ...base, ...salonStarter[lang] } : base;
  };

  /* Salon <-> mobile answer changed: starter texts still as we wrote them follow it. */
  const shownKind = useRef<StarterKind>("salon");
  useEffect(() => {
    const prev = shownKind.current;
    shownKind.current = starterKind;
    if (templateId !== "pet" || prev === starterKind) return;
    const a = starterTexts(clientLang, prev);
    const b = starterTexts(clientLang, starterKind);
    setLanding((cur) => {
      const out = { ...cur };
      for (const k of ["header1", "header2", "subheader1", "subheader2"] as const) {
        if (cur[k] === a.landing[k]) out[k] = b.landing[k];
      }
      return out;
    });
    setAbout((cur) => ({
      ...cur,
      ...(cur.title === a.about.title ? { title: b.about.title } : {}),
      ...(cur.description === a.about.description ? { description: b.about.description } : {}),
      ...(JSON.stringify(cur.highlights ?? []) === JSON.stringify(a.about.highlights) ? { highlights: [...b.about.highlights] } : {}),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [starterKind]);

  /* A starter service in another language. Only text still as we wrote it changes; the groomer's own edits stay. */
  function localizeService<T extends { name: string; description?: string; price?: string; includes?: string[] }>(
    s: T,
    from: ClientLanguage,
    to: ClientLanguage
  ): T {
    if (from === to) return s;
    const a = starterTexts(from).services;
    const b = starterTexts(to).services;
    const key = (name: string) => Object.keys(englishStarter.services).find((k) => a[k]?.name === name);
    const k = key(s.name);
    if (!k || !b[k]) return s;
    const fromWord = starterTexts(from).from;
    return {
      ...s,
      name: b[k].name,
      ...(s.description !== undefined && s.description === a[k].description ? { description: b[k].description } : {}),
      ...(s.price?.startsWith(`${fromWord} `) ? { price: `${starterTexts(to).from} ${s.price.slice(fromWord.length + 1)}` } : {}),
      ...(s.includes ? { includes: s.includes.map((n) => { const ik = key(n); return ik && b[ik] ? b[ik].name : n; }) } : {}),
    };
  }

  /* Switch the client language: starter texts still as we wrote them follow it. */
  function changeClientLanguage(next: ClientLanguage) {
    const prev = clientLang;
    setClientLang(next);
    if (templateId !== "pet" || prev === next) return;
    const a = starterTexts(prev);
    const b = starterTexts(next);
    setLanding((cur) => {
      const out = { ...cur };
      for (const k of ["header1", "header2", "subheader1", "subheader2"] as const) {
        if (cur[k] === a.landing[k]) out[k] = b.landing[k];
      }
      return out;
    });
    setAbout((cur) => ({
      ...cur,
      ...(cur.title === a.about.title ? { title: b.about.title } : {}),
      ...(cur.description === a.about.description ? { description: b.about.description } : {}),
      ...(JSON.stringify(cur.highlights ?? []) === JSON.stringify(a.about.highlights) ? { highlights: [...b.about.highlights] } : {}),
    }));
    setServices((cur) => cur.map((sv) => localizeService(sv, prev, next)));
  }

  /* ---------------- RESET ON TEMPLATE CHANGE ---------------- */

useEffect(() => {
  // Restored from a saved setup: keep its services and texts.
  if (skipTemplateReset.current === templateId) {
    skipTemplateReset.current = null;
    return;
  }
  const local = templateId === "pet" ? starterTexts(clientLang) : null;
  setLanding(local ? { ...template.defaultData.landing, ...local.landing } : template.defaultData.landing);

  setHeroImage(template.defaultData.heroImage);
  setHeroImageWarning("");

  setAbout((prev) => ({
    title: local ? local.about.title : template.defaultData.about.title,
    description: local ? local.about.description : template.defaultData.about.description,
    highlights: local ? [...local.about.highlights] : template.defaultData.about.highlights ?? [],
    gallery: [],
    ownerPhoto: prev.ownerPhoto,
    ownerName: prev.ownerName,
  }));


    // Pet grooming: Monday to Friday, 9 to 5 available to start with (the
    // groomer changes it on the Schedule step). Other templates start empty.
    setSchedule((cur) => {
      const petWeek = petDefaultWeek();
      if (templateId === "pet") return { ...cur, days: petWeek };
      return JSON.stringify(cur.days) === JSON.stringify(petWeek) ? { ...cur, days: emptyWeek() } : cur;
    });

    // Pet grooming starts with a complete, priced menu (and icons);
    // other templates with a plain unticked list.
    const details =(template.defaultData as { serviceDetails?: TemplateService[] }).serviceDetails;
    setServices(
      details
        ? details.map((s) => localizeService({
            id: crypto.randomUUID(),
            name: s.name,
            enabled: Boolean(s.enabled),
            durationMinutes: s.minutes,
            ...(s.price ? { price: s.price } : {}),
            ...(s.description ? { description: s.description } : {}),
            ...(s.imageUrl ? { imageUrl: s.imageUrl } : {}),
            ...(s.includes ? { includes: [...s.includes] } : {}),
          }, "en", templateId === "pet" ? clientLang : "en"))
        : template.defaultData.services.map((s: string) => ({
            id: crypto.randomUUID(),
            name: s,
            enabled: false,
            durationMinutes: templateDurations[s],
          }))
    );

    setBooking(template.defaultData.booking);
    setDeposit(template.defaultData.deposit);
  }, [templateId]);

  // From a translated marketing site (?lang=fr, /fr/toilettage): its clients'
  // language is picked, with the starter texts in it. Runs after the reset
  // above, so it switches the fresh starter texts. A restored draft wins.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const lang = params.get("lang") ?? (params.get("src") === "es" ? "es" : null);
    if (templateId === "pet" && isClientLanguage(lang) && lang !== "en") changeClientLanguage(lang);
    // Setup itself in French / Spanish (they can switch to English at the top).
    if (templateId === "pet" && (lang === "fr" || lang === "es")) {
      setOfferLang(lang);
      setOwnerLang(lang);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  
  useEffect(() => {
  const sessionId =
    localStorage.getItem("setup_session") ||
    crypto.randomUUID();

  localStorage.setItem("setup_session", sessionId);

  fetch("/api/setup-track", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      sessionId,
      step,
      templateId,
    }),
  });
}, [step, templateId]);

  /* ---------------- WEBSITE HEALTH SCORE ---------------- */

  const enabledServices = services.filter((service) => service.enabled);
  const pricedServices = enabledServices.filter((service) =>
    hasText(service.price)
  );

  const selectedScheduleSlots = Object.values(schedule.days).reduce(
    (total, slots) => total + slots.length,
    0
  );

  const completedReviews = testimonials.reviews.filter(
    (review) => hasText(review.name) && hasText(review.text)
  );

  const socialLinkCount = Object.values(socialLinks).filter((link) =>
    hasText(link)
  ).length;

  const locationPoints =
    (hasText(contact.city) ? 6 : 0) +
    (hasText(contact.province) ? 4 : 0) +
    (hasText(contact.country) ? 3 : 0) +
    (hasText(branding.servingCity) ? 2 : 0);

  const portfolioPoints =
    about.gallery.length >= 3
      ? 15
      : about.gallery.length === 2
      ? 10
      : about.gallery.length === 1
      ? 6
      : 0;

  const reviewPoints =
    (testimonials.enabled ? 3 : 0) +
    (looksLikeUrl(testimonials.googleReviewLink) ? 4 : 0) +
    clampScore(completedReviews.length * 5, 5);

  const schedulePoints =
    schedule.enabled && selectedScheduleSlots > 0
      ? 10
      : schedule.enabled
      ? 4
      : 0;

  const websiteHealthItems: WebsiteHealthItem[] = [
    {
      id: "business-identity",
      label: "Business identity",
      points:
        (hasText(form.businessName) ? 4 : 0) +
        (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) ? 4 : 0) +
        (sanitizeSubdomain(form.subdomain).length >= 3 ? 4 : 0),
      max: 12,
      step: "basic",
      tip: "Add business name, email, and website name.",
    },
    {
      id: "services",
      label: "Services",
      points:
        (enabledServices.length > 0 ? 10 : 0) +
        (pricedServices.length > 0 ? 5 : 0),
      max: 15,
      step: "services",
      tip: "Select at least one service and add pricing.",
    },
    {
      id: "booking",
      label: "Booking setup",
      points: booking.is_external
        ? looksLikeUrl(booking.bookingLink)
          ? 12
          : 0
        : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
        ? 12
        : 0,
      max: 12,
      step: "booking",
      tip: "Use built-in booking or add a valid external booking link.",
    },
    {
      id: "location",
      label: "Location / local SEO",
      points: locationPoints,
      max: 15,
      step: "booking",
      tip: "Add city, province/state, country, and serving area.",
    },
    {
      id: "portfolio",
      label: "Portfolio",
      points: portfolioPoints,
      max: 15,
      step: "content",
      tip: "Upload at least 3 gallery photos or videos.",
    },
    {
      id: "reviews",
      label: "Reviews",
      points: clampScore(reviewPoints, 12),
      max: 12,
      step: "booking",
      tip: "Enable testimonials and add at least one real review.",
    },
    {
      id: "schedule",
      label: "Availability",
      points: schedulePoints,
      max: 10,
      step: "schedule",
      tip: "Select available time slots in your weekly schedule.",
    },
    {
      id: "branding-social",
      label: "Branding & social",
      points:
        (hasText(branding.logoUrl) ? 5 : 0) +
        (socialLinkCount > 0 ? 4 : 0),
      max: 9,
      step: "content",
      tip: "Add a logo or at least one social media link.",
    },
  ];

  const totalHealthPoints = websiteHealthItems.reduce(
    (sum, item) => sum + item.max,
    0
  );

  const earnedHealthPoints = websiteHealthItems.reduce(
    (sum, item) => sum + clampScore(item.points, item.max),
    0
  );

  const websiteHealthScore = Math.round(
    (earnedHealthPoints / totalHealthPoints) * 100
  );

  const currentStepHealthItems = websiteHealthItems.filter(
    (item) => item.step === step
  );

  const currentStepMaxPoints = currentStepHealthItems.reduce(
    (sum, item) => sum + item.max,
    0
  );

  const currentStepEarnedPoints = currentStepHealthItems.reduce(
    (sum, item) => sum + clampScore(item.points, item.max),
    0
  );

  const currentStepScore =
    currentStepMaxPoints > 0
      ? Math.round((currentStepEarnedPoints / currentStepMaxPoints) * 100)
      : 100;

  const completedHealthItems = websiteHealthItems.filter(
    (item) => item.points >= item.max
  );

  const nextHealthSuggestion =
    websiteHealthItems.find((item) => item.points < item.max) ?? null;

  /* ---------------- SUBMIT ---------------- */

async function uploadGalleryImage(file: File) {
  try {
    setUploading(true);

    const isVideo = file.type.startsWith("video/");
    const ext = file.name.split(".").pop();
    const fileName = `${crypto.randomUUID()}.${ext}`;

    const fileToUpload = isVideo
      ? file
      : await imageCompression(file, {
          maxSizeMB: 0.8,
          maxWidthOrHeight: 1600,
        });

    const { error } = await supabaseBrowser.storage
      .from("gallery")
      .upload(fileName, fileToUpload);

    if (error) {
      console.error(error);
      alert(t("Upload failed"));
      return;
    }

    const { data } = supabaseBrowser.storage
      .from("gallery")
      .getPublicUrl(fileName);

    setAbout((prev) => ({
      ...prev,
      gallery: [...prev.gallery, data.publicUrl],
    }));
  } finally {
    setUploading(false);
  }
}

async function uploadLogoImage(file: File) {
  try {
    setUploading(true);

    const ext = file.name.split(".").pop();
    const fileName = `logos/${crypto.randomUUID()}.${ext}`;

    const compressedLogo = await imageCompression(file, {
      maxSizeMB: 0.4,
      maxWidthOrHeight: 800,
    });

    const { error } = await supabaseBrowser.storage
      .from("gallery")
      .upload(fileName, compressedLogo, {
        upsert: true,
      });

    if (error) {
      console.error(error);
      alert(t("Logo upload failed"));
      return;
    }

    const { data } = supabaseBrowser.storage
      .from("gallery")
      .getPublicUrl(fileName);

    setBranding((prev) => ({
      ...prev,
      logoUrl: data.publicUrl,
    }));
  } finally {
    setUploading(false);
  }
}

async function uploadHeroImage(file: File) {
  try {
    setUploading(true);
    setHeroImageWarning("");

    if (!file.type.startsWith("image/")) {
      alert(t("Please select an image file."));
      return;
    }

    // Check original image dimensions
    const imageUrl = URL.createObjectURL(file);
    const image = new Image();

    const dimensions = await new Promise<{
      width: number;
      height: number;
    }>((resolve, reject) => {
      image.onload = () => {
        resolve({
          width: image.naturalWidth,
          height: image.naturalHeight,
        });

        URL.revokeObjectURL(imageUrl);
      };

      image.onerror = () => {
        URL.revokeObjectURL(imageUrl);
        reject(new Error("Unable to read image."));
      };

      image.src = imageUrl;
    });

    if (dimensions.width < 1200) {
      setHeroImageWarning(
        "This image may look slightly blurry on large screens. For best results, use an image at least 1200px wide."
      );
    }

    const ext = file.name.split(".").pop() || "jpg";

    const fileName =
      `hero/${crypto.randomUUID()}.${ext}`;

    const compressedImage =
      await imageCompression(file, {
        maxSizeMB: 1,
        maxWidthOrHeight: 1920,
        useWebWorker: true,
      });

    const { error } =
      await supabaseBrowser.storage
        .from("gallery")
        .upload(fileName, compressedImage);

    if (error) {
      console.error(error);
      alert(t("Hero image upload failed."));
      return;
    }

    const { data } =
      supabaseBrowser.storage
        .from("gallery")
        .getPublicUrl(fileName);

    setHeroImage(data.publicUrl);
  } catch (error) {
    console.error("Hero image upload failed:", error);
    alert(t("Unable to upload this image."));
  } finally {
    setUploading(false);
  }
}

/* Pet (Pro, in the free trial): a small photo for one service card. */
async function uploadServiceImage(file: File, id: string) {
  try {
    setUploading(true);
    if (!file.type.startsWith("image/")) {
      alert(t("Please select an image file."));
      return;
    }
    const ext = file.name.split(".").pop() || "jpg";
    const fileName = `services/${crypto.randomUUID()}.${ext}`;
    const compressed = await imageCompression(file, {
      maxSizeMB: 0.2,
      maxWidthOrHeight: 400,
      useWebWorker: true,
    });
    const { error } = await supabaseBrowser.storage
      .from("gallery")
      .upload(fileName, compressed);
    if (error) {
      console.error(error);
      alert(t("Photo upload failed."));
      return;
    }
    const { data } = supabaseBrowser.storage.from("gallery").getPublicUrl(fileName);
    updateService(id, { imageUrl: data.publicUrl });
  } catch (error) {
    console.error("Service photo upload failed:", error);
    alert(t("Unable to upload this photo."));
  } finally {
    setUploading(false);
  }
}

async function handleCreate() {

  const cleanedTimeZone = timeZone.trim();

  try {
    if (!cleanedTimeZone) {
      throw new Error("Missing timezone");
    }

    new Intl.DateTimeFormat("en-US", {
      timeZone: cleanedTimeZone,
    }).format();
  } catch {
    setStep("schedule");
    alert(t("Please choose a valid business time zone, such as America/Vancouver."));
    return;
  }

  const cleanedSubdomain = sanitizeSubdomain(form.subdomain);
  const cleanedEmail = form.email.trim();
  const ccRaw = (form.ccEmail ?? "").trim().toLowerCase();
  const cleanedCc = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ccRaw) && ccRaw !== cleanedEmail.toLowerCase() ? ccRaw : "";

  if (
    cleanedSubdomain.length < 3 ||
    cleanedSubdomain.length > 25
  ) {
    alert(t("Subdomain must be between 3 and 25 characters."));
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
    alert(t("Please enter a valid email address."));
    return;
  }

  const siteConfig: CustomerConfig = {
    siteId: crypto.randomUUID(),
    templateId,
    // Which landing page the business signed up from; used later for
    // per-industry plans and features.
    ...(industry ? { industry: industry.slug } : {}),

    businessName: capitalizeWords(form.businessName.trim()),
    subdomain: cleanedSubdomain,
	timeZone: cleanedTimeZone,

heroImage,

    landing: {
      ...landing,
      ...(templateId === "pet" && typeSubheader ? { typeSubheader: true } : {}),
    },
    about: (() => {
      // Photo descriptions: only for photos still in the gallery.
      const kept = Object.fromEntries(
        Object.entries(galleryCaptions)
          .filter(([url, text]) => (about.gallery ?? []).includes(url) && text.trim())
          .map(([url, text]) => [url, text.trim()])
      );
      return Object.keys(kept).length ? { ...about, galleryCaptions: kept } : about;
    })(),
    branding,
    ...(templateId === "pet" && !showPriceList ? { homepage: { showPriceList: false } } : {}),
    ...(templateId === "pet" && clientLang !== "en" ? { clientLanguage: clientLang } : {}),
    // The groomer's own language (welcome email now, the editor later).
    ...(templateId === "pet" && ownerLang !== "en" ? { ownerLanguage: ownerLang } : {}),
    // Team: each groomer starts with the business hours and every service.
    ...(askTeam && teamNames.length
      ? {
          staff: {
            members: teamNames.slice(0, TRIAL_STAFF_SEATS).map((name, i) => ({
              id: newStaffId(),
              name: name.trim() || `Groomer ${i + 2}`,
              color: STAFF_COLORS[(i + 1) % STAFF_COLORS.length],
            })),
          },
        }
      : {}),
    beforeAfter: [],

    services: services
      .filter((s) => s.enabled)
      .map((s) => s.name),

    pricing: {
      title: "Pricing",
      // Services page cards (description, photo, packages).
      items: services
        .filter((s) => s.enabled && s.name.trim())
        .map((s) => {
          // Packages keep only services that are still on the list.
          const includes = Array.isArray(s.includes)
            ? s.includes.filter((name) =>
                services.some((o) => o.enabled && !Array.isArray(o.includes) && o.name === name)
              )
            : [];
          return {
            label: s.name.trim(),
            description: s.description?.trim() || "",
            price: s.price?.trim() || "",
            durationMinutes: s.durationMinutes ?? DEFAULT_DURATION_MINUTES,
            ...(includes.length ? { includes } : {}),
            ...(templateId === "pet" && s.imageUrl ? { imageUrl: s.imageUrl } : {}),
            ...(templateId === "pet" && s.discountPercent ? { discountPercent: s.discountPercent } : {}),
          };
        }),
      rows: services
        .filter((s) => s.enabled && s.price)
        .map((s) => ({
          id: crypto.randomUUID(),
          name: s.name,
          price: s.price!,
          includes: s.description?.trim() || "",
          durationMinutes: s.durationMinutes ?? DEFAULT_DURATION_MINUTES,
        })),
    },

    // How long each service takes, so booked time is blocked correctly.
    serviceDurations: buildServiceDurations(
      services
        .filter((s) => s.enabled)
        .map((s) => ({
          name: s.name,
          durationMinutes: s.durationMinutes ?? DEFAULT_DURATION_MINUTES,
        }))
    ),

    booking,
	instantQuote,
    ...(templateId === "pet" ? { rebookReminder, petQuote } : {}),
    ...(templateId === "pet" && mobile.enabled
      ? {
          mobile: {
            ...mobile,
            // Only services still on the site. None ticked = all mobile, so
            // never let filtering turn "some" into an empty list.
            services: (() => {
              const kept = mobile.services.filter((name) =>
                services.some((s) => s.enabled && s.name === name)
              );
              return kept.length || !mobile.services.length ? kept : mobile.services;
            })(),
          },
        }
      : {}),
    deposit,
    // How clients and the owner hear about bookings (texts start once on Pro Plus).
    ...(templateId === "pet" ? { messaging, ...(sms ? { sms } : {}), petsGroomed } : {}),
    ...(templateId === "pet" && agreement.enabled ? { agreement } : {}),
    // How the groomer gets paid: only online methods give clients a Pay link.
    ...(templateId === "pet" && cleanMethods(payments.methods)?.length
      ? {
          payments: {
            methods: cleanMethods(payments.methods),
            ...(cleanMethods(payments.methods)!.includes("link") && payments.invoiceLink?.trim() ? { invoiceLink: payments.invoiceLink.trim() } : {}),
            ...(cleanMethods(payments.methods)!.includes("etransfer") && payments.etransferTo?.trim() ? { etransferTo: payments.etransferTo.trim().slice(0, 120) } : {}),
          },
        }
      : {}),
    schedule,
    testimonials,
    // Arabic sites: clients message on WhatsApp (the editor can turn it off).
    contact: templateId === "pet" && clientLang === "ar" ? { ...contact, whatsapp: true } : contact,
    socialLinks,

    isPaid: false,
    paidAt: new Date().toISOString(),

    email: {
      bookingNotifications: cleanedEmail,
      replyTo: cleanedEmail,
      // Optional CC for the website links (welcome email, edit link).
      ...(cleanedCc ? { onboardingCc: cleanedCc } : {}),
    },
  };

  siteConfig.seo = generateSeo(siteConfig);

  const res = await fetch("/api/create-site", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(siteConfig),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => null);

    if (res.status === 409) {
      alert(t("This subdomain is already taken. Please choose another one."));
      return;
    }

    console.error("Create-site error:", err);
    alert(t("Failed to create website. Please try again."));
    return;
  }

const { siteId, editToken } = await res.json();


/*
const activationUrl =
  `${origin}/activate/${siteId}` +
  `?email=${encodeURIComponent(cleanedEmail)}` +
  `&subdomain=${encodeURIComponent(cleanedSubdomain)}`;
*/


trackSignupConversion();

// Site created: close the saved setup (cancels tomorrow's reminder).
try {
  localStorage.removeItem(AUTOSAVE_KEY);
} catch {
  // storage blocked
}
if (draftToken) {
  fetch("/api/setup-draft", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action: "complete", token: draftToken }),
  }).catch(() => {});
}

try {
  const emailRes = await fetch("/api/send-website-links", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    // The server reads the email, name and links from the saved site.
    body: JSON.stringify({ siteId }),
  });

  if (!emailRes.ok) {
    const emailErr = await emailRes.json().catch(() => null);
    console.error("Website links email failed:", emailErr);
  }
} catch (error) {
  console.error("Website links email request failed:", error);
}

setCreatedSiteId(siteId);
setCreatedSubdomain(cleanedSubdomain);
setCreatedEditToken(editToken ?? null);
}

async function handleActivate() {
  if (!createdSiteId || !createdSubdomain || activating) {
    return;
  }

  try {
    setActivating(true);

    const response = await fetch("/api/stripe/checkout", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        siteId: createdSiteId,
        email: form.email.trim(),
        subdomain: createdSubdomain,
      }),
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.error || "Unable to start Stripe checkout."
      );
    }

    if (!data?.url) {
      throw new Error("Stripe did not return a checkout URL.");
    }

    window.location.assign(data.url);
  } catch (error) {
    console.error("Website activation error:", error);

    alert(
      error instanceof Error
        ? error.message
        : "Unable to open checkout. Please try again."
    );

    setActivating(false);
  }
}

  /* ---------------- UI HELPERS ---------------- */

	const steps: Step[] = ["basic", "content", "services", "booking", "schedule", "review"];

  function StepIndicator() {
    return (
      <div className="flex justify-between mb-12 text-sm font-medium">
        {steps.map((s, i) => (
          <div
            key={s}
            className={`flex-1 text-center ${
              step === s ? accent.text : "text-gray-400"
            }`}
          >
            {i + 1}. {t(s)}
          </div>
        ))}
      </div>
    );
  }

  function WebsiteHealthScoreCard() {
    const outerRadius = 46;
    const innerRadius = 34;

    const outerCircumference = 2 * Math.PI * outerRadius;
    const innerCircumference = 2 * Math.PI * innerRadius;

    const outerOffset =
      outerCircumference -
      (websiteHealthScore / 100) * outerCircumference;

    const innerOffset =
      innerCircumference -
      (currentStepScore / 100) * innerCircumference;

    // Pet grooming: just the dog, smiling more as the site gets better. No texts.
    if (templateId === "pet") {
      return (
        <div className="fixed right-4 top-20 z-40 hidden lg:block">
          <SmileMeter score={websiteHealthScore} className="h-36 w-36 rounded-3xl shadow-xl ring-4 ring-white" badge={false} />
        </div>
      );
    }

    return (
      <div className="fixed right-4 top-20 z-40 hidden lg:block">
        <div className="w-52 rounded-3xl border border-gray-200 bg-white/95 p-4 shadow-xl backdrop-blur">
          <div className="flex items-center gap-3">
            <div className="relative h-28 w-28 shrink-0">
              <svg viewBox="0 0 112 112" className="h-28 w-28 -rotate-90">
                {/* Outer background circle */}
                <circle
                  cx="56"
                  cy="56"
                  r={outerRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-gray-200"
                />

                {/* Outer website score circle */}
                <circle
                  cx="56"
                  cy="56"
                  r={outerRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={outerCircumference}
                  strokeDashoffset={outerOffset}
                  className={`${accent.text} transition-all duration-500`}
                />

                {/* Inner background circle */}
                <circle
                  cx="56"
                  cy="56"
                  r={innerRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  className="text-gray-100"
                />

                {/* Inner current-step circle */}
                <circle
                  cx="56"
                  cy="56"
                  r={innerRadius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={innerCircumference}
                  strokeDashoffset={innerOffset}
                  className="text-emerald-500 transition-all duration-500"
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-gray-900">
                  {websiteHealthScore}
                </span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-gray-500">
                  {t("Score")}
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900">
                {t("AI site score")}
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {completedHealthItems.length}/{websiteHealthItems.length} {t("complete")}
              </p>

              <div className="mt-3 space-y-1 text-[11px] text-gray-500">
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${accent.bg}`} />
                  <span>{t("Website")}</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>{t("This step")}</span>
                </div>
              </div>
            </div>
          </div>

          {nextHealthSuggestion && (
            <div className="mt-4 rounded-2xl bg-gray-50 p-3">
              <p className="text-xs font-semibold text-gray-700">
                {t("Next improvement")}
              </p>
              <p className="mt-1 text-xs leading-5 text-gray-500">{t(nextHealthSuggestion.tip)}</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  function nextStep() {
    // Pet grooming: "How do you get paid?" must be answered.
    if (step === "booking" && templateId === "pet") {
      const msg = payMethodsProblem();
      setPayError(msg);
      if (msg) {
        document.getElementById("pay-methods")?.scrollIntoView({ behavior: "smooth", block: "center" });
        return;
      }
    }
    setStep(steps[steps.indexOf(step) + 1]);
  }

  function payMethodsProblem(): string {
    const m = cleanMethods(payments.methods) ?? [];
    if (!m.length) return "Please choose at least one way clients can pay you.";
    if (m.includes("link") && !/^https:\/\/\S+\.\S+/.test(payments.invoiceLink?.trim() ?? "")) {
      return "Add your payment link (starting with https://), or untick \"My own payment link\".";
    }
    return "";
  }

  function prevStep() {
    setStep(steps[steps.indexOf(step) - 1]);
  }

  /* ---------------- RENDER ---------------- */
if (createdSiteId && createdSubdomain) {
  // Private editor link: behind the "Edit website" button only, never printed.
  const editUrl =
    `${window.location.origin}/site/${createdSiteId}?mode=preview` +
    (createdEditToken ? `&token=${encodeURIComponent(createdEditToken)}` : "");

  return (
    <OwnerLanguageProvider lang={templateId === "pet" ? ownerLang : "en"}>
    <SiteReady
      businessName={form.businessName.trim()}
      publicUrl={`https://${createdSubdomain}.simplebookme.com`}
      editUrl={editUrl}
      ownerEmail={form.email.trim()}
      pet={templateId === "pet"}
      proPlus={templateId === "pet" && wantsProPlus && createdEditToken ? { siteId: createdSiteId, editToken: createdEditToken } : null}
    />
    </OwnerLanguageProvider>
  );
}
  return (
    <OwnerLanguageProvider lang={templateId === "pet" ? ownerLang : "en"}>
      <WebsiteHealthScoreCard />

      {templateId === "pet" ? (
        // Pet grooming: the dog and a progress bar, no texts.
        <div className="lg:hidden mb-6 flex items-center gap-3 rounded-2xl border bg-white p-3 shadow-sm">
          <SmileMeter score={websiteHealthScore} className="h-14 w-14 rounded-xl" badge={false} />
          <div className="h-2 flex-1 rounded-full bg-gray-100">
            <div className={`${accent.bg} h-2 rounded-full transition-all duration-500`} style={{ width: `${websiteHealthScore}%` }} />
          </div>
        </div>
      ) : (
      <div className="lg:hidden mb-6 rounded-2xl border bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-gray-900">
              {t("AI site score")}
            </p>
            <p className="text-xs text-gray-500">
              {completedHealthItems.length}/{websiteHealthItems.length} {t("complete")}
            </p>
          </div>

          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">
              {websiteHealthScore}
            </p>
            <p className="text-xs text-gray-500">
              {t("This step")}: {currentStepScore}%
            </p>
          </div>
        </div>

        <div className="mt-3 h-2 rounded-full bg-gray-100">
          <div
            className={`${accent.bg} h-2 rounded-full transition-all duration-500`}
            style={{ width: `${websiteHealthScore}%` }}
          />
        </div>

        {nextHealthSuggestion && (
          <p className="mt-3 text-xs text-gray-500">
            {t("Next")}: {t(nextHealthSuggestion.tip)}
          </p>
        )}
      </div>
      )}

      <div className="max-w-2xl mx-auto py-20 px-4">
      {/* From the French / Spanish marketing site: setup in that language or English. */}
      {templateId === "pet" && offerLang && (
        <div className="mb-6 flex flex-wrap items-center justify-center gap-2 text-sm" role="group" aria-label="Language">
          <span aria-hidden="true">🌐</span>
          {(["en", offerLang] as OwnerLanguage[]).map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => setOwnerLang(l)}
              aria-pressed={ownerLang === l}
              className={`rounded-full border px-4 py-1.5 font-medium ${
                ownerLang === l ? "border-emerald-600 bg-emerald-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
              }`}
            >
              {OWNER_LANGUAGE_NAMES[l]}
            </button>
          ))}
        </div>
      )}

      <h1 className="text-3xl font-bold text-center mb-6">
        {t("Set up your booking site")}
      </h1>

      <StepIndicator />

      {/* BASIC */}
      {localOffer && (
        <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="font-medium">
            {t("You have an unfinished setup")}
            {localOffer.data.form?.businessName ? ` ${t("for")} ${localOffer.data.form.businessName}` : ""} {t("from")}{" "}
            {new Date(localOffer.savedAt).toLocaleString(undefined, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              className={`${accent.bg} rounded-md px-4 py-2 text-white`}
              onClick={() => {
                applyDraft(localOffer.data);
                if (localOffer.token) setDraftToken(localOffer.token);
                setLocalOffer(null);
                setDraftChecked(true);
              }}
            >
              {t("Continue where I left off")}
            </button>
            <button
              type="button"
              className="rounded-md border border-emerald-300 bg-white px-4 py-2"
              onClick={() => {
                try {
                  localStorage.removeItem(AUTOSAVE_KEY);
                } catch {
                  // storage blocked
                }
                setLocalOffer(null);
                setDraftChecked(true);
              }}
            >
              {t("Start over")}
            </button>
          </div>
        </div>
      )}

      {draftMessage && !draftMessage.atButton && (
        <div
          role="status"
          className={`mb-6 rounded-xl border p-4 text-sm ${
            draftMessage.tone === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {t(draftMessage.text)}
        </div>
      )}

      {step === "basic" && (
        <section className="space-y-6">
          <h2 className="text-xl font-semibold">{t("Basic information")}</h2>
          <p className="text-gray-500 text-sm">
            {t("This information is used to create your website and receive bookings.")}
          </p>

          <select
            className="w-full border p-3 rounded-md"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value as TemplateId)}
          >
            {templateOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {t(option.label)}
              </option>
            ))}
          </select>

          {/* Pet grooming: what clients see is in this language; the editor stays English. */}
          {templateId === "pet" && (
            <div>
              <label className="mb-1 block text-sm font-semibold text-gray-800" htmlFor="client-language">
                {t("What language do your clients speak?")}
              </label>
              <select
                id="client-language"
                className="w-full border p-3 rounded-md"
                value={clientLang}
                onChange={(e) => changeClientLanguage(e.target.value as ClientLanguage)}
              >
                {CLIENT_LANGUAGES.map((l) => (
                  <option key={l} value={l}>
                    {LANGUAGE_INFO[l].flag} {LANGUAGE_INFO[l].native}
                    {l === "en" ? "" : ` (${t(LANGUAGE_INFO[l].name)}: ${t(LANGUAGE_INFO[l].note)})`}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">
                {t("Your website, booking page and the emails your clients get will be in this language. Your editor stays in English.")}
                {clientLang !== "en" && " " + t("We've filled in your starter texts and services in this language; change anything you like.")}
              </p>
            </div>
          )}

		<div>
		  <input
			className="w-full border p-3 rounded-md"
			placeholder={t("Business name")}
			value={form.businessName}
			onChange={(e) =>
			  // Capital first letter on every word, as they type.
			  setForm({ ...form, businessName: capitalizeWords(e.target.value) })
			}
		  />

		  <p className="text-xs text-gray-500 mt-1">
			{t("this name will appear on your website and booking pages")}
		  </p>
		</div>

		<div>
		  <input
			className="w-full border p-3 rounded-md"
			placeholder={t("Booking email")}
			type="email"
			value={form.email}
			onChange={(e) =>
			  setForm({ ...form, email: e.target.value })
			}
		  />

		  <p className="text-xs text-gray-500 mt-1">
			{t("customers booking requests will be sent to this email")}
		  </p>
		</div>

		<div>
		  <input
			className="w-full border p-3 rounded-md"
			placeholder={t("CC email (optional)")}
			type="email"
			value={form.ccEmail ?? ""}
			onChange={(e) => setForm({ ...form, ccEmail: e.target.value })}
		  />
		  <p className="text-xs text-gray-500 mt-1">
			{t("also gets your website links (welcome email and edit link), e.g. a partner or your assistant. Booking requests still go to the booking email.")}
		  </p>
		  {form.ccEmail?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.ccEmail.trim()) && (
			<p className="text-xs text-red-600 mt-1">{t("Check this email address.")}</p>
		  )}
		</div>

          <div>
            <input
              className="w-full border p-3 rounded-md"
              placeholder="yourbusiness"
			  maxLength={25}
              value={form.subdomain}
			onChange={(e) =>
			  setForm({
				...form,
				subdomain: sanitizeSubdomain(e.target.value),
			  })
			}
            />
		<p className="text-xs text-gray-500 mt-1">
		  {t("Will be live at:")} {form.subdomain || "yourbusiness"}.simplebookme.com
		  <br />
		  {t("Only letters (a-z), numbers (0-9), and hyphens (-) are allowed. No spaces or special characters.")}
		</p>
          </div>
        </section>
      )}

      {/* CONTENT */}
      {step === "content" && (
<section className="space-y-8">
  <h2 className="text-xl font-semibold">{t("Hero & About")}</h2>
  <p className="text-sm text-gray-500">
    {t("This content appears on your homepage and About page.")}
  </p>

  {/* ---------------- HERO ---------------- */}
  <div className="space-y-4">
    <label className="flex items-center gap-3">
      <input
        type="checkbox"
        className="w-5 h-5"
        checked={useDefaultHero}
        onChange={(e) => {
          setUseDefaultHero(e.target.checked);
          if (e.target.checked) {
            setLanding(templateId === "pet" ? { ...template.defaultData.landing, ...starterTexts(clientLang).landing } : template.defaultData.landing);
          }
        }}
      />
      {t("Use default hero text")}
    </label>

    {Object.entries(landing)
      .filter(([, value]) => typeof value === "string")
      .map(([key, value]) => (
      <input
        key={key}
        className="w-full border p-3 rounded-md"
        disabled={useDefaultHero}
        placeholder={key}
        value={value}
        onChange={(e) =>
          setLanding({ ...landing, [key]: e.target.value })
        }
      />
    ))}

    {templateId === "pet" && (
      <label className="flex items-center gap-2 text-sm text-gray-700">
        <input
          type="checkbox"
          checked={typeSubheader}
          onChange={(e) => setTypeSubheader(e.target.checked)}
        />
        {t("Animate the subheader (types itself out when someone visits)")}
      </label>
    )}
  </div>

{/* ---------------- HERO IMAGE ---------------- */}
<div className="space-y-4 border-t pt-6">

  <div>
    <h3 className="text-lg font-semibold text-gray-900">
      {t("Homepage photo")}
    </h3>

    <p className="mt-1 text-sm text-gray-500">
      {t("Use the template photo or upload your own business photo. Landscape photos work best.")}
    </p>
  </div>

  {heroImage && (
    <div className="overflow-hidden rounded-2xl border bg-gray-100">
      <img
        src={heroImage}
        alt="Homepage preview"
        className="h-52 w-full object-cover"
      />
    </div>
  )}

  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      {t("Upload your own photo")}
    </label>

    <input
      type="file"
      accept="image/jpeg,image/png,image/webp"
      disabled={uploading}
      onChange={async (e) => {
        const file = e.target.files?.[0];

        if (file) {
          await uploadHeroImage(file);
        }

        // Allows the same file to be selected again
        e.target.value = "";
      }}
      className="
        block w-full text-sm text-gray-600
        file:mr-4 file:rounded-xl file:border-0
        file:bg-indigo-600 file:px-4 file:py-2
        file:text-white hover:file:bg-indigo-700
        disabled:opacity-50
      "
    />

    <p className="mt-2 text-xs text-gray-400">
      {t("Recommended: landscape image at least 1200px wide. Large images are optimized automatically.")}
    </p>
  </div>

  {heroImageWarning && (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
      <p className="text-sm text-amber-800">
        {t(heroImageWarning)}
      </p>
    </div>
  )}

  {heroImage !== template.defaultData.heroImage && (
    <button
      type="button"
      onClick={() => {
        setHeroImage(template.defaultData.heroImage);
        setHeroImageWarning("");
      }}
      className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
    >
      {t("Use template photo instead")}
    </button>
  )}

</div>

  {/* ---------------- ABOUT ---------------- */}
  <div className="space-y-4 pt-6 border-t">
    <label className="flex items-center gap-3">
      <input
        type="checkbox"
        className="w-5 h-5"
        checked={useDefaultAbout}
        onChange={(e) => {
          setUseDefaultAbout(e.target.checked);
          if (e.target.checked) {
            setAbout((prev) => ({
              ...template.defaultData.about,
              ...(templateId === "pet" ? { ...starterTexts(clientLang).about, highlights: [...starterTexts(clientLang).about.highlights] } : {}),
              gallery: [],
              ownerPhoto: prev.ownerPhoto,
              ownerName: prev.ownerName,
            }));
          }
        }}
      />
      {t("Use default About content")}
    </label>

    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("About title")}
      disabled={useDefaultAbout}
      value={about.title}
      onChange={(e) =>
        setAbout({ ...about, title: e.target.value })
      }
    />

    <textarea
      className="w-full border p-3 rounded-md"
      rows={4}
      placeholder={t("About description")}
      disabled={useDefaultAbout}
      value={about.description}
      onChange={(e) =>
        setAbout({ ...about, description: e.target.value })
      }
    />

    <OwnerPhotoUpload
      photoUrl={about.ownerPhoto}
      ownerName={about.ownerName}
      onChange={(next) => setAbout((prev) => ({ ...prev, ...next }))}
    />

<div className="space-y-3">
  <label className="text-sm font-medium text-gray-700">
    {t("Bullet points")}
  </label>

  {about.highlights.map((highlight, index) => (
    <div key={index} className="flex gap-2">
      <input
        className="flex-1 border p-3 rounded-md"
        placeholder={t("Example: 10+ years experience")}
        disabled={useDefaultAbout}
        value={highlight}
        onChange={(e) => {
          const updated = [...about.highlights];
          updated[index] = e.target.value;

          setAbout({
            ...about,
            highlights: updated,
          });
        }}
      />

      <button
        type="button"
        className="text-red-500 px-2"
        onClick={() => {
          setAbout({
            ...about,
            highlights: about.highlights.filter(
              (_, i) => i !== index
            ),
          });
        }}
      >
        {t("Remove")}
      </button>
    </div>
  ))}

  <button
    type="button"
    disabled={useDefaultAbout}
    className="text-indigo-600 font-medium"
    onClick={() =>
      setAbout({
        ...about,
        highlights: [...about.highlights, ""],
      })
    }
  >
    {t("+ Add bullet point")}
  </button>
</div>
  </div>

{/* ---------------- LOGO ---------------- */}
<div className="space-y-4 border-t pt-6">
  <h3 className="text-lg font-semibold">{t("Branding")}</h3>

  <p className="text-sm text-gray-500">
    {t("Optional. Add a logo and service area to make the website feel personalized.")}
  </p>

  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      {t("Business logo")}
    </label>

    <input
      type="file"
      accept="image/*"
      onChange={async (e) => {
        const file = e.target.files?.[0];
        if (file) {
          await uploadLogoImage(file);
        }
      }}
      className="block w-full text-sm text-gray-600
      file:mr-4 file:rounded-xl file:border-0
      file:bg-indigo-600 file:px-4 file:py-2
      file:text-white hover:file:bg-indigo-700"
    />

    {branding.logoUrl && (
      <img
        src={branding.logoUrl}
        alt="Logo preview"
        className="mt-4 h-16 max-w-[180px] object-contain border rounded-xl p-2 bg-white"
      />
    )}
  </div>

  <div>
    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("Serving city, e.g. North Vancouver")}
      value={branding.servingCity}
      onChange={(e) =>
        setBranding({
          ...branding,
          servingCity: e.target.value,
        })
      }
    />

    <p className="text-xs text-gray-500 mt-1">
      {t("This can appear above the homepage title, for example: Serving North Vancouver")}
    </p>
  </div>

  <label className="flex items-center gap-3 text-sm text-gray-700">
    <input
      type="checkbox"
      checked={branding.showLogoInHero}
      onChange={(e) =>
        setBranding({
          ...branding,
          showLogoInHero: e.target.checked,
        })
      }
    />
    {t("Show logo above homepage title")}
  </label>
</div>


{/* ---------------- GALLERY ---------------- */}
<div className="space-y-5 border-t pt-6">
  <div>
    <h3 className="text-lg font-semibold text-gray-900">
      {t("Sample work gallery")}
    </h3>

    <p className="mt-2 text-sm leading-6 text-gray-500">
      {t("Upload photos or short clips showing your work, portfolio, completed projects, business space, or services.")}
    </p>

    <p className="mt-2 text-xs leading-5 text-gray-400">
      {t("File type, file size, and maximum gallery limits are applied automatically.")}
    </p>
  </div>

  <GalleryUploader
    gallery={about.gallery ?? []}
    onChange={(gallery) => {
      setAbout((previous) => ({
        ...previous,
        gallery,
      }));
    }}
  />

  {/* Pro: a description under each photo */}
  {(about.gallery ?? []).filter((url) => !/\.(mp4|webm|mov)(\?|$)/i.test(url)).length > 0 && (
    <div className="border-t pt-5">
      <h4 className="font-medium text-gray-800">
        {t("Photo descriptions")}{" "}
        {templateId === "pet" && (
          <span className="text-xs font-normal text-gray-400">{t("(Pro, free for your first 100 grooms)")}</span>
        )}
      </h4>
      <p className="mt-1 text-xs leading-5 text-gray-500">
        {t("Optional. Shown under the photo on your Gallery page and homepage.")}
      </p>
      <div className="mt-3 space-y-3">
        {(about.gallery ?? [])
          .filter((url) => !/\.(mp4|webm|mov)(\?|$)/i.test(url))
          .map((url, index) => (
            <div key={url} className="flex items-start gap-3">
              <img src={url} alt={`Gallery photo ${index + 1}`} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
              <textarea
                rows={2}
                maxLength={200}
                className="w-full rounded-md border p-2 text-sm"
                placeholder={t("e.g. Bella's summer teddy-bear cut")}
                value={galleryCaptions[url] ?? ""}
                onChange={(e) => setGalleryCaptions((prev) => ({ ...prev, [url]: e.target.value }))}
              />
            </div>
          ))}
      </div>
    </div>
  )}
</div>
</section>
)}

      {/* SERVICES */}
	{step === "services" && (
	  <section className="space-y-6">
		<h2 className="text-xl font-semibold">{t("Services & Pricing")}</h2>
		<p className="text-gray-500 text-sm">
		  {t("Select services you offer, enter prices and how long each takes. Booked appointments block that much time on your calendar.")}
		  {templateId === "pet" &&
		    " " + t("Clients see each one as a card on your Services page and can book several together.")}
		</p>

		{services.map((s) => {
		  const isPackage = Array.isArray(s.includes);
		  const singles = services.filter(
		    (o) => o.id !== s.id && o.enabled && !Array.isArray(o.includes) && o.name.trim()
		  );
		  const separately = isPackage
		    ? (s.includes ?? []).reduce<number | null>((sum, name) => {
		        const n = priceNumber(services.find((o) => o.name === name)?.price);
		        return sum === null || n === null ? null : sum + n;
		      }, 0)
		    : null;
		  return (
		  <div
			key={s.id}
			className={`border p-3 rounded-md space-y-2 ${isPackage ? "border-amber-200 bg-amber-50/40" : ""}`}
		  >
			<div className="flex flex-wrap gap-3 items-center">
			{/* Enable / Disable */}
			<input
			  type="checkbox"
			  aria-label={`Offer ${s.name || "this service"}`}
			  checked={s.enabled}
			  onChange={() => updateService(s.id, { enabled: !s.enabled })}
			/>

			{/* Service name */}
			<input
			  className="flex-1 min-w-[10rem] font-medium"
			  placeholder={isPackage ? t("Package name") : t("Service name")}
			  value={s.name}
			  onChange={(e) => {
			    const name = e.target.value;
			    // Keep packages pointing at the renamed service.
			    setServices((prev) =>
			      prev.map((x) =>
			        x.id === s.id
			          ? { ...x, name }
			          : Array.isArray(x.includes) && s.name && x.includes.includes(s.name)
			          ? { ...x, includes: x.includes.map((n) => (n === s.name ? name : n)) }
			          : x
			      )
			    );
			  }}
			/>

			{/* Price */}
			{s.enabled && (
			  <input
				className="w-28 border p-2 rounded-md"
				placeholder={t("Price")}
				value={s.price ?? ""}
				onChange={(e) => updateService(s.id, { price: e.target.value })}
			  />
			)}

			{/* Duration: blocks this much time when booked */}
			{s.enabled && (
			  <select
				aria-label={`${s.name} duration`}
				className="w-36 border p-2 rounded-md text-sm"
				value={s.durationMinutes ?? DEFAULT_DURATION_MINUTES}
				onChange={(e) => updateService(s.id, { durationMinutes: Number(e.target.value) })}
			  >
				{Array.from(new Set([...DURATION_OPTIONS, s.durationMinutes ?? DEFAULT_DURATION_MINUTES]))
				  .sort((a, b) => a - b)
				  .map((m) => (
				  <option key={m} value={m}>
					{formatDuration(m)}
				  </option>
				))}
			  </select>
			)}

			{/* ❌ REMOVE (mobile-safe) */}
			<button
			  type="button"
			  aria-label="Remove service"
			  className="ml-1 shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-40"
			  onClick={(e) => {
				e.preventDefault();
				e.stopPropagation(); // ✅ critical for mobile
				setServices((prev) =>
				  prev
				    .filter((x) => x.id !== s.id)
				    .map((x) =>
				      Array.isArray(x.includes)
				        ? { ...x, includes: x.includes.filter((n) => n !== s.name) }
				        : x
				    )
				);
			  }}
			>
			  {t("Remove")}
			</button>
			</div>

			{s.enabled && isPackage && (
			  <div className="rounded-md bg-amber-50 border border-amber-200 p-2">
				<p className="text-xs font-semibold text-amber-900 mb-1">
				  {t("📦 Package: tick the services it includes")}
				</p>
				<div className="flex flex-wrap gap-1.5">
				  {singles.map((other) => {
					const on = (s.includes ?? []).includes(other.name);
					return (
					  <label
						key={other.id}
						className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs ${
						  on ? "bg-amber-600 border-amber-600 text-white" : "bg-white border-amber-300 text-amber-900"
						}`}
					  >
						<input
						  type="checkbox"
						  className="sr-only"
						  checked={on}
						  onChange={() => {
							const includes = on
							  ? (s.includes ?? []).filter((n) => n !== other.name)
							  : [...(s.includes ?? []), other.name];
							// Time: the bundled services added up.
							const minutes = includes.reduce((sum, name) => {
							  const o = services.find((x) => x.name === name);
							  return sum + (o?.durationMinutes ?? DEFAULT_DURATION_MINUTES);
							}, 0);
							updateService(s.id, {
							  includes,
							  ...(includes.length ? { durationMinutes: Math.min(24 * 60, minutes) } : {}),
							});
						  }}
						/>
						{on ? "✓ " : "+ "}
						{other.name}
					  </label>
					);
				  })}
				  {singles.length === 0 && (
					<span className="text-xs text-amber-800">{t("Tick some services above first.")}</span>
				  )}
				</div>
				{separately !== null && (s.includes ?? []).length > 0 && (
				  <p className="mt-1.5 text-xs text-amber-900">
					{t("Booked separately: ${amount}. Set your package price above (lower shows clients the saving).", { amount: separately })}
				  </p>
				)}
			  </div>
			)}

			{/* Description (shown on the service's card) */}
			{s.enabled && (
			  <textarea
				className="w-full border rounded-md p-2 text-sm"
				rows={2}
				placeholder={isPackage ? t("Package description (optional)") : t("Service description (optional)")}
				value={s.description ?? ""}
				onChange={(e) => updateService(s.id, { description: e.target.value })}
			  />
			)}

			{/* Pet (Pro, in the free trial): a small photo on the card */}
			{s.enabled && templateId === "pet" && (
			  <div className="flex flex-wrap items-center gap-3">
				{s.imageUrl && (
				  <img src={s.imageUrl} alt="" className="h-12 w-12 rounded-lg object-cover ring-1 ring-black/10" />
				)}
				<label className={`cursor-pointer text-sm font-medium ${accent.text}`}>
				  📷 {s.imageUrl ? t("Change photo") : t("Add a photo (optional)")}
				  <input
					type="file"
					accept="image/*"
					className="hidden"
					disabled={uploading}
					onChange={(e) => {
					  const file = e.target.files?.[0];
					  e.target.value = "";
					  if (file) uploadServiceImage(file, s.id);
					}}
				  />
				</label>
				{s.imageUrl && (
				  <button
					type="button"
					className="text-sm text-gray-500 hover:text-red-600"
					onClick={() => updateService(s.id, { imageUrl: "" })}
				  >
					{t("Remove photo")}
				  </button>
				)}
				<span className="text-xs text-gray-400">{t("Pro, free for your first 100 grooms")}</span>
			  </div>
			)}

			{/* Pet (Pro, in the free trial): a sale, old price crossed out */}
			{s.enabled && templateId === "pet" && (
			  <div className="flex flex-wrap items-center gap-2 text-sm">
				<span className="text-gray-700">{t("🏷 Sale")}</span>
				<select
				  aria-label={`Sale for ${s.name || "this service"}`}
				  className="border rounded-md p-1.5 text-sm"
				  value={s.discountPercent ?? 0}
				  onChange={(e) => updateService(s.id, { discountPercent: Number(e.target.value) || undefined })}
				>
				  <option value={0}>{t("No sale")}</option>
				  {SALE_OPTIONS.map((p) => (
					<option key={p} value={p}>
					  {t("{p}% off", { p })}
					</option>
				  ))}
				</select>
				{s.discountPercent && parsePrice(s.price) !== null ? (
				  <span className="text-gray-600">
					{t("Shows as")} <s className="text-gray-400">{s.price}</s>{" "}
					<span className="font-semibold text-rose-600">{salePriceText(s.price ?? "", s.discountPercent)}</span>
				  </span>
				) : s.discountPercent ? (
				  <span className="text-xs text-amber-700">{t("Add a price to show the sale.")}</span>
				) : null}
			  </div>
			)}
		  </div>
		  );
		})}

		{/* Add service / package */}
		<div className="flex flex-wrap gap-4">
		<button
		  type="button"
		  onClick={() =>
			setServices((prev) => [
			  ...prev,
			  {
				id: crypto.randomUUID(),
				name: "",
				enabled: true,
			  },
			])
		  }
		  className={accent.text}
		>
		  {t("+ Add service")}
		</button>

		{templateId === "pet" && (
		  <button
			type="button"
			className="text-amber-700 font-medium"
			onClick={() =>
			  setServices((prev) => [
				...prev,
				{
				  id: crypto.randomUUID(),
				  name: "",
				  enabled: true,
				  includes: [],
				},
			  ])
			}
		  >
			{t("📦 + Create a package")}
		  </button>
		)}
		</div>

		{templateId === "pet" && (
		  <label className="flex items-center gap-2 text-sm text-gray-700">
			<input
			  type="checkbox"
			  checked={showPriceList}
			  onChange={(e) => setShowPriceList(e.target.checked)}
			/>
			{t("Show the price list on my homepage")}
		  </label>
		)}
		{templateId === "pet" && (
		  <p className="text-xs text-gray-500">
			{t("A package bundles services at your own price, e.g. bath + nails + de-shedding.")}
		  </p>
		)}
	  </section>
	)}



		{/* ---------------- STEP: BOOKING ---------------- */}
		{step === "booking" && (
		  <section className="space-y-6">
			<h2 className="text-xl font-semibold">{t("Booking")}</h2>
			<p className="text-sm text-gray-500">
			  {t("Choose how clients book appointments.")}
			</p>

			{/* INTERNAL */}
			<label className="flex items-center gap-3">
			  <input
				type="radio"
				name="booking"
				checked={!booking.is_external}
				onChange={() =>
				  setBooking({
					is_external: false,
					bookingLink: "",
				  })
				}
			  />
			  <span>{t("Built-in booking (email-based)")}</span>
			</label>

			{/* EXTERNAL */}
			<label className="flex items-center gap-3">
			  <input
				type="radio"
				name="booking"
				checked={booking.is_external}
				onChange={() =>
				  setBooking({
					is_external: true,
					bookingLink: booking.bookingLink,
				  })
				}
			  />
			  <span>
				{t("External booking link (Vagaro, Fresha, Calendly, etc.)")}
			  </span>
			</label>

			{booking.is_external && (
			  <input
				className="w-full border p-3 rounded-md"
				placeholder="https://your-booking-platform.com"
				value={booking.bookingLink}
				onChange={(e) =>
				  setBooking({
					is_external: true,
					bookingLink: e.target.value,
				  })
				}
			  />
			)}
			
		{/* ---------------- INSTANT QUOTE ---------------- */}
		<div className="space-y-4 border-t pt-8">
		  <div>
			<h2 className="text-xl font-semibold">{t("Instant Quote")}</h2>

			<p className="mt-2 text-sm text-gray-500">
			  {t("Optional. Add an Instant Quote button below Book Now so customers can send a short message asking about price, availability, or service details.")}
			</p>
		  </div>

		  <label className="flex items-center gap-3">
			<input
			  type="checkbox"
			  checked={instantQuote.enabled}
			  onChange={(e) =>
				setInstantQuote({
				  enabled: e.target.checked,
				})
			  }
			/>

			<span>{t("Enable Instant Quote button on my website")}</span>
		  </label>

		  {instantQuote.enabled && (
			<div className="rounded-2xl border bg-amber-50 p-4 text-sm text-amber-900">
			  {t("Instant Quote will appear as a second button below Book Now. Customers can send a short quote request, and it will be emailed to you.")}
			</div>
		  )}
		</div>

		{/* ---------------- HOW YOU GET PAID (pet grooming) ---------------- */}
		{templateId === "pet" && (
		  <div id="pay-methods" className="space-y-4 border-t pt-8">
			<PayMethodsPicker
			  payments={payments}
			  where="setup"
			  error={payError}
			  onChange={(next) => {
				setPayments(next);
				if (payError) setPayError("");
			  }}
			/>
		  </div>
		)}

		{/* ---------------- PET GROOMING ---------------- */}
		{templateId === "pet" && (
		  <div className="space-y-4 border-t pt-8">
			<h2 className="text-xl font-semibold">{t("Pet grooming tools")}</h2>
			<PetGroomingSettings
			  rebookReminder={rebookReminder}
			  onRebookReminderChange={setRebookReminder}
			  petQuote={petQuote}
			  onPetQuoteChange={setPetQuote}
			  clientLanguage={clientLang}
			/>
			<DepositSettings
			  deposit={deposit as CustomerConfig["deposit"]}
			  onChange={(next) => setDeposit(next as typeof deposit)}
			/>
			<AgreementSettings agreement={agreement} onChange={setAgreement} />
			<PetsGroomedSetting
			  value={petsGroomed}
			  onChange={(next) => {
			    setPetsGroomed(next);
			    // One kind: switch off the other kind's services (they can switch them back on).
			    if (next !== "both") {
			      setServices((list) => list.map((s) => ((next === "dogs" ? isCatService(s.name) : isDogService(s.name)) ? { ...s, enabled: false } : s)));
			    }
			  }}
			/>
			<MessagingSettings
			  messaging={messaging}
			  sms={sms}
			  booking={booking as CustomerConfig["booking"]}
			  // New sites aren't on Pro Plus yet: they can still choose; texts start once they upgrade.
			  hasProPlus
			  inSetup
			  ownerPhone={contact.phone?.trim()}
			  onChange={(patch) => {
			    if (patch.messaging) setMessaging(patch.messaging);
			    if (patch.sms) setSms(patch.sms);
			    if (patch.booking) setBooking((b) => ({ ...b, online: (patch.booking as { online?: boolean }).online }));
			  }}
			/>
			<MobileSettings
			  askFresh
			  onWhere={setMobileWhere}
			  mobile={mobile}
			  services={services.filter((s) => s.enabled && s.name.trim()).map((s) => s.name)}
			  onChange={setMobile}
			/>
		  </div>
		)}
			
		  </section>
		)}

{/* SCHEDULE */}
{step === "schedule" && (
  <section className="space-y-6">
    <h2 className="text-xl font-semibold">{t("Weekly schedule")}</h2>
	
	<div className="space-y-2">
  <label
    htmlFor="business-timezone"
    className="block text-sm font-medium text-gray-700"
  >
    {t("Business time zone")}
  </label>

  <input
    id="business-timezone"
    type="text"
    list="business-timezone-options"
    value={timeZone}
    onChange={(e) => setTimeZone(e.target.value)}
    placeholder={t("Example: America/Vancouver")}
    autoComplete="off"
    spellCheck={false}
    aria-describedby="business-timezone-help"
    className="w-full border p-3 rounded-md"
  />

  <datalist id="business-timezone-options">
    {timeZoneOptions.map((zone) => (
      <option key={zone} value={zone} />
    ))}
  </datalist>

  <p id="business-timezone-help" className="text-sm text-gray-500">
    {t("Prefilled from your device. Check that it matches your business location, especially if you are travelling or setting up for someone else.")}
  </p>
</div>

    <p className="text-sm text-gray-500">
      {t("Select the time blocks when you are available. Green means available.")}
    </p>

    <label className="flex items-center gap-3">
      <input
        type="checkbox"
        checked={schedule.enabled}
        onChange={(e) =>
          setSchedule({
            ...schedule,
            enabled: e.target.checked,
          })
        }
      />
      {t("Show schedule page on my website")}
    </label>

    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="text-sm text-gray-600">{t("Start time")}</label>
        <input
          type="time"
          step={1800}
          className="w-full border p-3 rounded-md"
          value={schedule.startHour}
          onChange={(e) =>
            setSchedule({
              ...schedule,
              startHour: e.target.value,
            })
          }
        />
      </div>

      <div>
        <label className="text-sm text-gray-600">{t("End time")}</label>
        <input
          type="time"
          step={1800}
          className="w-full border p-3 rounded-md"
          value={schedule.endHour}
          onChange={(e) =>
            setSchedule({
              ...schedule,
              endHour: e.target.value,
            })
          }
        />
      </div>
    </div>

    <div className="space-y-5">
      {scheduleDays.map((day) => {
        const slots = buildTimeSlots(
          schedule.startHour,
          schedule.endHour
        );

        return (
          <div key={day} className="border rounded-xl p-4 bg-white">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold">{t(day)}</h3>

              <button
                type="button"
                className="text-xs text-indigo-600 font-medium"
                onClick={() =>
                  setSchedule({
                    ...schedule,
                    days: {
                      ...schedule.days,
                      [day]: slots,
                    },
                  })
                }
              >
                {t("Select all")}
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {slots.map((slot) => {
                const selected =
                  schedule.days[day]?.includes(slot);

                return (
                  <button
                    key={`${day}-${slot}`}
                    type="button"
                    onClick={() => toggleTime(day, slot)}
                    className={`rounded-lg border px-3 py-2 text-sm transition ${
                      selected
                        ? "bg-emerald-500 text-white border-emerald-500"
                        : "bg-gray-100 text-gray-700 border-gray-200"
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="mt-3 text-xs text-gray-500"
              onClick={() =>
                setSchedule({
                  ...schedule,
                  days: {
                    ...schedule.days,
                    [day]: [],
                  },
                })
              }
            >
              {t("Clear {day}", { day: t(day) })}
            </button>
          </div>
        );
      })}
    </div>

    {/* Team (pet grooming): solo by default */}
    {askTeam && (
      <div className="space-y-3 rounded-2xl border bg-gray-50 p-4">
        <label htmlFor="team-count" className="block font-medium text-gray-900">
          {t("How many groomers work with you (not counting you)?")}
        </label>
        <select
          id="team-count"
          value={teamNames.length}
          onChange={(e) => {
            const n = Number(e.target.value);
            setTeamNames((prev) => Array.from({ length: n }, (_, i) => prev[i] ?? ""));
          }}
          className="w-full rounded-md border bg-white p-3"
        >
          <option value={0}>{t("None, I work alone")}</option>
          {Array.from({ length: TRIAL_STAFF_SEATS }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        {teamNames.length > 0 && (
          <>
            <p className="text-sm text-gray-600">
              {t("Clients can choose a groomer when they book, and each groomer gets their own calendar. They start with your hours and every service; change that later in the editor (Team tab). Up to {n} groomers are free during your free start.", { n: TRIAL_STAFF_SEATS })}
            </p>
            {teamNames.map((name, i) => (
              <input
                key={i}
                type="text"
                value={name}
                maxLength={60}
                placeholder={t("Groomer {n} name", { n: i + 1 })}
                aria-label={`Groomer ${i + 1} name`}
                onChange={(e) => setTeamNames((prev) => prev.map((x, j) => (j === i ? e.target.value : x)))}
                className="w-full rounded-md border bg-white p-3"
              />
            ))}
          </>
        )}
      </div>
    )}
  </section>
)}

{/* TESTIMONIALS */}
{step === "booking" && (
  <section className="space-y-6 border-t pt-8">
    <h2 className="text-xl font-semibold">{t("Testimonials")}</h2>

    <label className="flex items-center gap-3">
      <input
        type="checkbox"
        checked={testimonials.enabled}
        onChange={(e) =>
          setTestimonials({
            ...testimonials,
            enabled: e.target.checked,
          })
        }
      />
      {t("Show testimonials on my homepage")}
    </label>

    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("Google review link")}
      value={testimonials.googleReviewLink}
      onChange={(e) =>
        setTestimonials({
          ...testimonials,
          googleReviewLink: e.target.value,
        })
      }
    />

    {testimonials.reviews.map((review, index) => (
      <div key={index} className="border rounded-md p-4 space-y-3">
        <input
          className="w-full border p-3 rounded-md"
          placeholder={t("Reviewer name")}
          value={review.name}
          onChange={(e) => {
            const updated = [...testimonials.reviews];
            updated[index].name = e.target.value;
            setTestimonials({ ...testimonials, reviews: updated });
          }}
        />

        <textarea
          className="w-full border p-3 rounded-md"
          rows={3}
          placeholder={t("Review text")}
          value={review.text}
          onChange={(e) => {
            const updated = [...testimonials.reviews];
            updated[index].text = e.target.value;
            setTestimonials({ ...testimonials, reviews: updated });
          }}
        />
      </div>
    ))}
  </section>
)}
{/* CONTACT INFO */}
{step === "booking" && (
  <section className="space-y-6 border-t pt-8">
    <h2 className="text-xl font-semibold">{t("Contact information")}</h2>

<p className="text-sm text-gray-500">
  {t("Optional. City and Province help customers find your website on Google and improve local SEO.")}
</p>
  <p className=" rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
    {rich(t("🌐 **Shown publicly on your website**: the address, phone and email here are visible to anyone. Want a number only for clients' text replies? Use **Your cell for clients' text replies (private)** in Bookings, emails and texts. To keep your street address off the site, tick “Don't show my address”."))}
  </p>

    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("Business address")}
      value={contact.address}
      onChange={(e) =>
        setContact({
          ...contact,
          address: e.target.value,
        })
      }
    />

    <label className="flex items-start gap-2 text-sm text-gray-700">
      <input
        type="checkbox"
        className="mt-1"
        checked={contact.hideAddress}
        onChange={(e) => setContact({ ...contact, hideAddress: e.target.checked })}
      />
      <span>
        {t("Don't show my address or a map on my website")}
        <span className="block text-xs text-gray-500">
          {t("Only your city / area is shown. Good if you work from home or travel to clients.")}
        </span>
      </span>
    </label>
	
	<input
  className="w-full border p-3 rounded-md"
  placeholder={t("City")}
  value={contact.city}
  onChange={(e) =>
    setContact({
      ...contact,
      city: e.target.value,
    })
  }
/>

<input
  className="w-full border p-3 rounded-md"
  placeholder={t("Province / State")}
  value={contact.province}
  onChange={(e) =>
    setContact({
      ...contact,
      province: e.target.value,
    })
  }
/>

<input
  className="w-full border p-3 rounded-md"
  placeholder={t("Country")}
  value={contact.country}
  onChange={(e) =>
    setContact({
      ...contact,
      country: e.target.value,
    })
  }
/>

    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("Contact email")}
      type="email"
      value={contact.email}
      onChange={(e) =>
        setContact({
          ...contact,
          email: e.target.value,
        })
      }
    />

    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("Phone number")}
      value={contact.phone}
      onChange={(e) =>
        setContact({
          ...contact,
          phone: e.target.value,
        })
      }
    />
  </section>
)}

{/* SOCIAL LINKS */}
{step === "booking" && (
  <section className="space-y-6 border-t pt-8">
    <h2 className="text-xl font-semibold">{t("Social media links")}</h2>

    <p className="text-sm text-gray-500">
      {t("Optional. Add your social media links so visitors can follow or contact you.")}
    </p>

    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("Instagram URL")}
      value={socialLinks.instagram}
      onChange={(e) =>
        setSocialLinks({
          ...socialLinks,
          instagram: e.target.value,
        })
      }
    />

    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("TikTok URL")}
      value={socialLinks.tiktok}
      onChange={(e) =>
        setSocialLinks({
          ...socialLinks,
          tiktok: e.target.value,
        })
      }
    />

    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("X / Twitter URL")}
      value={socialLinks.x}
      onChange={(e) =>
        setSocialLinks({
          ...socialLinks,
          x: e.target.value,
        })
      }
    />

    <input
      className="w-full border p-3 rounded-md"
      placeholder={t("LinkedIn URL")}
      value={socialLinks.linkedin}
      onChange={(e) =>
        setSocialLinks({
          ...socialLinks,
          linkedin: e.target.value,
        })
      }
    />
  </section>
)}

      {/* REVIEW */}
		{step === "review" && (
		  <section className="space-y-4">
			<h2 className="text-xl font-semibold">{t("Review")}</h2>

			<p>
			  <strong>{t("Business:")}</strong> {form.businessName}
			</p>

			<p>
			  <strong>{t("Website:")}</strong> {form.subdomain}.simplebookme.com
			</p>

			<p>
			  <strong>{t("Services:")}</strong> {services.filter((s) => s.enabled).length}
			</p>

			<p>
			  <strong>{t("Instant Quote:")}</strong>{" "}
			  {instantQuote.enabled ? t("Enabled") : t("Disabled")}
			</p>
		  </section>
		)}

      {/* NAV */}
      <div className="flex justify-between pt-10">
        {step !== "basic" && (
          <button onClick={prevStep} className="text-gray-600">
            {t("← Back")}
          </button>
        )}

        {step !== "review" ? (
          <button
            onClick={nextStep}
            className={`${accent.bg} text-white px-6 py-3 rounded-md`}
          >
            {t("Next →")}
          </button>
        ) : (
          <button
            onClick={handleCreate}
            className={`${accent.bg} text-white px-6 py-3 rounded-md`}
          >
            {t("Create website")}
          </button>
        )}
      </div>

      {/* Past the first step with an email: save and get a link to finish later */}
      {step !== "basic" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) && (
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={saveForLater}
            disabled={savingDraft}
            className="rounded-md border border-gray-300 bg-white px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
          >
            {savingDraft ? t("Saving…") : t("💾 Save and finish later")}
          </button>
          {draftMessage?.atButton ? (
            <p
              role="status"
              className={`mx-auto mt-3 max-w-md rounded-lg border p-3 text-sm ${
                draftMessage.tone === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-900" : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {t(draftMessage.text)}
            </p>
          ) : (
            <p className="mt-2 text-xs text-gray-500">{t("We'll email you a link to pick up right here.")}</p>
          )}
        </div>
      )}
      </div>
    </OwnerLanguageProvider>
  );
}
