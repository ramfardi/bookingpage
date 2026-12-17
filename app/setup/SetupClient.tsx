"use client";

import { useEffect, useState } from "react";
import { templates } from "@/app/templates";
import { petGrooming } from "@/app/templates/pet/grooming";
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
import MobileSettings from "@/components/pet/MobileSettings";
import OwnerPhotoUpload from "@/components/OwnerPhotoUpload";
import {
  DEFAULT_DURATION_MINUTES,
  DURATION_OPTIONS,
  buildServiceDurations,
  formatDuration,
} from "@/app/lib/bookingSlots";
import {
  DEFAULT_PET_QUOTE,
  DEFAULT_REBOOK_REMINDER,
  type PetQuoteConfig,
  type RebookReminderConfig,
} from "@/app/lib/petGrooming";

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



/* ---------------- TYPES ---------------- */

type ServiceItem = {
  id: string;
  name: string;
  enabled: boolean;
  price?: string;
  durationMinutes?: number; // default 60
};

type Step = "basic" | "content" | "services" | "booking" | "schedule" | "review";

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

  /* ---------------- BOOKING ---------------- */

const [booking, setBooking] = useState<{
  is_external: boolean;
  bookingLink: string;
}>({
  is_external: template.defaultData.booking.is_external,
  bookingLink: template.defaultData.booking.bookingLink ?? "",
});

const [instantQuote, setInstantQuote] = useState({
  enabled: false,
});

// Pet grooming tools (only saved for the "pet" template). On by default.
const [rebookReminder, setRebookReminder] =
  useState<RebookReminderConfig>(DEFAULT_REBOOK_REMINDER);
const [petQuote, setPetQuote] =
  useState<PetQuoteConfig>(DEFAULT_PET_QUOTE);


  const [deposit, setDeposit] = useState(template.defaultData.deposit);

  // Mobile services (pet grooming): off until the owner turns it on.
  const [mobile, setMobile] = useState<NonNullable<CustomerConfig["mobile"]>>({
    enabled: false,
    services: [],
  });

  /* ---------------- RESET ON TEMPLATE CHANGE ---------------- */

useEffect(() => {
  setLanding(template.defaultData.landing);

  setHeroImage(template.defaultData.heroImage);
  setHeroImageWarning("");

  setAbout((prev) => ({
    title: template.defaultData.about.title,
    description: template.defaultData.about.description,
    highlights: template.defaultData.about.highlights ?? [],
    gallery: [],
    ownerPhoto: prev.ownerPhoto,
    ownerName: prev.ownerName,
  }));


    setServices(
      template.defaultData.services.map((s: string) => ({
        id: crypto.randomUUID(),
        name: s,
        enabled: false,
        durationMinutes: templateDurations[s],
      }))
    );

    setBooking(template.defaultData.booking);
    setDeposit(template.defaultData.deposit);
  }, [templateId]);
  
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
      alert("Upload failed");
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
      alert("Logo upload failed");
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
      alert("Please select an image file.");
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
      alert("Hero image upload failed.");
      return;
    }

    const { data } =
      supabaseBrowser.storage
        .from("gallery")
        .getPublicUrl(fileName);

    setHeroImage(data.publicUrl);
  } catch (error) {
    console.error("Hero image upload failed:", error);
    alert("Unable to upload this image.");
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
    alert(
      "Please choose a valid business time zone, such as America/Vancouver."
    );
    return;
  }

  const cleanedSubdomain = sanitizeSubdomain(form.subdomain);
  const cleanedEmail = form.email.trim();

  if (
    cleanedSubdomain.length < 3 ||
    cleanedSubdomain.length > 25
  ) {
    alert("Subdomain must be between 3 and 25 characters.");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
    alert("Please enter a valid email address.");
    return;
  }

  const siteConfig: CustomerConfig = {
    siteId: crypto.randomUUID(),
    templateId,
    // Which landing page the business signed up from; used later for
    // per-industry plans and features.
    ...(industry ? { industry: industry.slug } : {}),

    businessName: form.businessName,
    subdomain: cleanedSubdomain,
	timeZone: cleanedTimeZone,

heroImage,

    landing,
    about,
    branding,
    beforeAfter: [],

    services: services
      .filter((s) => s.enabled)
      .map((s) => s.name),

    pricing: {
      title: "Pricing",
      rows: services
        .filter((s) => s.enabled && s.price)
        .map((s) => ({
          id: crypto.randomUUID(),
          name: s.name,
          price: s.price!,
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
    schedule,
    testimonials,
    contact,
    socialLinks,

    isPaid: false,
    paidAt: new Date().toISOString(),

    email: {
      bookingNotifications: cleanedEmail,
      replyTo: cleanedEmail,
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
      alert(
        "This subdomain is already taken. Please choose another one."
      );
      return;
    }

    console.error("Create-site error:", err);
    alert("Failed to create website. Please try again.");
    return;
  }

const { siteId, editToken } = await res.json();


/*
const activationUrl =
  `${origin}/activate/${siteId}` +
  `?email=${encodeURIComponent(cleanedEmail)}` +
  `&subdomain=${encodeURIComponent(cleanedSubdomain)}`;
*/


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
            {i + 1}. {s}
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
                  Score
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <p className="text-sm font-bold text-gray-900">
                AI site score
              </p>

              <p className="mt-1 text-xs text-gray-500">
                {completedHealthItems.length}/{websiteHealthItems.length} complete
              </p>

              <div className="mt-3 space-y-1 text-[11px] text-gray-500">
                <div className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${accent.bg}`} />
                  <span>Website</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span>This step</span>
                </div>
              </div>
            </div>
          </div>

          {nextHealthSuggestion && (
            <div className="mt-4 rounded-2xl bg-gray-50 p-3">
              <p className="text-xs font-semibold text-gray-700">
                Next improvement
              </p>
              <p className="mt-1 text-xs leading-5 text-gray-500">
                {nextHealthSuggestion.tip}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  function nextStep() {
    setStep(steps[steps.indexOf(step) + 1]);
  }

  function prevStep() {
    setStep(steps[steps.indexOf(step) - 1]);
  }

  /* ---------------- RENDER ---------------- */
if (createdSiteId && createdSubdomain) {
  const privateUrl =
    `${window.location.origin}/site/${createdSiteId}?mode=preview` +
    (createdEditToken ? `&token=${encodeURIComponent(createdEditToken)}` : "");

  const publicUrl =
    `https://${createdSubdomain}.simplebookme.com`;

  return (
    <div className="max-w-2xl mx-auto py-20 px-4 text-center">
      <div className="bg-white rounded-3xl shadow-xl border p-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Your website is ready 🎉
        </h1>

		<p className="mt-4 text-gray-600">
		  Review your website now. We also emailed you the public link,
		  private edit link, and activation link.
		</p>

        <div className="mt-8 text-left">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Private edit link
          </label>

          <div className="flex gap-2">
            <input
              readOnly
              value={privateUrl}
              className="min-w-0 flex-1 border rounded-xl p-3 text-sm bg-gray-50"
            />

            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(privateUrl);
                } catch (error) {
                  console.error("Copy failed:", error);
                  alert("Unable to copy the link.");
                }
              }}
              className="bg-indigo-600 text-white px-4 rounded-xl font-semibold hover:bg-indigo-700 transition"
            >
              Copy
            </button>
          </div>
        </div>

        <div className="mt-6 text-left">
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Public website
          </label>

          <input
            readOnly
            value={publicUrl}
            className="w-full border rounded-xl p-3 text-sm bg-gray-50"
          />
        </div>

<button
  type="button"
  onClick={() => {
    window.location.href = publicUrl;
  }}
  className="mt-6 w-full rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700"
>
  View My Website
</button>

        <p className="mt-6 text-sm text-red-600">
          Do not share the private edit link with customers. Share
          only the public website link.
        </p>

        <div className="mt-8 space-y-3">
{/* TEMPORARILY HIDDEN - ACTIVATION

<button
  type="button"
  onClick={handleActivate}
  disabled={activating}
  className="w-full bg-indigo-600 text-white px-8 py-3 rounded-xl font-semibold hover:bg-indigo-700 transition disabled:cursor-not-allowed disabled:opacity-60"
>
  {activating ? (
    "Opening Secure Checkout..."
  ) : (
    <span className="flex flex-col items-center leading-tight">
      <span>Activate Your Website</span>

      <span className="mt-1 flex items-center gap-2 text-sm">
        <span className="text-white/70 line-through">
          $59.90 USD
        </span>

        <span className="font-bold text-white">
          $19.90 USD
        </span>
      </span>

      <span className="mt-1 text-xs font-medium text-white/80">
        Limited-time launch discount
      </span>
    </span>
  )}
</button>

<p className="text-xs leading-relaxed text-gray-500">
  You can use your website for one week. After that, please activate it
  to keep it online. Unactivated websites may be removed and you may
  lose access to your links.
</p>

*/}
        </div>
      </div>
    </div>
  );
}
  return (
    <>
      <WebsiteHealthScoreCard />

      <div className="lg:hidden mb-6 rounded-2xl border bg-white p-4 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-gray-900">
              AI site score
            </p>
            <p className="text-xs text-gray-500">
              {completedHealthItems.length}/{websiteHealthItems.length} complete
            </p>
          </div>

          <div className="text-right">
            <p className="text-2xl font-bold text-gray-900">
              {websiteHealthScore}
            </p>
            <p className="text-xs text-gray-500">
              This step: {currentStepScore}%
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
            Next: {nextHealthSuggestion.tip}
          </p>
        )}
      </div>

      <div className="max-w-2xl mx-auto py-20 px-4">
      <h1 className="text-3xl font-bold text-center mb-6">
        Set up your booking site
      </h1>

      <StepIndicator />

      {/* BASIC */}
      {step === "basic" && (
        <section className="space-y-6">
          <h2 className="text-xl font-semibold">Basic information</h2>
          <p className="text-gray-500 text-sm">
            This information is used to create your website and receive bookings.
          </p>

          <select
            className="w-full border p-3 rounded-md"
            value={templateId}
            onChange={(e) => setTemplateId(e.target.value as TemplateId)}
          >
            {templateOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>

		<div>
		  <input
			className="w-full border p-3 rounded-md"
			placeholder="Business name"
			value={form.businessName}
			onChange={(e) =>
			  setForm({ ...form, businessName: e.target.value })
			}
		  />

		  <p className="text-xs text-gray-500 mt-1">
			this name will appear on your website and booking pages
		  </p>
		</div>

		<div>
		  <input
			className="w-full border p-3 rounded-md"
			placeholder="Booking email"
			type="email"
			value={form.email}
			onChange={(e) =>
			  setForm({ ...form, email: e.target.value })
			}
		  />

		  <p className="text-xs text-gray-500 mt-1">
			customers booking requests will be sent to this email
		  </p>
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
		  Will be live at: {form.subdomain || "yourbusiness"}.simplebookme.com
		  <br />
		  Only letters (a-z), numbers (0-9), and hyphens (-) are allowed. No spaces or special characters.
		</p>
          </div>
        </section>
      )}

      {/* CONTENT */}
      {step === "content" && (
<section className="space-y-8">
  <h2 className="text-xl font-semibold">Hero & About</h2>
  <p className="text-sm text-gray-500">
    This content appears on your homepage and About page.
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
            setLanding(template.defaultData.landing);
          }
        }}
      />
      Use default hero text
    </label>

    {Object.entries(landing).map(([key, value]) => (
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
  </div>

{/* ---------------- HERO IMAGE ---------------- */}
<div className="space-y-4 border-t pt-6">

  <div>
    <h3 className="text-lg font-semibold text-gray-900">
      Homepage photo
    </h3>

    <p className="mt-1 text-sm text-gray-500">
      Use the template photo or upload your own business photo.
      Landscape photos work best.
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
      Upload your own photo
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
      Recommended: landscape image at least 1200px wide.
      Large images are optimized automatically.
    </p>
  </div>

  {heroImageWarning && (
    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
      <p className="text-sm text-amber-800">
        {heroImageWarning}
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
      Use template photo instead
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
              gallery: [],
              ownerPhoto: prev.ownerPhoto,
              ownerName: prev.ownerName,
            }));
          }
        }}
      />
      Use default About content
    </label>

    <input
      className="w-full border p-3 rounded-md"
      placeholder="About title"
      disabled={useDefaultAbout}
      value={about.title}
      onChange={(e) =>
        setAbout({ ...about, title: e.target.value })
      }
    />

    <textarea
      className="w-full border p-3 rounded-md"
      rows={4}
      placeholder="About description"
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
    Bullet points
  </label>

  {about.highlights.map((highlight, index) => (
    <div key={index} className="flex gap-2">
      <input
        className="flex-1 border p-3 rounded-md"
        placeholder="Example: 10+ years experience"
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
        Remove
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
    + Add bullet point
  </button>
</div>
  </div>

{/* ---------------- LOGO ---------------- */}
<div className="space-y-4 border-t pt-6">
  <h3 className="text-lg font-semibold">Branding</h3>

  <p className="text-sm text-gray-500">
    Optional. Add a logo and service area to make the website feel personalized.
  </p>

  <div>
    <label className="block text-sm font-medium text-gray-700 mb-2">
      Business logo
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
      placeholder="Serving city, e.g. North Vancouver"
      value={branding.servingCity}
      onChange={(e) =>
        setBranding({
          ...branding,
          servingCity: e.target.value,
        })
      }
    />

    <p className="text-xs text-gray-500 mt-1">
      This can appear above the homepage title, for example: Serving North Vancouver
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
    Show logo above homepage title
  </label>
</div>


{/* ---------------- GALLERY ---------------- */}
<div className="space-y-5 border-t pt-6">
  <div>
    <h3 className="text-lg font-semibold text-gray-900">
      Sample work gallery
    </h3>

    <p className="mt-2 text-sm leading-6 text-gray-500">
      Upload photos or short clips showing your work, portfolio,
      completed projects, business space, or services.
    </p>

    <p className="mt-2 text-xs leading-5 text-gray-400">
      File type, file size, and maximum gallery limits are applied
      automatically.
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
</div>
</section>
)}

      {/* SERVICES */}
	{step === "services" && (
	  <section className="space-y-6">
		<h2 className="text-xl font-semibold">Services & Pricing</h2>
		<p className="text-gray-500 text-sm">
		  Select services you offer, enter prices and how long each takes.
		  Booked appointments block that much time on your calendar.
		</p>

		{services.map((s) => (
		  <div
			key={s.id}
			className="flex flex-wrap gap-3 items-center border p-3 rounded-md"
		  >
			{/* Enable / Disable */}
			<input
			  type="checkbox"
			  checked={s.enabled}
			  onChange={() =>
				setServices((prev) =>
				  prev.map((x) =>
					x.id === s.id ? { ...x, enabled: !x.enabled } : x
				  )
				)
			  }
			/>

			{/* Service name */}
			<input
			  className="flex-1 font-medium"
			  value={s.name}
			  onChange={(e) =>
				setServices((prev) =>
				  prev.map((x) =>
					x.id === s.id ? { ...x, name: e.target.value } : x
				  )
				)
			  }
			/>

			{/* Price */}
			{s.enabled && (
			  <input
				className="w-28 border p-2 rounded-md"
				placeholder="Price"
				value={s.price ?? ""}
				onChange={(e) =>
				  setServices((prev) =>
					prev.map((x) =>
					  x.id === s.id
						? { ...x, price: e.target.value }
						: x
					)
				  )
				}
			  />
			)}

			{/* Duration: blocks this much time when booked */}
			{s.enabled && (
			  <select
				aria-label={`${s.name} duration`}
				className="w-36 border p-2 rounded-md text-sm"
				value={s.durationMinutes ?? DEFAULT_DURATION_MINUTES}
				onChange={(e) =>
				  setServices((prev) =>
					prev.map((x) =>
					  x.id === s.id
						? { ...x, durationMinutes: Number(e.target.value) }
						: x
					)
				  )
				}
			  >
				{DURATION_OPTIONS.map((m) => (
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
			  className="ml-1 text-red-500 text-lg font-semibold px-2 py-1"
			  onClick={(e) => {
				e.preventDefault();
				e.stopPropagation(); // ✅ critical for mobile
				setServices((prev) =>
				  prev.filter((x) => x.id !== s.id)
				);
			  }}
			>
			  ×
			</button>
		  </div>
		))}

		{/* Add service */}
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
		  + Add service
		</button>
	  </section>
	)}



		{/* ---------------- STEP: BOOKING ---------------- */}
		{step === "booking" && (
		  <section className="space-y-6">
			<h2 className="text-xl font-semibold">Booking</h2>
			<p className="text-sm text-gray-500">
			  Choose how clients book appointments.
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
			  <span>Built-in booking (email-based)</span>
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
				External booking link (Vagaro, Fresha, Calendly, etc.)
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
			<h2 className="text-xl font-semibold">Instant Quote</h2>

			<p className="mt-2 text-sm text-gray-500">
			  Optional. Add an Instant Quote button below Book Now so customers can
			  send a short message asking about price, availability, or service details.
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

			<span>Enable Instant Quote button on my website</span>
		  </label>

		  {instantQuote.enabled && (
			<div className="rounded-2xl border bg-amber-50 p-4 text-sm text-amber-900">
			  Instant Quote will appear as a second button below Book Now.
			  Customers can send a short quote request, and it will be emailed to you.
			</div>
		  )}
		</div>

		{/* ---------------- PET GROOMING ---------------- */}
		{templateId === "pet" && (
		  <div className="space-y-4 border-t pt-8">
			<h2 className="text-xl font-semibold">Pet grooming tools</h2>
			<PetGroomingSettings
			  rebookReminder={rebookReminder}
			  onRebookReminderChange={setRebookReminder}
			  petQuote={petQuote}
			  onPetQuoteChange={setPetQuote}
			/>
			<DepositSettings
			  deposit={deposit as CustomerConfig["deposit"]}
			  onChange={(next) => setDeposit(next as typeof deposit)}
			/>
			<MobileSettings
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
    <h2 className="text-xl font-semibold">Weekly schedule</h2>
	
	<div className="space-y-2">
  <label
    htmlFor="business-timezone"
    className="block text-sm font-medium text-gray-700"
  >
    Business time zone
  </label>

  <input
    id="business-timezone"
    type="text"
    list="business-timezone-options"
    value={timeZone}
    onChange={(e) => setTimeZone(e.target.value)}
    placeholder="Example: America/Vancouver"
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
    Prefilled from your device. Check that it matches your business
    location, especially if you are travelling or setting up for someone else.
  </p>
</div>

    <p className="text-sm text-gray-500">
      Select the time blocks when you are available. Green means available.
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
      Show schedule page on my website
    </label>

    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="text-sm text-gray-600">Start time</label>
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
        <label className="text-sm text-gray-600">End time</label>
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
              <h3 className="font-semibold">{day}</h3>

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
                Select all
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
              Clear {day}
            </button>
          </div>
        );
      })}
    </div>
  </section>
)}

{/* TESTIMONIALS */}
{step === "booking" && (
  <section className="space-y-6 border-t pt-8">
    <h2 className="text-xl font-semibold">Testimonials</h2>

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
      Show testimonials on my homepage
    </label>

    <input
      className="w-full border p-3 rounded-md"
      placeholder="Google review link"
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
          placeholder="Reviewer name"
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
          placeholder="Review text"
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
    <h2 className="text-xl font-semibold">Contact information</h2>

<p className="text-sm text-gray-500">
  Optional. City and Province help customers find your website on Google and improve local SEO.
</p>

    <input
      className="w-full border p-3 rounded-md"
      placeholder="Business address"
      value={contact.address}
      onChange={(e) =>
        setContact({
          ...contact,
          address: e.target.value,
        })
      }
    />
	
	<input
  className="w-full border p-3 rounded-md"
  placeholder="City"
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
  placeholder="Province / State"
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
  placeholder="Country"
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
      placeholder="Contact email"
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
      placeholder="Phone number"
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
    <h2 className="text-xl font-semibold">Social media links</h2>

    <p className="text-sm text-gray-500">
      Optional. Add your social media links so visitors can follow or contact you.
    </p>

    <input
      className="w-full border p-3 rounded-md"
      placeholder="Instagram URL"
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
      placeholder="TikTok URL"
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
      placeholder="X / Twitter URL"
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
      placeholder="LinkedIn URL"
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
			<h2 className="text-xl font-semibold">Review</h2>

			<p>
			  <strong>Business:</strong> {form.businessName}
			</p>

			<p>
			  <strong>Website:</strong> {form.subdomain}.simplebookme.com
			</p>

			<p>
			  <strong>Services:</strong> {services.filter((s) => s.enabled).length}
			</p>

			<p>
			  <strong>Instant Quote:</strong>{" "}
			  {instantQuote.enabled ? "Enabled" : "Disabled"}
			</p>
		  </section>
		)}

      {/* NAV */}
      <div className="flex justify-between pt-10">
        {step !== "basic" && (
          <button onClick={prevStep} className="text-gray-600">
            ← Back
          </button>
        )}

        {step !== "review" ? (
          <button
            onClick={nextStep}
            className={`${accent.bg} text-white px-6 py-3 rounded-md`}
          >
            Next →
          </button>
        ) : (
          <button
            onClick={handleCreate}
            className={`${accent.bg} text-white px-6 py-3 rounded-md`}
          >
            Create website
          </button>
        )}
      </div>
      </div>
    </>
  );
}
