"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import HomePage from "@/components/HomePage";
import { templates } from "@/app/templates";
import type { CustomerConfig, ScheduleDay } from "@/app/lib/customerConfig";
import { supabaseBrowser } from "@/app/lib/supabase-browser";
import imageCompression from "browser-image-compression";
import { generateSeo } from "@/app/lib/generateSeo";
import GalleryUploader from "@/components/GalleryUploader";
import { MAX_GALLERY_FILES } from "@/app/lib/galleryLimits";
import PetGroomingSettings from "@/components/pet/PetGroomingSettings";
import MessagingSettings from "@/components/pet/MessagingSettings";
import EditLinkExpired from "@/components/EditLinkExpired";
import ClientsPanel from "@/components/pet/ClientsPanel";
import DepositSettings from "@/components/pet/DepositSettings";
import MobileSettings from "@/components/pet/MobileSettings";
import TimeZoneSelect from "@/components/TimeZoneSelect";
import ShopSettings from "@/components/pet/ShopSettings";
import RoutePanel from "@/components/pet/RoutePanel";
import OwnerPhotoUpload from "@/components/OwnerPhotoUpload";
import AgreementSettings from "@/components/pet/AgreementSettings";
import PaymentSettings from "@/components/pet/PaymentSettings";
import UpcomingPanel from "@/components/pet/UpcomingPanel";
import BillingPanel from "@/components/billing/BillingPanel";
import PlanBanner from "@/components/billing/PlanBanner";
import { activeDeposit } from "@/app/lib/deposit";
import { servicePrice, parsePrice, salePriceText, SALE_OPTIONS, currencySymbol, applySiteCurrency, siteCurrencyCode } from "@/app/lib/servicePrice";
import { ARAB_CURRENCIES } from "@/app/lib/petGrooming";
import { isBuiltInServiceIcon } from "@/app/lib/serviceCombo";
import {
  DEFAULT_DURATION_MINUTES,
  DURATION_OPTIONS,
  buildServiceDurations,
  formatDuration,
  getServiceDuration,
} from "@/app/lib/bookingSlots";
import { AMENITIES, AMENITY_GROUPS, amenityIds } from "@/app/lib/petAmenities";
import ServiceRulesSettings from "@/components/pet/ServiceRulesSettings";
import { MAX_FAQ } from "@/components/pet/FaqSection";
import DayPlanSettings from "@/components/pet/DayPlanSettings";
import TeamSettings from "@/components/pet/TeamSettings";
import { defaultShop } from "@/app/lib/shopDefaults";
import OwnerVerify from "@/components/pet/OwnerVerify";
import AccountSettings from "@/components/AccountSettings";
import { staffOffered, visibleMembers, withGroomerLabel } from "@/app/lib/staff";
import PayMethodsPicker from "@/components/pet/PayMethodsPicker";
import MarketingPanel from "@/components/pet/MarketingPanel";
import EarningsPanel from "@/components/pet/EarningsPanel";
import PetsGroomedSetting from "@/components/pet/PetsGroomedSetting";
import { onlySpecies } from "@/app/lib/petKinds";
import TextsPanel from "@/components/pet/TextsPanel";
import { MessagingProvider } from "@/components/pet/MessagingContext";
import { CLIENT_LANGUAGES, LANGUAGE_INFO, clientLanguage, langDir, type ClientLanguage } from "@/app/lib/i18n";
import { businessInCanada } from "@/app/lib/canada";
import { callingCodeFor } from "@/app/lib/phone";
import { serviceNames } from "@/app/lib/serviceCombo";
import { OWNER_LANGUAGES, OWNER_LANGUAGE_NAMES, ownerLanguage, ownerT, ownerText, type OwnerLanguage } from "@/app/lib/i18n/owner";
import { OwnerLanguageProvider, rich, useOwnerLanguage } from "@/components/OwnerLanguage";


export default function SitePage({
  params,
}: {
  params: Promise<{ siteId: string }>;
}) {
  const pathname = usePathname();
  const isEditor = pathname.startsWith("/site/");

  const [siteId, setSiteId] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerConfig | null>(null);
  // The groomer's own language (app/lib/i18n/owner.ts), chosen in setup or under Branding.
  const lang = ownerLanguage(customer);
  const tr = ownerT(lang);
  // Browser tab: the business name instead of the site's default title.
  const tabName = customer?.businessName?.trim();
  useEffect(() => {
    if (tabName) document.title = `${tabName} · Editor | SimpleBookMe`;
  }, [tabName]);

  // Secret part of the edit link (?token=...). The site ID is public;
  // loading the full site and saving both need this token.
  const [editToken, setEditToken] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [clientsEmail, setClientsEmail] = useState<string | null>(null);
  const [routeOpen, setRouteOpen] = useState(false);
  const [routeOptimizing, setRouteOptimizing] = useState(false); // opened from "Optimize my route"
  const [upcomingOpen, setUpcomingOpen] = useState(false);
  // "📅 Book client": Upcoming opened on the booking form (also from the ?book=1 home-screen shortcut).
  const [bookMode, setBookMode] = useState(false);
  const [earningsOpen, setEarningsOpen] = useState(false); // 💰 Earnings (Pro)
  const [billingOpen, setBillingOpen] = useState(false);
  // Phones: the editor and the live preview take turns on screen.
  const [mobilePreview, setMobilePreview] = useState(false);
  const [billingRefresh, setBillingRefresh] = useState(0);
  const [clientsOpen, setClientsOpen] = useState(false);
  const [textsOpen, setTextsOpen] = useState(false);
  const [marketingOpen, setMarketingOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [heroImageWarning, setHeroImageWarning] = useState("");
  
  const [beforeImage, setBeforeImage] = useState<string | null>(null);

	const [afterImage, setAfterImage] = useState<string | null>(null);

	// Before + after picked: the slider goes straight into the gallery.
	const [sliderAdded, setSliderAdded] = useState(false);
	useEffect(() => {
	  if (!beforeImage || !afterImage || beforeImage === afterImage) return;
	  setCustomer((prev) => {
	    if (!prev) return prev;
	    const sliders = prev.beforeAfter || [];
	    if (sliders.some((s) => s.beforeImage === beforeImage && s.afterImage === afterImage)) return prev;
	    return {
	      ...prev,
	      beforeAfter: [...sliders, { id: crypto.randomUUID(), type: "slider", beforeImage, afterImage }],
	    };
	  });
	  setBeforeImage(null);
	  setAfterImage(null);
	  setSliderAdded(true);
	  // eslint-disable-next-line react-hooks/exhaustive-deps
	}, [beforeImage, afterImage]);
	
	const [scheduleOpen, setScheduleOpen] = useState(false);

	/* ---------------- TABS, SEARCH, SAVE STATE ---------------- */
	const [tab, setTabState] = useState<EditorTab>("branding");
	// Phones: the section list ("Edit your website") or one section full screen.
	const [mobileSection, setMobileSection] = useState(false);
	// "Confirm it's you" (emailed code) before a protected change, then retried.
	const [verifyNeeded, setVerifyNeeded] = useState<{ why: string; retry: () => void } | null>(null);
	const saveRef = useRef<(() => Promise<void>) | null>(null);
	const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [matches, setMatches] = useState<Set<string> | null>(null);
	const [toast, setToast] = useState<Toast | null>(null);
	const [savedSnapshot, setSavedSnapshot] = useState<string | null>(null);
	const editorRef = useRef<HTMLElement | null>(null);

	const notify = useCallback((text: string, tone: Toast["tone"] = "success") => {
	  setToast({ text, tone, id: Date.now() });
	}, []);
	useEffect(() => {
	  if (!toast) return;
	  const timer = setTimeout(() => setToast(null), toast.tone === "error" ? 7000 : 3500);
	  return () => clearTimeout(timer);
	}, [toast]);

	const setTab = useCallback(
	  (next: EditorTab) => {
	    setTabState(next);
	    setQuery("");
	    setMobileSection(true);
	    if (next === "schedule") setScheduleOpen(true);
	    editorRef.current?.scrollTo({ top: 0 });
	    try {
	      if (siteId) sessionStorage.setItem(`sbm_editor_tab:${siteId}`, next);
	    } catch {
	      // storage blocked
	    }
	  },
	  [siteId]
	);
	// Back on the tab you were using (this browser tab).
	useEffect(() => {
	  if (!siteId) return;
	  try {
	    const saved = sessionStorage.getItem(`sbm_editor_tab:${siteId}`) as EditorTab | null;
	    if (saved && EDITOR_TABS.some((t) => t.id === saved)) {
	      setTabState(saved);
	      if (saved === "schedule") setScheduleOpen(true);
	    }
	  } catch {
	    // storage blocked
	  }
	}, [siteId]);

	// What was last saved, to show "unsaved changes".
	useEffect(() => {
	  if (customer && savedSnapshot === null) setSavedSnapshot(JSON.stringify(customer));
	}, [customer, savedSnapshot]);
	const dirty = Boolean(customer && savedSnapshot !== null && JSON.stringify(customer) !== savedSnapshot);
	useEffect(() => {
	  if (!dirty) return;
	  const warn = (e: BeforeUnloadEvent) => {
	    e.preventDefault();
	    e.returnValue = "";
	  };
	  window.addEventListener("beforeunload", warn);
	  return () => window.removeEventListener("beforeunload", warn);
	}, [dirty]);

	// Search: sections whose labels, text, placeholders or keywords match every word.
	useEffect(() => {
	  // Accents don't matter ("depot" finds "dépôt").
	  const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
	  const words = fold(query.trim()).split(/\s+/).filter(Boolean);
	  if (!words.length) {
	    setMatches(null);
	    return;
	  }
	  const found = new Set<string>();
	  editorRef.current?.querySelectorAll<HTMLElement>("[data-block]").forEach((el) => {
	    const placeholders = Array.from(el.querySelectorAll<HTMLInputElement>("input, textarea"))
	      .map((i) => i.placeholder)
	      .join(" ");
	    const hay = fold(`${el.dataset.keywords ?? ""} ${el.textContent ?? ""} ${placeholders}`);
	    if (words.every((w) => hay.includes(w))) found.add(el.dataset.block!);
	  });
	  if (found.has("schedule")) setScheduleOpen(true);
	  setMatches(found);
	}, [query]);
	
  /* ---------------- RESOLVE PARAMS ---------------- */
  useEffect(() => {
    async function resolveParams() {
      const resolved = await params;
      setSiteId(resolved.siteId);
    }
    resolveParams();
  }, [params]);

  /* ---------------- LOAD SITE DATA ---------------- */
  useEffect(() => {
    if (!siteId) return;

    async function load() {
      // Token from the edit link, or remembered from an earlier visit in
      // this browser (so preview pages can link back here).
      const storageKey = `sbm_edit_token:${siteId}`;
      const fromUrl = new URLSearchParams(window.location.search).get("token");
      let stored: string | null = null;
      try {
        stored = window.localStorage.getItem(storageKey);
      } catch {
        // storage blocked
      }
      const token = fromUrl || stored;

      if (!token) {
        setLocked(true);
        return;
      }

      const res = await fetch(`/api/site/${siteId}`, {
        headers: { "x-edit-token": token },
        cache: "no-store",
      });

      if (!res.ok) {
        try {
          window.localStorage.removeItem(storageKey);
        } catch {
          // storage blocked
        }
        setLocked(true);
        return;
      }

      try {
        window.localStorage.setItem(storageKey, token);
      } catch {
        // storage blocked
      }

      setEditToken(token);
      setCustomer(await res.json());
    }

    load();
  }, [siteId]);

  /* ---------------- NORMALIZE PRICING ---------------- */
  const normalizedItems =
    customer?.pricing?.items?.length
      ? customer.pricing.items
      : customer?.pricing?.rows?.length
      ? customer.pricing.rows.map((row: any) => ({
          label: row?.name || "",
          description: row?.includes || "",
          price: row?.price || "",
          durationMinutes: row?.durationMinutes,
        }))
      : customer?.services?.length
      ? customer.services.map((service: string) => ({
          label: service,
          description: "",
          price: "",
        }))
      : [];

  /* ---------------- ENSURE ITEMS EXIST ---------------- */
  useEffect(() => {
    if (!customer) return;

    if (customer.pricing?.items?.length) return;

    if (normalizedItems.length === 0) return;

    setCustomer((prev) => ({
      ...prev!,
      pricing: {
        ...prev!.pricing,
        items: normalizedItems,
      },
    }));
    // Not an edit by the owner: take a new "saved" snapshot.
    setSavedSnapshot(null);
  }, [customer]);

  /* Home-screen shortcut (?book=1): open straight on "📅 Book a client". Once. */
  const bookShortcutDone = useRef(false);
  useEffect(() => {
    if (bookShortcutDone.current || !customer || !editToken || customer.templateId !== "pet") return;
    if (new URLSearchParams(window.location.search).get("book") !== "1") return;
    bookShortcutDone.current = true;
    const pro = !customer.entitlements || customer.entitlements.tier === "pro";
    if (!pro) return;
    setBookMode(true);
    setUpcomingOpen(true);
  }, [customer, editToken]);

  /* Year-end email link (?open=earnings): open straight on 💰 Earnings (Pro). Once. */
  const earningsLinkDone = useRef(false);
  useEffect(() => {
    if (earningsLinkDone.current || !customer || !editToken || customer.templateId !== "pet") return;
    if (new URLSearchParams(window.location.search).get("open") !== "earnings") return;
    earningsLinkDone.current = true;
    if (!customer.entitlements || customer.entitlements.tier === "pro") setEarningsOpen(true);
  }, [customer, editToken]);

  if (locked && siteId) {
    return <EditLinkExpired siteId={siteId} />;
  }

  if (!customer) {
    return <div className="p-10">{tr("Loading editor…")}</div>;
  }

  /* ---------------- SAVE ---------------- */
  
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
      notify(tr("Upload failed. Please try again."), "error");
      return;
    }

    const { data } = supabaseBrowser.storage
      .from("gallery")
      .getPublicUrl(fileName);

    setCustomer((prev) => ({
      ...prev!,
      about: {
        ...prev!.about,
        gallery: [
          ...(prev!.about.gallery || []),
          data.publicUrl,
        ],
      },
    }));
  } finally {
    setUploading(false);
  }
}

/* Pro: a small photo for one service card (Services page). */
async function uploadServiceImage(file: File, index: number) {
  try {
    setUploading(true);

    const ext = file.name.split(".").pop();
    const fileName = `services/${crypto.randomUUID()}.${ext}`;

    const compressed = await imageCompression(file, {
      maxSizeMB: 0.2,
      maxWidthOrHeight: 400,
    });

    const { error } = await supabaseBrowser.storage
      .from("gallery")
      .upload(fileName, compressed);

    if (error) {
      console.error(error);
      notify("Photo upload failed. Please try again.", "error");
      return;
    }

    const { data } = supabaseBrowser.storage
      .from("gallery")
      .getPublicUrl(fileName);

    setCustomer((prev) => {
      const items: any[] = [...(prev!.pricing?.items ?? [])];
      if (!items[index]) return prev;
      items[index] = { ...items[index], imageUrl: data.publicUrl };
      return { ...prev!, pricing: { ...prev!.pricing, items } };
    });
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
      notify("Logo upload failed. Please try again.", "error");
      return;
    }

    const { data } = supabaseBrowser.storage
      .from("gallery")
      .getPublicUrl(fileName);

    setCustomer((prev) => ({
      ...prev!,
      branding: {
        ...(prev!.branding || {}),
        logoUrl: data.publicUrl,
        showLogoInHero: prev!.branding?.showLogoInHero ?? true,
        servingCity: prev!.branding?.servingCity || "",
      },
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
      notify("Please select an image file.", "error");
      return;
    }

    // Check original image dimensions
    const objectUrl = URL.createObjectURL(file);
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

        URL.revokeObjectURL(objectUrl);
      };

      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Unable to read image."));
      };

      image.src = objectUrl;
    });

    if (dimensions.width < 1200) {
      setHeroImageWarning(
        "This photo may look slightly blurry on large screens. For best results, use an image at least 1200px wide."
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
      notify("Hero image upload failed. Please try again.", "error");
      return;
    }

    const { data } =
      supabaseBrowser.storage
        .from("gallery")
        .getPublicUrl(fileName);

    setCustomer((prev) => {
      if (!prev) return prev;

      return {
        ...prev,
        heroImage: data.publicUrl,
      };
    });
  } catch (error) {
    console.error("Hero image upload failed:", error);
    notify("Unable to upload this image.", "error");
  } finally {
    setUploading(false);
  }
}

function isGalleryVideo(url: string) {
  return /\.(mp4|webm)(?:\?.*)?$/i.test(url);
}

function handleGalleryChange(nextGallery: string[]) {
  if (!customer) {
    return;
  }

  const previousGallery = customer.about?.gallery ?? [];

  const removedUrls = previousGallery.filter(
    (url) => !nextGallery.includes(url)
  );

  if (beforeImage && removedUrls.includes(beforeImage)) {
    setBeforeImage(null);
  }

  if (afterImage && removedUrls.includes(afterImage)) {
    setAfterImage(null);
  }

  setCustomer((previous) => {
    if (!previous) {
      return previous;
    }

    const remainingSliders = (
      previous.beforeAfter ?? []
    ).filter(
      (slider) =>
        nextGallery.includes(slider.beforeImage) &&
        nextGallery.includes(slider.afterImage)
    );

    return {
      ...previous,

      about: {
        ...previous.about,
        gallery: nextGallery,
      },

      beforeAfter: remainingSliders,
    };
  });
}
  
saveRef.current = saveChanges;
async function saveChanges() {
  if (!siteId || !customer) {
    return;
  }

  // The business name appears everywhere: never save it empty.
  if (!customer.businessName?.trim()) {
    alert(tr("Please add your business name (Branding) before saving."));
    return;
  }
  
  const cleanedTimeZone = customer.timeZone?.trim() ?? "";

// Allow older sites without a timezone to save unrelated edits.
// Validate any timezone that has been entered.
if (cleanedTimeZone) {
  try {
    new Intl.DateTimeFormat("en-US", {
      timeZone: cleanedTimeZone,
    }).format();
  } catch {
    notify("Please enter a valid business time zone, such as America/Vancouver.", "error");
    setTab("schedule");
    return;
  }
}

  const gallery = customer.about.gallery || [];

  if (gallery.length > MAX_GALLERY_FILES) {
    notify(tr("A website can have a maximum of {n} gallery files.", { n: MAX_GALLERY_FILES }), "error");
    setTab("gallery");
    return;
  }

  setSaving(true);

  const cleanedItems = normalizedItems.filter(
    (item: any) => item.label?.trim()
  );

  // Photo descriptions: only for photos still in the gallery.
  const captionsKept = Object.fromEntries(
    Object.entries(customer.about.galleryCaptions || {}).filter(
      ([url, text]) => gallery.includes(url) && String(text).trim()
    ).map(([url, text]) => [url, String(text).trim().slice(0, 200)])
  );

  const updatedCustomer = {
    ...customer,
    // Shop: keep products with a name; links must be https.
    ...(customer.shop
      ? {
          shop: {
            ...customer.shop,
            title: customer.shop.title?.trim() || undefined,
            intro: customer.shop.intro?.trim() || undefined,
            items: customer.shop.items
              .filter((i) => i.name.trim())
              .map((i) => ({
                ...i,
                name: i.name.trim().slice(0, 80),
                price: i.price.trim().slice(0, 30),
                description: i.description?.trim().slice(0, 300) || undefined,
                buyUrl: (i.buyUrl?.trim() ?? "").toLowerCase().startsWith("https://") ? i.buyUrl!.trim() : undefined,
                discountPercent: Number(i.discountPercent) > 0 ? Number(i.discountPercent) : undefined,
                // Only services that still exist.
                suggestFor: (i.suggestFor ?? []).filter((n) => cleanedItems.some((s: { label?: string }) => s.label === n)),
              })),
          },
        }
      : {}),
    about: { ...customer.about, galleryCaptions: captionsKept },
	timeZone: cleanedTimeZone || undefined,

    services: cleanedItems.map((item: any) => item.label),

    pricing: {
      ...customer.pricing,
      title: customer.pricing?.title || "Pricing",

      items: cleanedItems.map((item: any) => {
        // Packages keep the services they bundle (those still on the list).
        const includes = Array.isArray(item.includes)
          ? item.includes.filter((name: string) =>
              cleanedItems.some((other: any) => !Array.isArray(other.includes) && other.label === name)
            )
          : null;
        return {
          label: item.label,
          description: item.description || "",
          price: item.price || "",
          durationMinutes: item.durationMinutes ?? DEFAULT_DURATION_MINUTES,
          ...(includes?.length ? { includes } : {}),
          ...(item.imageUrl ? { imageUrl: item.imageUrl } : {}),
          ...(Number(item.discountPercent) > 0 ? { discountPercent: Number(item.discountPercent) } : {}),
          // Offered with one groomer only (kept while that groomer is on the team).
          ...(item.onlyStaffId && (customer.staff?.members ?? []).some((m) => m.id === item.onlyStaffId) ? { onlyStaffId: item.onlyStaffId } : {}),
        };
      }),

      rows: cleanedItems.map((item: any) => ({
        id: crypto.randomUUID(),
        name: item.label,
        price: item.price || "",
        includes: item.description || "",
        durationMinutes: item.durationMinutes ?? DEFAULT_DURATION_MINUTES,
      })),
    },

    // How long each service takes, so booked time is blocked correctly.
    serviceDurations: buildServiceDurations(
      cleanedItems.map((item: any) => ({
        name: item.label,
        durationMinutes: item.durationMinutes ?? DEFAULT_DURATION_MINUTES,
      }))
    ),
  };
  
  updatedCustomer.seo = generateSeo(updatedCustomer);

  const res = await fetch(`/api/site/${siteId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      "x-edit-token": editToken ?? "",
    },
    body: JSON.stringify({
      data: updatedCustomer,
    }),
  });

  setSaving(false);

  if (res.status === 401) {
    // Where bookings, texts, calls or payments go: confirm with the emailed code, then save again.
    const json = await res.clone().json().catch(() => null);
    if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
      setVerifyNeeded({ why: lang === "en" ? json.error || "This change needs a quick check that it's you." : tr("This change needs a quick check that it's you."), retry: () => saveRef.current?.() });
      return;
    }
    notify("Your edit link is out of date. Request a new one to keep editing.", "error");
    setLocked(true);
    return;
  }

  if (!res.ok) {
    const text = await res.text();
    console.error("Save failed:", text);
    notify("Couldn't save your changes. Please try again.", "error");
    return;
  }

  setCustomer(updatedCustomer);
  setSavedSnapshot(JSON.stringify(updatedCustomer));
  notify("Changes saved. Your website is updated.");
}



function handleImageDragStart(
  e: React.DragEvent,
  imageUrl: string
) {
  e.dataTransfer.setData("imageUrl", imageUrl);
}

function handleBeforeAfterDrop(
  e: React.DragEvent,
  type: "before" | "after"
) {
  e.preventDefault();

  const imageUrl = e.dataTransfer.getData("imageUrl");

  if (!imageUrl) return;

  if (type === "before") setBeforeImage(imageUrl);

  if (type === "after") setAfterImage(imageUrl);
}



// Pet grooming plan: Clients, Route, Upcoming and mobile are Pro (the APIs check too).
const hasPro = !customer.entitlements || customer.entitlements.tier === "pro";

// A section shows when its tab is open, or when it matches the search.
const shown = (tabId: EditorTab, blockId: string) => (matches ? matches.has(blockId) : tab === tabId);

const galleryImages = (
  customer.about.gallery || []
).filter((url) => !isGalleryVideo(url));

  return (
    <OwnerLanguageProvider lang={lang}>
    <div className={`flex h-[calc(100dvh-4rem)] ${isEditor && !mobilePreview ? "editor-phone-editing" : ""}`}>
      {/* Fits the screen under the site's top bar (layout pt-16), so the editor
          header and save bar stay in view while the settings scroll. */}
      <MessagingProvider value={{ lang: clientLanguage(customer), whatsapp: customer.contact?.whatsapp === true, callingCode: callingCodeFor(customer.timeZone) }}>
      {clientsOpen && siteId && editToken && (
        <ClientsPanel
          siteId={siteId}
          editToken={editToken}
          onlySpecies={onlySpecies(customer)}
          timeZone={customer.timeZone?.trim() || undefined}
          depositEnabled={Boolean(activeDeposit(customer))}
          initialEmail={clientsEmail}
          rebookWeeks={customer.rebookReminder?.weeks ?? 6}
          businessName={customer.businessName}
          currency={currencySymbol(customer)}
          onClose={() => {
            setClientsOpen(false);
            setClientsEmail(null);
          }}
        />
      )}

      {textsOpen && siteId && editToken && (
        <TextsPanel siteId={siteId} editToken={editToken} onClose={() => setTextsOpen(false)} />
      )}

      {marketingOpen && siteId && (
        <MarketingPanel
          siteId={siteId}
          customer={customer}
          hasPro={hasPro}
          onClose={() => setMarketingOpen(false)}
          onUpgrade={() => {
            setMarketingOpen(false);
            setBillingOpen(true);
          }}
          onReviewLinkChange={(url) =>
            setCustomer((prev) =>
              prev
                ? {
                    ...prev,
                    testimonials: {
                      enabled: prev.testimonials?.enabled ?? false,
                      reviews: prev.testimonials?.reviews ?? [],
                      googleReviewLink: url,
                    },
                  }
                : prev
            )
          }
        />
      )}

      {earningsOpen && siteId && editToken && (
        <EarningsPanel siteId={siteId} editToken={editToken} onClose={() => setEarningsOpen(false)} />
      )}

      {billingOpen && siteId && editToken && (
        <BillingPanel
          siteId={siteId}
          editToken={editToken}
          inCanada={businessInCanada(customer)}
          groomers={visibleMembers(customer).length}
          groomerReplies={customer.staff?.groomerReplies === true}
          onOpenTeam={() => {
            setBillingOpen(false);
            setTab("team");
          }}
          onClose={() => {
            setBillingOpen(false);
            setBillingRefresh((n) => n + 1);
          }}
        />
      )}

      {upcomingOpen && siteId && editToken && (
        <UpcomingPanel
          siteId={siteId}
          editToken={editToken}
          rebookWeeks={customer.rebookReminder?.weeks ?? 6}
          businessName={customer.businessName}
          customer={customer}
          bookMode={bookMode}
          onClose={() => setUpcomingOpen(false)}
          onOpenClient={(email) => {
            setUpcomingOpen(false);
            setClientsEmail(email);
            setClientsOpen(true);
          }}
        />
      )}

      {routeOpen && siteId && editToken && (
        <RoutePanel
          siteId={siteId}
          editToken={editToken}
          businessName={customer.businessName}
          startOptimizing={routeOptimizing}
          onClose={() => {
            setRouteOpen(false);
            setRouteOptimizing(false);
          }}
          onOpenClient={(email) => {
            setRouteOpen(false);
            setRouteOptimizing(false);
            setClientsEmail(email);
            setClientsOpen(true);
          }}
        />
      )}

      </MessagingProvider>

      {/* ================= LEFT: EDITOR ================= */}
      {isEditor && (
        <aside
          ref={editorRef}
          className={`flex flex-col [&>*]:shrink-0 w-full md:w-[42rem] border-r bg-gray-50 px-4 pb-0 md:px-6 overflow-y-auto shrink-0 ${
            mobilePreview ? "hidden md:flex" : ""
          } ${!mobileSection && !matches ? "editor-mobile-home" : ""}`}
        >
		{/* Phones, editing one section: back to the list, its name, preview, save */}
		{mobileSection && (
		  <div className="md:hidden sticky top-0 z-20 -mx-4 mb-4 flex items-center gap-2 border-b border-gray-200 bg-white/95 px-3 py-2.5 backdrop-blur">
		    <button
		      type="button"
		      onClick={() => {
		        setMobileSection(false);
		        setMobileMenuOpen(true);
		        setQuery("");
		        editorRef.current?.scrollTo({ top: 0 });
		      }}
		      className="shrink-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-800"
		    >
		      {tr("← Sections")}
		    </button>
		    <p className="min-w-0 flex-1 truncate text-center font-semibold">
		      {(() => {
		        const t = EDITOR_TABS.find((x) => x.id === tab);
		        return t ? `${t.icon} ${tr(t.label)}` : "";
		      })()}
		    </p>
		    <button
		      type="button"
		      onClick={() => setMobilePreview(true)}
		      aria-label={tr("Preview")}
		      className="shrink-0 rounded-lg border border-gray-300 bg-white px-2.5 py-2 text-sm"
		    >
		      👁
		    </button>
		    <button
		      type="button"
		      onClick={saveChanges}
		      disabled={saving}
		      className="relative shrink-0 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white disabled:opacity-60"
		    >
		      {saving ? tr("Saving…") : dirty ? tr("Save") : tr("Saved ✓")}
		      {dirty && !saving && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-amber-400 ring-2 ring-white" aria-label={tr("Unsaved changes")} />}
		    </button>
		  </div>
		)}
		<div className={`sticky top-0 z-20 -mx-4 md:-mx-6 border-b border-gray-200 bg-gray-50/95 px-4 md:px-6 pt-4 pb-3 mb-5 backdrop-blur ${mobileSection ? "hidden md:block" : ""}`}>
		<div className="flex flex-wrap items-center justify-between gap-2">
		  <h2 className="hidden md:block text-lg font-semibold">
			{tr("Edit your website")}
		  </h2>

		  <div className="editor-toolbar flex flex-wrap items-center gap-2">
			{/* Book a client yourself (phone / walk-in / text clients) */}
			{customer.templateId === "pet" && editToken && (
			  <button
				type="button"
				onClick={() => {
				  if (!hasPro) return setBillingOpen(true);
				  setBookMode(true);
				  setUpcomingOpen(true);
				}}
				title={hasPro ? tr("Book an appointment for a client") : tr("Pro feature")}
				className="editor-book bg-indigo-600 text-white px-4 py-2 rounded-md font-medium shadow-sm hover:bg-indigo-700"
			  >
				{tr("📅 Book client")}{hasPro ? "" : " 🔒"}
			  </button>
			)}

			{/* Pet grooming: client profiles and visit history (Pro) */}
			{customer.templateId === "pet" && editToken && (
			  <button
				type="button"
				onClick={() => (hasPro ? setClientsOpen(true) : setBillingOpen(true))}
				title={hasPro ? undefined : tr("Pro feature")}
				className="bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-medium shadow-sm hover:bg-gray-50"
			  >
				{tr("Clients")}{hasPro ? "" : " 🔒"}
			  </button>
			)}

			{/* Pet grooming: confirmed appointments still to come, with totals (Pro) */}
			{customer.templateId === "pet" && editToken && (
			  <button
				type="button"
				onClick={() => {
				  if (!hasPro) return setBillingOpen(true);
				  setBookMode(false);
				  setUpcomingOpen(true);
				}}
				title={hasPro ? undefined : tr("Pro feature")}
				className="bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-medium shadow-sm hover:bg-gray-50"
			  >
				{tr("Upcoming")}{hasPro ? "" : " 🔒"}
			  </button>
			)}

			{/* Pet grooming: earnings per week / month / year, with amounts added by hand (Pro) */}
			{customer.templateId === "pet" && editToken && (
			  <button
				type="button"
				onClick={() => (hasPro ? setEarningsOpen(true) : setBillingOpen(true))}
				title={hasPro ? tr("What you earned per week, month or year") : tr("Pro feature")}
				className="bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-medium shadow-sm hover:bg-gray-50"
			  >
				{tr("💰 Earnings")}{hasPro ? "" : " 🔒"}
			  </button>
			)}

			{/* Mobile groomers: the day's appointments on a map (Pro) */}
			{customer.templateId === "pet" && editToken && customer.mobile?.enabled && (
			  <button
				type="button"
				onClick={() => (hasPro ? setRouteOpen(true) : setBillingOpen(true))}
				title={hasPro ? undefined : tr("Pro feature")}
				className="bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-medium shadow-sm hover:bg-gray-50"
			  >
				{tr("Route")}{hasPro ? "" : " 🔒"}
			  </button>
			)}

			{/* Mobile groomers: shorter driving day with new times for clients (Pro) */}
			{customer.templateId === "pet" && editToken && customer.mobile?.enabled && (
			  <button
				type="button"
				onClick={() => {
				  if (!hasPro) return setBillingOpen(true);
				  setRouteOptimizing(true);
				  setRouteOpen(true);
				}}
				title={hasPro ? tr("Find a shorter driving order and propose new times to clients") : tr("Pro feature")}
				className="bg-violet-600 text-white px-4 py-2 rounded-md font-medium shadow-sm hover:bg-violet-700"
			  >
				{tr("✨ Optimize route")}{hasPro ? "" : " 🔒"}
			  </button>
			)}

			{/* Pet grooming: two-way texts with clients (Pro Plus) */}
			{customer.templateId === "pet" && editToken && customer.entitlements?.autoTexts && (
			  <button
				type="button"
				onClick={() => setTextsOpen(true)}
				title={tr("Client replies to your reminder texts, and your answers")}
				className="bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-medium shadow-sm hover:bg-gray-50"
			  >
				{tr("💬 Texts")}
			  </button>
			)}

			{/* Pet grooming: Instagram posts from the site's own data (every plan) */}
			{customer.templateId === "pet" && (
			  <button
				type="button"
				onClick={() => setMarketingOpen(true)}
				title={tr("Make Instagram posts from your services, prices and open times")}
				className="bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-medium shadow-sm hover:bg-gray-50"
			  >
				{tr("📣 Marketing")}
			  </button>
			)}
		  </div>
		</div>
			{/* Below the tools: save, phone preview, subscription */}
			<div className="editor-actions mt-2 flex flex-wrap items-center gap-2">
			<button
			  onClick={saveChanges}
			  disabled={saving}
			  className="editor-save relative bg-indigo-600 text-white px-4 py-2 rounded-md font-medium shadow-sm disabled:opacity-60"
			>
			  {saving ? tr("Saving…") : dirty ? tr("Save changes") : tr("Saved ✓")}
			  {dirty && !saving && (
			    <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-amber-400 ring-2 ring-gray-50" aria-label={tr("Unsaved changes")} />
			  )}
			</button>
			{/* Phones: switch to the live preview */}
			<button
			  type="button"
			  onClick={() => setMobilePreview(true)}
			  className="md:hidden bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-medium shadow-sm hover:bg-gray-50"
			>
			  {tr("👁 Preview")}
			</button>

			{/* Pet grooming plan: free start, change or cancel the subscription */}
			{customer.templateId === "pet" && editToken && (
			  <button
				type="button"
				onClick={() => setBillingOpen(true)}
				className="bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-medium shadow-sm hover:bg-gray-50"
			  >
				{tr("🧾 Subscription")}
			  </button>
			)}

			{/* Home-screen app (no browser reload button): load the latest version of the editor */}
			<button
			  type="button"
			  onClick={() => {
			    if (dirty && !window.confirm(tr("You have unsaved changes. Refresh anyway? They'll be lost."))) return;
			    window.location.reload();
			  }}
			  title={tr("Load the latest version of your editor")}
			  className="bg-white border border-gray-300 text-gray-800 px-4 py-2 rounded-md font-medium shadow-sm hover:bg-gray-50"
			>
			  {tr("↻ Refresh")}
			</button>
			</div>

		{/* Computers: search and tabs here. Phones: inside "Edit your website" below. */}
		<div className="hidden md:block">
		{/* Search every setting */}
		<div className="relative mt-3">
		  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
		  <input
		    type="search"
		    value={query}
		    onChange={(e) => setQuery(e.target.value)}
		    placeholder={tr('Search settings, e.g. "logo", "location", "deposit"')}
		    aria-label={tr("Search settings")}
		    className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-9 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
		  />
		  {query && (
		    <button
		      type="button"
		      onClick={() => setQuery("")}
		      aria-label={tr("Clear search")}
		      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 text-lg leading-none text-gray-400 hover:text-gray-700"
		    >
		      ×
		    </button>
		  )}
		</div>

		{/* Tabs: one part of the website at a time */}
		<nav aria-label={tr("Settings sections")} className="mt-3 flex flex-wrap gap-1.5">
		  {EDITOR_TABS.filter((t) => (!t.pet || customer.templateId === "pet") && (!t.staff || staffOffered())).map((t) => {
		    const active = !matches && tab === t.id;
		    const hit = matches && BLOCKS_BY_TAB[t.id].some((b) => matches.has(b));
		    return (
		      <button
		        key={t.id}
		        type="button"
		        onClick={() => setTab(t.id)}
		        aria-current={active ? "page" : undefined}
		        className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${
		          active
		            ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
		            : hit
		              ? "border-indigo-300 bg-indigo-50 text-indigo-800"
		              : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 hover:bg-gray-100"
		        }`}
		      >
		        <span aria-hidden="true">{t.icon}</span> {tr(t.label)}
		      </button>
		    );
		  })}
		</nav>
		{matches && (
		  <p className="mt-2 text-xs text-gray-500">
		    {matches.size
		      ? tr(matches.size === 1 ? "Showing 1 matching section. Highlighted tabs have results." : "Showing {n} matching sections. Highlighted tabs have results.", { n: matches.size })
		      : tr("No settings match “{q}”. Try another word.", { q: query.trim() })}
		  </p>
		)}
		</div>
		</div>

		{/* Phones: "Edit your website" opens search + the list of sections; a section opens full screen */}
		{!mobileSection && (
		  <div className="md:hidden mb-5">
		    <button
		      type="button"
		      onClick={() => setMobileMenuOpen((o) => !o)}
		      aria-expanded={mobileMenuOpen}
		      className="flex w-full items-center justify-between rounded-2xl border border-indigo-200 bg-white px-4 py-3.5 text-left text-base font-semibold text-gray-900 shadow-sm"
		    >
		      <span>{tr("✏️ Edit your website")}</span>
		      <span aria-hidden="true" className="text-gray-500">{mobileMenuOpen ? "▴" : "▾"}</span>
		    </button>
		    {mobileMenuOpen && (
		      <div className="mt-2 rounded-2xl border bg-white p-3">
		        <div className="relative">
		          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
		          <input
		            type="search"
		            value={query}
		            onChange={(e) => setQuery(e.target.value)}
		            placeholder={tr('Search, e.g. "logo", "deposit"')}
		            aria-label={tr("Search settings")}
		            className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-9 pr-9 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
		          />
		          {query && (
		            <button
		              type="button"
		              onClick={() => setQuery("")}
		              aria-label={tr("Clear search")}
		              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 text-lg leading-none text-gray-400"
		            >
		              ×
		            </button>
		          )}
		        </div>
		        {matches ? (
		          <p className="mt-2 text-xs text-gray-500">
		            {matches.size
		              ? tr(matches.size === 1 ? "1 matching section below." : "{n} matching sections below.", { n: matches.size })
		              : tr("No settings match “{q}”. Try another word.", { q: query.trim() })}
		          </p>
		        ) : (
		          <ul className="mt-2 divide-y">
		            {EDITOR_TABS.filter((t) => (!t.pet || customer.templateId === "pet") && (!t.staff || staffOffered())).map((t) => (
		              <li key={t.id}>
		                <button
		                  type="button"
		                  onClick={() => setTab(t.id)}
		                  className="flex w-full items-center gap-3 px-1 py-3 text-left text-base text-gray-900 active:bg-gray-50"
		                >
		                  <span aria-hidden="true" className="w-7 text-center text-lg">{t.icon}</span>
		                  <span className="flex-1 font-medium">{tr(t.label)}</span>
		                  <span aria-hidden="true" className="text-gray-400">›</span>
		                </button>
		              </li>
		            ))}
		          </ul>
		        )}
		      </div>
		    )}
		  </div>
		)}

{customer.templateId === "pet" && siteId && editToken && (
  <PlanBanner
    siteId={siteId}
    editToken={editToken}
    refreshKey={billingRefresh}
    onOpenBilling={() => setBillingOpen(true)}
  />
)}

<EditorBlock id="branding" keywords={BLOCK_KEYWORDS.branding} shown={shown("branding", "branding")}>
{/* -------- BRANDING -------- */}
<section className="mb-8 rounded-2xl border bg-white p-4">
  <h3 className="font-medium mb-3">{tr("Branding")}</h3>

  <p className="text-sm text-gray-500 mb-4">
    {tr("Upload your business logo and add a service area such as “Serving North Vancouver”.")}
  </p>

  {/* Business name (every plan): website, booking page, emails, texts, Google. The web address stays. */}
  <div className="mb-5">
    <label className="block text-sm font-medium text-gray-800 mb-1" htmlFor="business-name">
      {tr("Business name")}
    </label>
    <input
      id="business-name"
      className="w-full border rounded-md p-2"
      maxLength={80}
      value={customer.businessName ?? ""}
      placeholder={tr("e.g. Seawall Suds Mobile Grooming")}
      onChange={(e) => setCustomer({ ...customer, businessName: e.target.value })}
    />
    <p className="mt-1 text-xs text-gray-500">
      {tr("Shown on your website, booking page, emails, texts and in Google. Your web address ({address}) stays the same.", { address: `${customer.subdomain}.simplebookme.com` })}
    </p>
    {!customer.businessName?.trim() && <p className="mt-1 text-xs text-red-600">{tr("Add your business name.")}</p>}
  </div>

  {/* Pet grooming: the language clients see (website, booking page, client emails). */}
  {customer.templateId === "pet" && (
    <div className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
      <label className="block text-sm font-medium text-gray-800 mb-1" htmlFor="client-language">
        {tr("Language your clients see")}
      </label>
      <select
        id="client-language"
        className="w-full border rounded-md p-2 bg-white"
        value={clientLanguage(customer)}
        onChange={(e) => {
          const lang = e.target.value as ClientLanguage;
          const next = { ...customer };
          if (lang === "en") delete next.clientLanguage;
          else next.clientLanguage = lang;
          setCustomer(next);
        }}
      >
        {CLIENT_LANGUAGES.map((l) => (
          <option key={l} value={l}>
            {LANGUAGE_INFO[l].flag} {LANGUAGE_INFO[l].native}
            {l === "en" ? "" : ` (${tr(LANGUAGE_INFO[l].name)})`}
          </option>
        ))}
      </select>
      <p className="mt-1 text-xs text-gray-500">
        {tr("Buttons, labels, the booking page and the emails your clients get use this language. What you type (services, About text, FAQ) is shown as you wrote it, so write it in this language too.")}
      </p>
    </div>
  )}

  {/* Pet grooming: the language of this editor and of the emails we send the groomer. */}
  {customer.templateId === "pet" && (
    <div className="mb-5 rounded-xl border border-gray-200 bg-gray-50 p-3">
      <label className="block text-sm font-medium text-gray-800 mb-1" htmlFor="owner-language">
        {tr("Language of your editor")}
      </label>
      <select
        id="owner-language"
        className="w-full border rounded-md p-2 bg-white"
        value={lang}
        onChange={(e) => {
          const next = { ...customer };
          const v = e.target.value as OwnerLanguage;
          if (v === "en") delete next.ownerLanguage;
          else next.ownerLanguage = v;
          setCustomer(next);
        }}
      >
        {OWNER_LANGUAGES.map((l) => (
          <option key={l} value={l}>
            {OWNER_LANGUAGE_NAMES[l]}
          </option>
        ))}
      </select>
      <p className="mt-1 text-xs text-gray-500">
        {tr("For you only: this editor and the emails we send you. Your clients see the language above. Click Save changes to keep it.")}
      </p>
    </div>
  )}

  <div className="mb-5">
    <label className="block text-sm text-gray-600 mb-2">
      {tr("Business logo")}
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

    {customer.branding?.logoUrl && (
      <div className="mt-4 rounded-xl border bg-gray-50 p-4">
        <img
          src={customer.branding.logoUrl}
          alt={tr("Business logo preview")}
          className="h-20 max-w-[220px] object-contain bg-white rounded-lg p-2 border"
        />

        <button
          type="button"
          className="mt-3 text-sm text-red-600"
          onClick={() =>
            setCustomer({
              ...customer,
              branding: {
                ...(customer.branding || {}),
                logoUrl: "",
              },
            })
          }
        >
          {tr("Remove logo")}
        </button>
      </div>
    )}
  </div>

  <div className="mb-5">
    <label className="block text-sm text-gray-600 mb-1">
      {tr("Serving city / area")}
    </label>

    <input
      className="w-full border rounded-md p-2"
      placeholder="North Vancouver"
      value={customer.branding?.servingCity || ""}
      onChange={(e) =>
        setCustomer({
          ...customer,
          branding: {
            ...(customer.branding || {}),
            servingCity: e.target.value,
            showLogoInHero:
              customer.branding?.showLogoInHero ?? true,
          },
        })
      }
    />

    <p className="mt-1 text-xs text-gray-500">
      {tr("Example: Serving North Vancouver")}
    </p>
  </div>

  <label className="flex items-center gap-2 text-sm text-gray-700">
    <input
      type="checkbox"
      checked={customer.branding?.showLogoInHero ?? true}
      onChange={(e) =>
        setCustomer({
          ...customer,
          branding: {
            ...(customer.branding || {}),
            showLogoInHero: e.target.checked,
            servingCity: customer.branding?.servingCity || "",
          },
        })
      }
    />
    {tr("Show logo above homepage title")}
  </label>
</section>


</EditorBlock>
<EditorBlock id="hero" keywords={BLOCK_KEYWORDS.hero} shown={shown("hero", "hero")}>
          {/* -------- HERO -------- */}
          <section className="mb-8">
            <h3 className="font-medium mb-3">{tr("Hero")}</h3>

<p className="text-sm text-gray-500 mb-4">
  {tr("Customize the homepage photo and headline.")}
</p>

{/* HERO IMAGE */}
<div className="mb-6 rounded-2xl border bg-white p-4">

  <label className="block text-sm font-medium text-gray-700 mb-2">
    {tr("Homepage photo")}
  </label>

  {customer.heroImage && (
    <div className="mb-4 overflow-hidden rounded-xl border bg-gray-100">
      <img
        src={customer.heroImage}
        alt={tr("Homepage hero preview")}
        className="h-52 w-full object-cover"
      />
    </div>
  )}

  <input
    type="file"
    accept="image/jpeg,image/png,image/webp"
    disabled={uploading}
    onChange={async (e) => {
      const file = e.target.files?.[0];

      if (file) {
        await uploadHeroImage(file);
      }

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

  <p className="mt-2 text-xs text-gray-500">
    {tr("Recommended: landscape photo at least 1200px wide. Large images are optimized automatically.")}
  </p>

  {heroImageWarning && (
    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
      <p className="text-xs text-amber-800">
        {tr(heroImageWarning)}
      </p>
    </div>
  )}

  {customer.heroImage !==
    templates[
      customer.templateId as keyof typeof templates
    ]?.defaultData.heroImage && (
    <button
      type="button"
      className="mt-4 text-sm font-medium text-indigo-600 hover:text-indigo-700"
      onClick={() => {
        const defaultImage =
          templates[
            customer.templateId as keyof typeof templates
          ]?.defaultData.heroImage;

        if (!defaultImage) return;

        setCustomer({
          ...customer,
          heroImage: defaultImage,
        });

        setHeroImageWarning("");
      }}
    >
      {tr("Use template photo instead")}
    </button>
  )}
</div>

            <input
              className="w-full border rounded-md p-2 mb-2"
              placeholder={tr("Main headline")}
              value={customer.landing.header1}
              onChange={(e) =>
                setCustomer({
                  ...customer,
                  landing: {
                    ...customer.landing,
                    header1: e.target.value,
                  },
                })
              }
            />

            <input
              className="w-full border rounded-md p-2 mb-2"
              placeholder={tr("Second headline")}
              value={customer.landing.header2}
              onChange={(e) =>
                setCustomer({
                  ...customer,
                  landing: {
                    ...customer.landing,
                    header2: e.target.value,
                  },
                })
              }
            />

            <input
              className="w-full border rounded-md p-2 mb-2"
              placeholder={tr("Subheader line 1")}
              value={customer.landing.subheader1}
              onChange={(e) =>
                setCustomer({
                  ...customer,
                  landing: {
                    ...customer.landing,
                    subheader1: e.target.value,
                  },
                })
              }
            />

            <input
              className="w-full border rounded-md p-2"
              placeholder={tr("Subheader line 2")}
              value={customer.landing.subheader2}
              onChange={(e) =>
                setCustomer({
                  ...customer,
                  landing: {
                    ...customer.landing,
                    subheader2: e.target.value,
                  },
                })
              }
            />

            {customer.templateId === "pet" && (
              <label className="mt-3 flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={customer.landing?.typeSubheader === true}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      landing: { ...customer.landing, typeSubheader: e.target.checked },
                    })
                  }
                />
                Animate the subheader (types itself out when someone visits)
              </label>
            )}
          </section>

</EditorBlock>
<EditorBlock id="services" keywords={BLOCK_KEYWORDS.services} shown={shown("services", "services")}>
          {/* -------- SERVICES & PRICING -------- */}
          <section className="mb-8">
            <h3 className="font-medium mb-3">{tr("Services & Pricing")}</h3>

            {/* Arabic sites: one currency for every price (services, travel fee, estimate). */}
            {clientLanguage(customer) === "ar" && (() => {
              const current = siteCurrencyCode(customer, ARAB_CURRENCIES.map(([c]) => c));
              return (
                <label className="mb-4 flex flex-wrap items-center gap-2 rounded-md border bg-gray-50 p-3 text-sm">
                  <span className="font-medium">{tr("Currency")}</span>
                  <select
                    className="rounded-md border p-2"
                    value={current}
                    onChange={(e) => e.target.value && setCustomer(applySiteCurrency({ ...customer, pricing: { ...customer.pricing, items: normalizedItems } }, e.target.value))}
                  >
                    {!current && <option value="">{tr("Choose…")}</option>}
                    {ARAB_CURRENCIES.map(([c, name]) => (
                      <option key={c} value={c}>
                        {c} – {name}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs text-gray-500">{tr("Changes the currency of all your prices below (the amounts stay the same).")}</span>
                </label>
              );
            })()}

            {normalizedItems.map((item: any, index: number) => (
              <div
                key={index}
                className="border rounded-md p-3 mb-3 space-y-2"
              >
                {/* Service name */}
                <input
                  className="w-full border rounded-md p-2"
                  placeholder={tr("Service name")}
                  value={item.label ?? ""}
                  onChange={(e) => {
                    const items = [...normalizedItems];
                    items[index] = {
                      ...items[index],
                      label: e.target.value,
                    };

                    setCustomer({
                      ...customer,
                      pricing: {
                        ...customer.pricing,
                        items,
                      },
                    });
                  }}
                />

                {/* Package: pick the services it bundles */}
                {Array.isArray(item.includes) && (() => {
                  const singles = normalizedItems.filter(
                    (other: any, i: number) => i !== index && !Array.isArray(other.includes) && other.label?.trim()
                  );
                  const separately = item.includes.length
                    ? servicePrice(customer, item.includes.join(" + "))
                    : null;
                  return (
                    <div className="rounded-md bg-amber-50 border border-amber-200 p-2">
                      <p className="text-xs font-semibold text-amber-900 mb-1">
                        {tr("📦 Package: tick the services it includes")}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {singles.map((other: any) => {
                          const on = item.includes.includes(other.label);
                          return (
                            <label
                              key={other.label}
                              className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs ${
                                on ? "bg-amber-600 border-amber-600 text-white" : "bg-white border-amber-300 text-amber-900"
                              }`}
                            >
                              <input
                                type="checkbox"
                                className="sr-only"
                                checked={on}
                                onChange={() => {
                                  const includes: string[] = on
                                    ? item.includes.filter((n: string) => n !== other.label)
                                    : [...item.includes, other.label];
                                  const items: any[] = [...normalizedItems];
                                  items[index] = {
                                    ...items[index],
                                    includes,
                                    // Time: the bundled services added up.
                                    durationMinutes: includes.length
                                      ? Math.min(
                                          24 * 60,
                                          includes.reduce((sum: number, name: string) => {
                                            const s: any = normalizedItems.find((o: any) => o.label === name);
                                            return sum + Number(s?.durationMinutes ?? getServiceDuration(customer, name));
                                          }, 0)
                                        )
                                      : (items[index] as any).durationMinutes,
                                  };
                                  setCustomer({ ...customer, pricing: { ...customer.pricing, items } });
                                }}
                              />
                              {on ? "✓ " : "+ "}
                              {other.label}
                            </label>
                          );
                        })}
                        {singles.length === 0 && (
                          <span className="text-xs text-amber-800">{tr("Add some services first.")}</span>
                        )}
                      </div>
                      {separately?.text && (
                        <p className="mt-1.5 text-xs text-amber-900">
                          {tr("Booked separately: {amount}. Set your package price below.", { amount: separately.text })}
                        </p>
                      )}
                    </div>
                  );
                })()}

                {/* Description */}
                <textarea
                  className="w-full border rounded-md p-2 text-sm"
                  rows={2}
                  placeholder={tr("Service description")}
                  value={item.description ?? ""}
                  onChange={(e) => {
                    const items = [...normalizedItems];
                    items[index] = {
                      ...items[index],
                      description: e.target.value,
                    };

                    setCustomer({
                      ...customer,
                      pricing: {
                        ...customer.pricing,
                        items,
                      },
                    });
                  }}
                />

                {/* Pro: a small photo in the middle of the service's card */}
                {customer.templateId === "pet" && (
                  hasPro ? (
                    <div className="flex items-center gap-3">
                      {item.imageUrl && (
                        <img src={item.imageUrl} alt="" className="h-12 w-12 rounded-lg object-cover ring-1 ring-black/10" />
                      )}
                      <label className="cursor-pointer text-sm font-medium text-indigo-600 hover:text-indigo-700">
                        📷 {item.imageUrl ? tr("Change photo") : tr("Add a photo (optional)")}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploading}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            e.target.value = "";
                            if (file) uploadServiceImage(file, index);
                          }}
                        />
                      </label>
                      {item.imageUrl && (
                        <button
                          type="button"
                          className="text-sm text-gray-500 hover:text-red-600"
                          onClick={() => {
                            const items: any[] = [...normalizedItems];
                            items[index] = { ...items[index], imageUrl: "" };
                            setCustomer({ ...customer, pricing: { ...customer.pricing, items } });
                          }}
                        >
                          {tr("Remove photo")}
                        </button>
                      )}
                    </div>
                  ) : isBuiltInServiceIcon(item.imageUrl) ? (
                    <div className="flex items-center gap-3">
                      <img src={item.imageUrl} alt="" className="h-12 w-12 rounded-lg object-cover ring-1 ring-black/10" />
                      <button
                        type="button"
                        className="text-sm text-gray-500 hover:text-red-600"
                        onClick={() => {
                          const items: any[] = [...normalizedItems];
                          items[index] = { ...items[index], imageUrl: "" };
                          setCustomer({ ...customer, pricing: { ...customer.pricing, items } });
                        }}
                      >
                        {tr("Remove photo")}
                      </button>
                      <span className="text-xs text-gray-400">{tr("Use your own photo with Pro.")}</span>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400">{tr("📷 Service photos are part of Pro.")}</p>
                  )
                )}

                {/* Price + Duration + Remove */}
                <div className="flex gap-2 items-center">
                  <input
                    className="flex-1 border rounded-md p-2"
                    placeholder={tr("Price (e.g. $50)")}
                    value={item.price ?? ""}
                    onChange={(e) => {
                      const items = [...normalizedItems];
                      items[index] = {
                        ...items[index],
                        price: e.target.value,
                      };

                      setCustomer({
                        ...customer,
                        pricing: {
                          ...customer.pricing,
                          items,
                        },
                      });
                    }}
                  />

                  <select
                    aria-label={tr("Duration")}
                    title={tr("How long this service takes (blocks that time when booked)")}
                    className="w-36 border rounded-md p-2 text-sm"
                    value={
                      item.durationMinutes ??
                      getServiceDuration(customer, item.label)
                    }
                    onChange={(e) => {
                      const items = [...normalizedItems];
                      items[index] = {
                        ...items[index],
                        durationMinutes: Number(e.target.value),
                      };

                      setCustomer({
                        ...customer,
                        pricing: {
                          ...customer.pricing,
                          items,
                        },
                      });
                    }}
                  >
                    {Array.from(
                      new Set([
                        ...DURATION_OPTIONS,
                        Number(item.durationMinutes ?? getServiceDuration(customer, item.label)),
                      ])
                    )
                      .sort((a, b) => a - b)
                      .map((m) => (
                        <option key={m} value={m}>
                          {formatDuration(m)}
                        </option>
                      ))}
                  </select>

                  <button
                    type="button"
                    className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                    onClick={() => {
                      if (!confirm(tr("Remove this service?"))) return;

                      const items = [...normalizedItems];
                      items.splice(index, 1);

                      setCustomer({
                        ...customer,
                        pricing: {
                          ...customer.pricing,
                          items,
                        },
                      });
                    }}
                  >
                    {tr("Remove")}
                  </button>
                </div>

                {/* Teams: this service offered with one groomer only, or "+ Same service with one groomer". */}
                {customer.templateId === "pet" && staffOffered() && visibleMembers(customer).length > 0 && !(item.includes?.length) && (() => {
                  const members = visibleMembers(customer);
                  const only = item.onlyStaffId ? members.find((m) => m.id === item.onlyStaffId) : undefined;
                  const setItems = (items: any[]) => setCustomer({ ...customer, pricing: { ...customer.pricing, items } });
                  if (item.onlyStaffId) {
                    return (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-violet-50 px-2 py-1.5 text-sm text-violet-900">
                        <span>👤 {only ? tr("Only {name} can be booked for this service.", { name: only.name.trim() || tr("this groomer") }) : tr("The groomer for this service was removed, so clients don't see it.")}</span>
                        <button
                          type="button"
                          className="text-xs font-semibold underline"
                          onClick={() => {
                            const items: any[] = [...normalizedItems];
                            const { onlyStaffId: _drop, ...rest } = items[index]; // eslint-disable-line @typescript-eslint/no-unused-vars
                            items[index] = rest;
                            setItems(items);
                          }}
                        >
                          {tr("Offer to every groomer")}
                        </button>
                      </div>
                    );
                  }
                  return (
                    <label className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
                      <span>{tr("👤 Same service with one groomer:")}</span>
                      <select
                        className="border rounded-md p-1.5 text-sm"
                        value=""
                        onChange={(e) => {
                          const m = members.find((x) => x.id === e.target.value);
                          if (!m) return;
                          const label = withGroomerLabel(item.label ?? "", m.name || tr("Groomer"), clientLanguage(customer));
                          if (normalizedItems.some((x: any) => (x.label ?? "").trim().toLowerCase() === label.toLowerCase())) {
                            alert(tr("There's already a service called “{label}”.", { label }));
                            return;
                          }
                          // The exact same service (description, price, time, photo), only with this groomer. Add a sale to it below.
                          const { discountPercent: _sale, includes: _incl, ...same } = item as any; // eslint-disable-line @typescript-eslint/no-unused-vars
                          const items: any[] = [...normalizedItems];
                          items.splice(index + 1, 0, { ...same, label, onlyStaffId: m.id });
                          setItems(items);
                        }}
                      >
                        <option value="">{tr("Choose a groomer…")}</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name.trim() || tr("Groomer")}
                          </option>
                        ))}
                      </select>
                      <span className="text-xs text-gray-500">{tr("Adds a copy clients can book only with them, e.g. at a sale price.")}</span>
                    </label>
                  );
                })()}

                {/* Pro: a sale in percent (old price crossed out on the site) */}
                {customer.templateId === "pet" && (() => {
                  const pct = Number(item.discountPercent) || 0;
                  const options = hasPro ? SALE_OPTIONS : [];
                  const hasNumber = parsePrice(item.price) !== null;
                  return (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-gray-700">{tr("🏷 Sale")}</span>
                      <select
                        aria-label={`Sale for ${item.label || "this service"}`}
                        className="border rounded-md p-1.5 text-sm"
                        value={pct}
                        disabled={!hasPro && !pct}
                        onChange={(e) => {
                          const items: any[] = [...normalizedItems];
                          items[index] = { ...items[index], discountPercent: Number(e.target.value) || undefined };
                          setCustomer({ ...customer, pricing: { ...customer.pricing, items } });
                        }}
                      >
                        <option value={0}>{tr("No sale")}</option>
                        {Array.from(new Set([...options, ...(pct ? [pct] : [])]))
                          .sort((a, b) => a - b)
                          .map((p) => (
                            <option key={p} value={p}>
                              {tr("{p}% off", { p })}
                            </option>
                          ))}
                      </select>
                      {pct > 0 && hasPro && hasNumber && (
                        <span className="text-gray-600">
                          {tr("Shows as")} <s className="text-gray-400">{item.price}</s>{" "}
                          <span className="font-semibold text-rose-600">{salePriceText(item.price, pct)}</span>
                        </span>
                      )}
                      {pct > 0 && hasPro && !hasNumber && (
                        <span className="text-xs text-amber-700">{tr("Add a price to show the sale.")}</span>
                      )}
                      {!hasPro && (
                        <span className="text-xs text-gray-400">
                          {pct ? tr("Sale paused: sale prices are part of Pro.") : tr("Sale prices are part of Pro.")}
                        </span>
                      )}
                    </div>
                  );
                })()}
              </div>
            ))}

            <button
              type="button"
              className="text-sm text-indigo-600 font-medium"
              onClick={() =>
                setCustomer({
                  ...customer,
                  pricing: {
                    ...customer.pricing,
                    items: [
                      ...normalizedItems,
                      {
                        label: tr("New service"),
                        description: "",
                        price: "",
                      },
                    ],
                  },
                })
              }
            >
              {tr("+ Add service")}
            </button>

            {customer.templateId === "pet" && (
              <button
                type="button"
                className="ml-4 text-sm text-amber-700 font-medium"
                onClick={() =>
                  setCustomer({
                    ...customer,
                    pricing: {
                      ...customer.pricing,
                      items: [
                        ...normalizedItems,
                        {
                          label: tr("New package"),
                          description: "",
                          price: "",
                          includes: [],
                        },
                      ],
                    },
                  })
                }
              >
                {tr("📦 + Create a package")}
              </button>
            )}
            {customer.templateId === "pet" && (
              <label className="mt-4 flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={customer.homepage?.showPriceList !== false}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      homepage: { ...(customer.homepage || {}), showPriceList: e.target.checked },
                    })
                  }
                />
                {tr("Show the price list on my homepage")}
              </label>
            )}
            {customer.templateId === "pet" && (
              <p className="mt-2 text-xs text-gray-500">
                {tr("Clients see these on your Services page, add any number of them and book them together. A package bundles services at your own price.")}
              </p>
            )}
          </section>
</EditorBlock>
<EditorBlock id="quote" keywords={BLOCK_KEYWORDS.quote} shown={shown("services", "quote")}>
{/* -------- INSTANT QUOTE -------- */}
<section className="mb-8 rounded-2xl border bg-white p-4">
  <h3 className="font-medium mb-3">{tr("Instant Quote")}</h3>

  <p className="text-sm text-gray-500 mb-4">
    {tr("Optional. Show an Instant Quote button below Book appointment so customers can send a short message asking about price, availability, or service details.")}
  </p>

  <label className="flex items-center gap-2 text-sm text-gray-700">
    <input
      type="checkbox"
      checked={customer.instantQuote?.enabled ?? false}
      onChange={(e) =>
        setCustomer({
          ...customer,
          instantQuote: {
            enabled: e.target.checked,
          },
        })
      }
    />

    {tr("Enable Instant Quote button")}
  </label>

  {customer.instantQuote?.enabled && (
    <div className="mt-4 rounded-xl bg-amber-50 border border-amber-100 p-3 text-sm text-amber-900">
      {tr("Instant Quote is enabled. It will appear below the Book appointment button on your homepage.")}
    </div>
  )}
</section>

</EditorBlock>
{/* -------- PET GROOMING TOOLS -------- */}
{customer.templateId === "pet" && (
  <section className="mb-8">
    <EditorBlock id="booking" keywords={BLOCK_KEYWORDS.booking} shown={shown("booking", "booking")}>
    <h3 className="font-medium mb-3">{tr("Booking & payments")}</h3>
    <div className="mb-6">
      <PetsGroomedSetting value={customer.petsGroomed} onChange={(petsGroomed) => setCustomer({ ...customer, petsGroomed })} />
    </div>
    <div className="mb-6 rounded-2xl border bg-white p-4">
      <PayMethodsPicker payments={customer.payments} onChange={(payments) => setCustomer({ ...customer, payments })} />
    </div>
    <PetGroomingSettings
      rebookReminder={customer.rebookReminder}
      onRebookReminderChange={(rebookReminder) =>
        setCustomer({ ...customer, rebookReminder })
      }
      petQuote={customer.petQuote}
      onPetQuoteChange={(petQuote) => setCustomer({ ...customer, petQuote })}
      clientLanguage={clientLanguage(customer)}
    />
    <div className="mt-6">
      <DepositSettings
        deposit={customer.deposit}
        onChange={(deposit) => setCustomer({ ...customer, deposit })}
      />
    </div>
    <div className="mt-6">
      <AgreementSettings
        agreement={customer.agreement}
        onChange={(agreement) => setCustomer({ ...customer, agreement })}
      />
      <div className="mt-6">
        <MessagingSettings
          messaging={customer.messaging}
          sms={customer.sms}
          booking={customer.booking}
          hasProPlus={customer.entitlements?.autoTexts === true}
          ownerPhone={customer.contact?.phone?.trim()}
          onChange={(patch) => setCustomer({ ...customer, ...patch })}
        />
      </div>
    </div>
    {siteId && editToken && (
      <div className="mt-6">
        <PaymentSettings
          siteId={siteId}
          editToken={editToken}
          payments={customer.payments}
          onChange={(payments) => setCustomer({ ...customer, payments })}
          locked={!hasPro}
          onUpgrade={() => setBillingOpen(true)}
        />
      </div>
    )}
    {siteId && (
      <DayPlanSettings
        siteId={siteId}
        dayPlan={customer.dayPlan}
        timeZone={customer.timeZone?.trim() || undefined}
        notifyEmail={customer.email?.bookingNotifications?.trim() || undefined}
        onChange={(dayPlan) => setCustomer({ ...customer, dayPlan })}
        locked={!hasPro}
        onUpgrade={() => setBillingOpen(true)}
      />
    )}
    </EditorBlock>
    <EditorBlock id="mobile" keywords={BLOCK_KEYWORDS.mobile} shown={shown("mobile", "mobile")}>
    <h3 className="font-medium mb-3">{tr("Mobile service & area")}</h3>
    <div>
      <MobileSettings
        mobile={customer.mobile}
        services={customer.services ?? []}
        packages={(normalizedItems as { label: string; includes?: string[] }[]).filter((i) => Array.isArray(i.includes))}
        onChange={(mobile) => setCustomer({ ...customer, mobile })}
        siteId={siteId}
        editToken={editToken}
        locked={!hasPro}
        onUpgrade={() => setBillingOpen(true)}
      />
    </div>

    {/* Optimize my route: what it does, and its own button */}
    {customer.mobile?.enabled && editToken && (
      <div className="mt-6 rounded-2xl border border-violet-200 bg-violet-50/60 p-4">
        <h4 className="font-medium text-gray-900">
          {tr("✨ Optimize my route")}
          {!hasPro && <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">{tr("Pro 🔒")}</span>}
        </h4>
        <p className="mt-1 text-sm text-gray-600">
          {tr("Clients booked all over town, so you drive back and forth? Pick a day at least 3 days ahead and we'll find a shorter driving order, with new times that fit it.")}
        </p>
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-gray-700">
          <li>
            {rich(tr("We show how much driving you'd save: **green** is worth it, **amber** is a small saving, **grey** isn't worth asking clients."))}
          </li>
          <li>{tr("You review every change and untick anyone whose time should stay. Nothing is sent until you press Send.")}</li>
          <li>{tr("Each client gets one email: \"Yes, move it\" or \"Keep my time\". Nobody is asked to move more than 2 hours.")}</li>
          <li>
            {tr("Accepted times update Upcoming, Route, reminders, texts and your calendar automatically. Travel fees stay as booked, so invoices stay right.")}
          </li>
        </ol>
        <button
          type="button"
          onClick={() => {
            if (!hasPro) return setBillingOpen(true);
            setRouteOptimizing(true);
            setRouteOpen(true);
          }}
          className="mt-3 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-violet-700"
        >
          {hasPro ? tr("✨ Optimize my route") : tr("Upgrade to Pro to optimize routes")}
        </button>
      </div>
    )}
    </EditorBlock>
  </section>
)}
{customer.templateId === "pet" && (
  <EditorBlock id="shop" keywords={BLOCK_KEYWORDS.shop} shown={shown("shop", "shop")}>
    <section className="mb-8">
      <ShopSettings
        shop={customer.shop}
        onChange={(shop) => setCustomer({ ...customer, shop })}
        locked={!hasPro}
        onUpgrade={() => setBillingOpen(true)}
        onMessage={notify}
        starter={() => defaultShop(customer)}
        services={normalizedItems.map((i: { label?: string }) => i.label?.trim() ?? "").filter(Boolean)}
      />
    </section>
  </EditorBlock>
)}
{customer.templateId === "pet" && staffOffered() && (
  <EditorBlock id="team" keywords={BLOCK_KEYWORDS.team} shown={shown("team", "team")}>
    <div className="mb-8">
      <TeamSettings
        siteId={siteId ?? ""}
        editToken={editToken ?? ""}
        onSeatsChange={(staffSeats) =>
          setCustomer({ ...customer, entitlements: customer.entitlements ? { ...customer.entitlements, staffSeats } : customer.entitlements })
        }
        staff={customer.staff}
        services={customer.services ?? []}
        schedule={customer.schedule}
        businessName={customer.businessName ?? ""}
        aboutPhoto={customer.about?.ownerPhoto}
        seats={customer.entitlements?.staffSeats ?? 0}
        locked={!hasPro}
        onUpgrade={() => setBillingOpen(true)}
        onChange={(staff) => setCustomer({ ...customer, staff })}
        hasProPlus={customer.entitlements?.autoTexts === true}
      />
    </div>
  </EditorBlock>
)}
{customer.templateId === "pet" && (
  <EditorBlock id="rules" keywords={BLOCK_KEYWORDS.rules} shown={shown("rules", "rules")}>
    {/* -------- SERVICE RULES (new-pet questions, who can book what) -------- */}
    <ServiceRulesSettings
      rules={customer.serviceRules}
      petsGroomed={customer.petsGroomed}
      services={serviceNames(customer)}
      onChange={(serviceRules) => setCustomer({ ...customer, serviceRules })}
    />
  </EditorBlock>
)}
<EditorBlock id="about" keywords={BLOCK_KEYWORDS.about} shown={shown("about", "about")}>
          {/* -------- ABOUT -------- */}
          <section className="mb-8">
            <h3 className="font-medium mb-3">{tr("About")}</h3>

            <input
              className="w-full border rounded-md p-2 mb-2"
              placeholder={tr("About title")}
              value={customer.about.title}
              onChange={(e) =>
                setCustomer({
                  ...customer,
                  about: {
                    ...customer.about,
                    title: e.target.value,
                  },
                })
              }
            />

            <textarea
              className="w-full border rounded-md p-2 mb-2"
              rows={4}
              placeholder={tr("About description")}
              value={customer.about.description}
              onChange={(e) =>
                setCustomer({
                  ...customer,
                  about: {
                    ...customer.about,
                    description: e.target.value,
                  },
                })
              }
            />

            {customer.templateId === "pet" && (
              <label className="mb-2 flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={customer.homepage?.showAbout !== false}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      homepage: { ...(customer.homepage || {}), showAbout: e.target.checked },
                    })
                  }
                />
                {tr("Show About us on my homepage, under the Book Now button")}
              </label>
            )}

            <div className="mt-3">
              <OwnerPhotoUpload
                photoUrl={customer.about.ownerPhoto}
                ownerName={customer.about.ownerName}
                onChange={(next) =>
                  setCustomer((prev) => ({
                    ...prev!,
                    about: { ...prev!.about, ...next },
                  }))
                }
              />
            </div>
			
			<div className="mt-4 space-y-3">
  <h4 className="text-sm font-medium text-gray-700">
    {tr("Bullet points")}
  </h4>

  {(customer.about.highlights || []).map((highlight, index) => (
    <div key={index} className="flex gap-2">
      <input
        className="flex-1 border rounded-md p-2 text-sm"
        placeholder={tr("Example: 10+ years experience")}
        value={highlight}
        onChange={(e) => {
          const updated = [...(customer.about.highlights || [])];
          updated[index] = e.target.value;

          setCustomer({
            ...customer,
            about: {
              ...customer.about,
              highlights: updated,
            },
          });
        }}
      />

      <button
        type="button"
        className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-40"
        onClick={() => {
          setCustomer({
            ...customer,
            about: {
              ...customer.about,
              highlights: (customer.about.highlights || []).filter(
                (_, i) => i !== index
              ),
            },
          });
        }}
      >
        {tr("Remove")}
      </button>
    </div>
  ))}

  <button
    type="button"
    className="text-sm text-indigo-600 font-medium"
    onClick={() => {
      setCustomer({
        ...customer,
        about: {
          ...customer.about,
          highlights: [
            ...(customer.about.highlights || []),
            "",
          ],
        },
      });
    }}
  >
    {tr("+ Add bullet point")}
  </button>
</div>
</section>			
			
</EditorBlock>
{customer.templateId === "pet" && (
  <EditorBlock id="faq" keywords={BLOCK_KEYWORDS.faq} shown={shown("about", "faq")}>
    {/* -------- FAQ (end of the pet grooming homepage) -------- */}
    <section className="mb-8 rounded-2xl border bg-white p-4">
      <h3 className="font-medium">{tr("Questions & answers")}</h3>
      <p className="mt-1 mb-4 text-sm text-gray-500">
        {tr("Optional. Add up to {n} questions clients often ask. They show at the end of your homepage; clients tap the + to read the answer. A question shows only when it has an answer.", { n: MAX_FAQ })}
      </p>
      <div className="space-y-3">
        {(customer.homepage?.faq ?? []).map((f, i) => {
          const list = customer.homepage?.faq ?? [];
          const setItem = (patch: Partial<{ q: string; a: string }>) =>
            setCustomer({
              ...customer,
              homepage: { ...(customer.homepage || {}), faq: list.map((x, j) => (j === i ? { ...x, ...patch } : x)) },
            });
          return (
            <div key={i} className="space-y-2 rounded-xl border bg-gray-50 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-gray-400">Question {i + 1}</span>
                <button
                  type="button"
                  className="rounded-lg border border-red-200 bg-white px-3 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                  onClick={() =>
                    setCustomer({
                      ...customer,
                      homepage: { ...(customer.homepage || {}), faq: list.filter((_, j) => j !== i) },
                    })
                  }
                >
                  {tr("Remove")}
                </button>
              </div>
              <input
                className="w-full rounded-md border bg-white p-2 text-sm"
                placeholder={["e.g. Do you groom cats?", "e.g. How long does a groom take?", "e.g. What if my dog is matted?", "e.g. Do I need to be home?", "e.g. How do I pay?"][i] ?? "Question"}
                maxLength={150}
                value={f.q}
                onChange={(e) => setItem({ q: e.target.value })}
              />
              <textarea
                className="w-full rounded-md border bg-white p-2 text-sm"
                rows={3}
                placeholder={tr("Your answer")}
                maxLength={800}
                value={f.a}
                onChange={(e) => setItem({ a: e.target.value })}
              />
            </div>
          );
        })}
      </div>
      {(customer.homepage?.faq ?? []).length < MAX_FAQ && (
        <button
          type="button"
          className="mt-3 text-sm font-medium text-indigo-600"
          onClick={() =>
            setCustomer({
              ...customer,
              homepage: { ...(customer.homepage || {}), faq: [...(customer.homepage?.faq ?? []), { q: "", a: "" }] },
            })
          }
        >
          {tr("+ Add a question")}
        </button>
      )}
    </section>
  </EditorBlock>
)}
{customer.templateId === "pet" && (
  <EditorBlock id="amenities" keywords={BLOCK_KEYWORDS.amenities} shown={shown("about", "amenities")}>
    {/* -------- AMENITIES (pet grooming homepage) -------- */}
    <section className="mb-8 rounded-2xl border bg-white p-4">
      <h3 className="font-medium">{tr("Amenities")}</h3>
      <p className="mt-1 mb-4 text-sm text-gray-500">
        {tr("Optional. Tick what applies to you; it shows on your homepage under your prices.")}
      </p>
      {AMENITY_GROUPS.map((g) => (
        <div key={g.id} className="mb-4">
          <h4 className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-400">{tr(g.label)}</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {AMENITIES.filter((a) => a.group === g.id).map((a) => {
              const ticked = amenityIds(customer.homepage?.amenities).includes(a.id);
              return (
                <label key={a.id} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={ticked}
                    onChange={(e) => {
                      const rest = amenityIds(customer.homepage?.amenities).filter((id) => id !== a.id);
                      setCustomer({
                        ...customer,
                        homepage: { ...(customer.homepage || {}), amenities: e.target.checked ? [...rest, a.id] : rest },
                      });
                    }}
                  />
                  <span aria-hidden="true">{a.emoji}</span>
                  {tr(a.label)}
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  </EditorBlock>
)}
<EditorBlock id="gallery" keywords={BLOCK_KEYWORDS.gallery} shown={shown("gallery", "gallery")}>
{/* -------- GALLERY -------- */}
<section className="mb-8 rounded-2xl border bg-white p-4">
  <div className="mb-5">
    <h3 className="font-medium text-gray-900">
      {tr("Gallery")}
    </h3>

    <p className="mt-2 text-sm leading-6 text-gray-500">
      {tr("Upload photos or short clips showing your work, portfolio, completed projects, business space, or services.")}
    </p>

    <p className="mt-2 text-xs leading-5 text-gray-400">
      {tr("File type, file size, and maximum gallery limits are applied automatically.")}
    </p>
  </div>

  {/* Upload, preview, and remove gallery files */}
  <GalleryUploader
    gallery={customer.about.gallery || []}
    disabled={saving}
    onChange={handleGalleryChange}
    onMessage={(text) => notify(text, "error")}
  />

  {/* Pro: a description under each photo */}
  {galleryImages.length > 0 && (
    <div className="mt-6 border-t pt-6">
      <h4 className="font-medium text-gray-800">
        {tr("Photo descriptions")} {!hasPro && <span className="text-xs font-normal text-gray-400">(Pro)</span>}
      </h4>
      {hasPro ? (
        <>
          <p className="mt-1 text-xs leading-5 text-gray-500">
            {tr("Optional. Shown under the photo on your Gallery page and homepage.")}
          </p>
          <div className="mt-3 space-y-3">
            {galleryImages.map((url, index) => (
              <div key={url} className="flex items-start gap-3">
                <img src={url} alt={`Gallery photo ${index + 1}`} className="h-16 w-16 shrink-0 rounded-lg object-cover" />
                <textarea
                  rows={2}
                  maxLength={200}
                  className="w-full rounded-md border p-2 text-sm"
                  placeholder={tr("e.g. Bella's summer teddy-bear cut")}
                  value={customer.about.galleryCaptions?.[url] ?? ""}
                  onChange={(e) =>
                    setCustomer({
                      ...customer,
                      about: {
                        ...customer.about,
                        galleryCaptions: { ...(customer.about.galleryCaptions || {}), [url]: e.target.value },
                      },
                    })
                  }
                />
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-1 text-xs leading-5 text-gray-500">
          {tr("Add a description under each photo with Pro.")}
        </p>
      )}
    </div>
  )}

  {/* Select photos for before/after */}
  {galleryImages.length > 0 && (
    <div className="mt-6 border-t pt-6">
      <h4 className="font-medium text-gray-800">
        {tr("Select Before / After Photos")}
      </h4>

      <p className="mt-2 text-xs leading-5 text-gray-500">
        {tr("Drag photos into the Before and After boxes, or use the buttons below each photo. As soon as both are picked, the before/after slider is added to your Gallery.")}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        {galleryImages.map((url, index) => (
          <div
            key={url}
            className="overflow-hidden rounded-xl border bg-white"
          >
            <img
              src={url}
              alt={`Gallery photo ${index + 1}`}
              draggable
              onDragStart={(event) =>
                handleImageDragStart(event, url)
              }
              className="h-28 w-full cursor-grab object-cover active:cursor-grabbing"
            />

            <div className="flex gap-2 p-2">
              <button
                type="button"
                onClick={() => setBeforeImage(url)}
                className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                  beforeImage === url
                    ? "bg-gray-950 text-white"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {tr("Set Before")}
              </button>

              <button
                type="button"
                onClick={() => setAfterImage(url)}
                className={`flex-1 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
                  afterImage === url
                    ? "bg-indigo-600 text-white"
                    : "bg-indigo-100 text-indigo-700 hover:bg-indigo-200"
                }`}
              >
                {tr("Set After")}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )}

  {/* BEFORE / AFTER CREATOR */}
  {galleryImages.length >= 2 && (
    <div className="mt-6 rounded-2xl border bg-gray-50 p-4">
      <h4 className="font-medium text-gray-800">
        {tr("Before / After Creator")}
      </h4>

      <p className="mt-2 text-xs leading-5 text-gray-500">
        {tr("Drag two gallery photos into the boxes, or tap Set Before and Set After above on mobile or tablet.")}
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={(event) =>
            handleBeforeAfterDrop(event, "before")
          }
          className="flex h-36 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-white"
        >
          {beforeImage ? (
            <img
              src={beforeImage}
              alt={tr("Before selected")}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="px-2 text-center text-xs text-gray-500">
              {tr("Drop BEFORE photo here")}
            </span>
          )}
        </div>

        <div
          onDragOver={(event) =>
            event.preventDefault()
          }
          onDrop={(event) =>
            handleBeforeAfterDrop(event, "after")
          }
          className="flex h-36 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-white"
        >
          {afterImage ? (
            <img
              src={afterImage}
              alt={tr("After selected")}
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="px-2 text-center text-xs text-gray-500">
              {tr("Drop AFTER photo here")}
            </span>
          )}
        </div>
      </div>

      {beforeImage && afterImage && (
        <div className="mt-4 space-y-3">
          {beforeImage === afterImage && (
            <p className="rounded-lg bg-amber-50 p-3 text-xs font-medium text-amber-700">
              {tr("Choose two different photos for the best before-and-after result.")}
            </p>
          )}

          <button
            type="button"
            onClick={() => {
              setBeforeImage(null);
              setAfterImage(null);
            }}
            className="w-full text-sm text-gray-500 hover:text-gray-700"
          >
            {tr("Clear Selection")}
          </button>
        </div>
      )}
    </div>
  )}

  {sliderAdded && (
    <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
      {tr("✓ Slider added to your gallery. Click Save changes to publish it.")}
    </p>
  )}

  {/* SAVED BEFORE / AFTER SLIDERS */}
  {(customer.beforeAfter || []).length > 0 && (
    <div className="mt-6 rounded-2xl border bg-white p-4">
      <h4 className="font-medium text-gray-800">
        {tr("Saved Before / After Sliders")}
      </h4>

      <div className="mt-4 space-y-3">
        {(customer.beforeAfter || []).map(
          (item) => (
            <div
              key={item.id}
              className="rounded-xl border bg-gray-50 p-3"
            >
              <div className="mb-3 grid grid-cols-2 gap-2">
                <div>
                  <p className="mb-1 text-xs font-medium text-gray-500">
                    {tr("Before")}
                  </p>

                  <img
                    src={item.beforeImage}
                    alt="Before"
                    className="h-24 w-full rounded-lg object-cover"
                  />
                </div>

                <div>
                  <p className="mb-1 text-xs font-medium text-gray-500">
                    {tr("After")}
                  </p>

                  <img
                    src={item.afterImage}
                    alt="After"
                    className="h-24 w-full rounded-lg object-cover"
                  />
                </div>
              </div>

              <button
                type="button"
                className="w-full rounded-md bg-red-50 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                onClick={() => {
                  if (
                    !confirm(tr("Remove this before/after slider?"))
                  ) {
                    return;
                  }

                  setCustomer((previous) => {
                    if (!previous) {
                      return previous;
                    }

                    return {
                      ...previous,
                      beforeAfter: (
                        previous.beforeAfter || []
                      ).filter(
                        (slider) =>
                          slider.id !== item.id
                      ),
                    };
                  });
                }}
              >
                {tr("Remove Slider")}
              </button>
            </div>
          )
        )}
      </div>

      <p className="mt-3 text-xs text-gray-500">
        {tr("Click Save changes after adding or removing a slider.")}
      </p>
    </div>
  )}
</section>


</EditorBlock>
<EditorBlock id="reviews" keywords={BLOCK_KEYWORDS.reviews} shown={shown("reviews", "reviews")}>
{/* Testimonials */}
<section className="mb-8">
  <h3 className="font-medium mb-3">{tr("Testimonials")}</h3>

  <label className="flex items-center gap-2 mb-4">
    <input
      type="checkbox"
      checked={customer.testimonials?.enabled ?? false}
      onChange={(e) =>
        setCustomer({
          ...customer,
          testimonials: {
            enabled: e.target.checked,
            googleReviewLink:
              customer.testimonials?.googleReviewLink || "",
            reviews:
              customer.testimonials?.reviews || [
                { name: "", text: "" },
                { name: "", text: "" },
                { name: "", text: "" },
              ],
          },
        })
      }
    />
    {tr("Enable testimonials section")}
  </label>

  <div className="mb-6">
    <label className="block text-sm text-gray-600 mb-1">
      {tr("Google review link")}
    </label>

    <input
      className="w-full border rounded-md p-2"
      placeholder="https://g.page/r/..."
      value={customer.testimonials?.googleReviewLink || ""}
      onChange={(e) =>
        setCustomer({
          ...customer,
          testimonials: {
            enabled:
              customer.testimonials?.enabled ?? true,
            googleReviewLink: e.target.value,
            reviews:
              customer.testimonials?.reviews || [],
          },
        })
      }
    />
  </div>

  {[0, 1, 2].map((index) => {
    const review =
      customer.testimonials?.reviews?.[index] || {
        name: "",
        text: "",
      };

    return (
      <div
        key={index}
        className="border rounded-xl p-4 mb-4 bg-white"
      >
        <div className="font-medium text-sm mb-3">
          {tr("Review #{n}", { n: index + 1 })}
        </div>

        <input
          className="w-full border rounded-md p-2 mb-3"
          placeholder={tr("Customer name")}
          value={review.name}
          onChange={(e) => {
            const updated = [
              ...(customer.testimonials?.reviews || [
                { name: "", text: "" },
                { name: "", text: "" },
                { name: "", text: "" },
              ]),
            ];

            updated[index] = {
              ...updated[index],
              name: e.target.value,
            };

            setCustomer({
              ...customer,
              testimonials: {
                enabled:
                  customer.testimonials?.enabled ?? true,
                googleReviewLink:
                  customer.testimonials?.googleReviewLink ||
                  "",
                reviews: updated,
              },
            });
          }}
        />

        <textarea
          className="w-full border rounded-md p-2 text-sm"
          rows={4}
          placeholder={tr("Customer review")}
          value={review.text}
          onChange={(e) => {
            const updated = [
              ...(customer.testimonials?.reviews || [
                { name: "", text: "" },
                { name: "", text: "" },
                { name: "", text: "" },
              ]),
            ];

            updated[index] = {
              ...updated[index],
              text: e.target.value,
            };

            setCustomer({
              ...customer,
              testimonials: {
                enabled:
                  customer.testimonials?.enabled ?? true,
                googleReviewLink:
                  customer.testimonials?.googleReviewLink ||
                  "",
                reviews: updated,
              },
            });
          }}
        />

        <button
          type="button"
          className="mt-3 text-sm text-red-600"
          onClick={() => {
            const updated = [
              ...(customer.testimonials?.reviews || [
                { name: "", text: "" },
                { name: "", text: "" },
                { name: "", text: "" },
              ]),
            ];

            updated[index] = {
              name: "",
              text: "",
            };

            setCustomer({
              ...customer,
              testimonials: {
                enabled:
                  customer.testimonials?.enabled ?? true,
                googleReviewLink:
                  customer.testimonials?.googleReviewLink ||
                  "",
                reviews: updated,
              },
            });
          }}
        >
          {tr("Remove review")}
        </button>
      </div>
    );
  })}
</section>


</EditorBlock>
<EditorBlock id="contact" keywords={BLOCK_KEYWORDS.contact} shown={shown("contact", "contact")}>
{/* Contact Information */}
<section className="mb-8">
  <h3 className="font-medium mb-3">{tr("Contact information")}</h3>

  <p className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
    {rich(tr("🌐 **Shown publicly on your website**: the address, phone and email here are visible to anyone. Want a number only for clients' text replies? Use **Your cell for clients' text replies (private)** in Bookings, emails and texts. To keep your street address off the site, tick “Don't show my address”."))}
  </p>

  {/* ADDRESS */}
  <div className="mb-4">
    <label className="block text-sm text-gray-600 mb-1">
      {tr("Address")}
    </label>

    <input
      className="w-full border rounded-md p-2"
      placeholder={tr("Business address")}
      value={customer.contact?.address || ""}
      onChange={(e) =>
        setCustomer({
          ...customer,
          contact: {
            ...(customer.contact || {}),
            address: e.target.value,
          },
        })
      }
    />

    <label className="mt-2 flex items-start gap-2 text-sm text-gray-700">
      <input
        type="checkbox"
        className="mt-1"
        checked={Boolean(customer.contact?.hideAddress)}
        onChange={(e) =>
          setCustomer({
            ...customer,
            contact: {
              ...(customer.contact || {}),
              hideAddress: e.target.checked,
            },
          })
        }
      />
      <span>
        {tr("Don't show my address or a map on my website")}
        <span className="block text-xs text-gray-500">
          {tr("Only your city / area is shown. Good if you work from home or travel to clients.")}
        </span>
      </span>
    </label>
  </div>
  
  <div className="mb-4">
  <label className="block text-sm text-gray-600 mb-1">
    {tr("City")}
  </label>

  <input
    className="w-full border rounded-md p-2"
    placeholder={tr("City")}
    value={customer.contact?.city || ""}
    onChange={(e) =>
      setCustomer({
        ...customer,
        contact: {
          ...(customer.contact || {}),
          city: e.target.value,
        },
      })
    }
  />
</div>

<div className="mb-4">
  <label className="block text-sm text-gray-600 mb-1">
    {tr("Province / State")}
  </label>

  <input
    className="w-full border rounded-md p-2"
    placeholder={tr("Province / State")}
    value={customer.contact?.province || ""}
    onChange={(e) =>
      setCustomer({
        ...customer,
        contact: {
          ...(customer.contact || {}),
          province: e.target.value,
        },
      })
    }
  />
</div>

<div className="mb-4">
  <label className="block text-sm text-gray-600 mb-1">
    {tr("Country")}
  </label>

  <input
    className="w-full border rounded-md p-2"
    placeholder={tr("Country")}
    value={customer.contact?.country || ""}
    onChange={(e) =>
      setCustomer({
        ...customer,
        contact: {
          ...(customer.contact || {}),
          country: e.target.value,
        },
      })
    }
  />
</div>

  {/* EMAIL */}
  <div className="mb-4">
    <label className="block text-sm text-gray-600 mb-1">
      {tr("Email")}
    </label>

    <input
      type="email"
      className="w-full border rounded-md p-2"
      placeholder={tr("Contact email")}
      value={customer.contact?.email || ""}
      onChange={(e) =>
        setCustomer({
          ...customer,
          contact: {
            ...(customer.contact || {}),
            email: e.target.value,
          },
        })
      }
    />
  </div>

  {/* PHONE */}
  <div>
    <label className="block text-sm text-gray-600 mb-1">
      {tr("Phone")}
    </label>

    <input
      className="w-full border rounded-md p-2"
      placeholder={tr("Phone number")}
      value={customer.contact?.phone || ""}
      onChange={(e) =>
        setCustomer({
          ...customer,
          contact: {
            ...(customer.contact || {}),
            phone: e.target.value,
          },
        })
      }
    />

    {/* Pet grooming: messages through WhatsApp instead of texts */}
    {customer.templateId === "pet" && (
      <label className="mt-3 flex items-start gap-2 rounded-lg border bg-white p-3 text-sm text-gray-700">
        <input
          type="checkbox"
          className="mt-0.5"
          checked={customer.contact?.whatsapp === true}
          onChange={(e) =>
            setCustomer({
              ...customer,
              contact: { ...(customer.contact || {}), whatsapp: e.target.checked || undefined },
            })
          }
        />
        <span>
          <span className="font-medium text-gray-900">{tr("Use WhatsApp for messages")}</span>
          <span className="block text-gray-500">
            {tr("Your website's Message button opens a WhatsApp chat with this number, and your one-tap messages to clients (on my way, reminders...) open in WhatsApp instead of your texting app. Enter the full number with the country code, e.g. +34 612 345 678.")}
          </span>
        </span>
      </label>
    )}
  </div>
</section>

</EditorBlock>
<EditorBlock id="social" keywords={BLOCK_KEYWORDS.social} shown={shown("contact", "social")}>
{/* Social Links */}
<section className="mb-8">
  <h3 className="font-medium mb-3">{tr("Social media links")}</h3>

  <p className="text-sm text-gray-500 mb-4">
    {tr("Optional. These links will appear below your contact information.")}
  </p>

  {[
    ["instagram", "Instagram URL"],
    ["tiktok", "TikTok URL"],
    ["x", "X / Twitter URL"],
    ["linkedin", "LinkedIn URL"],
  ].map(([key, label]) => (
    <div key={key} className="mb-4">
      <label className="block text-sm text-gray-600 mb-1">
        {label}
      </label>

      <input
        className="w-full border rounded-md p-2"
        placeholder={label}
        value={
          customer.socialLinks?.[
            key as keyof NonNullable<CustomerConfig["socialLinks"]>
          ] || ""
        }
        onChange={(e) =>
          setCustomer({
            ...customer,
            socialLinks: {
              ...(customer.socialLinks || {}),
              [key]: e.target.value,
            },
          })
        }
      />
    </div>
  ))}
</section>

</EditorBlock>
<EditorBlock id="timezone" keywords={BLOCK_KEYWORDS.timezone} shown={shown("schedule", "timezone")}>
<section className="mb-8 rounded-2xl border bg-white p-4">
  <h3 className="font-medium mb-3">{tr("Business time zone")}</h3>

  <label
    htmlFor="business-timezone"
    className="block text-sm text-gray-600 mb-2"
  >
    {tr("Time zone")}
  </label>

  <TimeZoneSelect
    id="business-timezone"
    value={customer.timeZone ?? ""}
    onChange={(value) => setCustomer((prev) => (prev ? { ...prev, timeZone: value } : prev))}
  />
  <button
    type="button"
    className="mt-2 text-sm text-indigo-600 underline"
    onClick={() => {
      try {
        const detected =
          Intl.DateTimeFormat().resolvedOptions().timeZone;

        if (!detected) throw new Error("Timezone unavailable");

        setCustomer((prev) =>
          prev ? { ...prev, timeZone: detected } : prev
        );
      } catch {
        notify("Could not detect your time zone. Please enter it manually.", "error");
      }
    }}
  >
    {tr("Use my device’s time zone")}
  </button>

  <p
    id="business-timezone-help"
    className="mt-2 text-sm text-gray-500"
  >
    {tr("Choose the time zone where your business operates, even if you are currently somewhere else.")}
  </p>
</section>

</EditorBlock>
{siteId && editToken && (
  <EditorBlock id="account" keywords={BLOCK_KEYWORDS.account} shown={shown("account", "account")}>
    <div className="mb-8">
      <AccountSettings
        siteId={siteId}
        editToken={editToken}
        businessName={customer.businessName?.trim() || customer.subdomain || ""}
        canExport={customer.templateId === "pet"}
      />
    </div>
  </EditorBlock>
)}
<EditorBlock id="schedule" keywords={BLOCK_KEYWORDS.schedule} shown={shown("schedule", "schedule")}>
{/* Schedule */}
<section className="mb-8 rounded-2xl border bg-white overflow-hidden">
  <button
    type="button"
    onClick={() => setScheduleOpen((prev) => !prev)}
    className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition"
  >
    <div>
      <h3 className="font-medium">{tr("Schedule")}</h3>
      <p className="text-xs text-gray-500 mt-1">
        {tr("Set weekly availability for your schedule page.")}
      </p>
    </div>

    <span className="text-xl text-gray-500">
      {scheduleOpen ? "−" : "+"}
    </span>
  </button>

  {scheduleOpen && (
    <div className="border-t p-4">
      {(() => {
        const scheduleDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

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

        function getSchedule() {
          const currentCustomer = customer!;

          return {
            enabled: currentCustomer.schedule?.enabled ?? true,
            startHour: currentCustomer.schedule?.startHour || "08:00",
            endHour: currentCustomer.schedule?.endHour || "20:00",
            intervalMinutes: currentCustomer.schedule?.intervalMinutes || 30,
            days: {
              Mon: currentCustomer.schedule?.days?.Mon || [],
              Tue: currentCustomer.schedule?.days?.Tue || [],
              Wed: currentCustomer.schedule?.days?.Wed || [],
              Thu: currentCustomer.schedule?.days?.Thu || [],
              Fri: currentCustomer.schedule?.days?.Fri || [],
              Sat: currentCustomer.schedule?.days?.Sat || [],
              Sun: currentCustomer.schedule?.days?.Sun || [],
            },
          };
        }

        const schedule = getSchedule();
        const slots = buildTimeSlots(schedule.startHour, schedule.endHour);

        function updateSchedule(nextSchedule: CustomerConfig["schedule"]) {
          if (!customer) return;

          setCustomer({
            ...customer,
            schedule: nextSchedule,
          } as CustomerConfig);
        }

        function toggleTime(day: string, time: string) {
          const current = schedule.days[day as keyof typeof schedule.days] || [];
          const exists = current.includes(time);

          updateSchedule({
            ...schedule,
            days: {
              ...schedule.days,
              [day]: exists
                ? current.filter((t) => t !== time)
                : [...current, time].sort(),
            },
          });
        }

        return (
          <div className="space-y-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={schedule.enabled}
                onChange={(e) =>
                  updateSchedule({
                    ...schedule,
                    enabled: e.target.checked,
                  })
                }
              />
              {tr("Enable schedule page")}
            </label>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-gray-500">
                  {tr("Start time")}
                </label>
                <input
                  type="time"
                  step={1800}
                  className="w-full border rounded-md p-2"
                  value={schedule.startHour}
                  onChange={(e) =>
                    updateSchedule({
                      ...schedule,
                      startHour: e.target.value,
                    })
                  }
                />
              </div>

              <div>
                <label className="text-xs text-gray-500">
                  {tr("End time")}
                </label>
                <input
                  type="time"
                  step={1800}
                  className="w-full border rounded-md p-2"
                  value={schedule.endHour}
                  onChange={(e) =>
                    updateSchedule({
                      ...schedule,
                      endHour: e.target.value,
                    })
                  }
                />
              </div>
            </div>

            <p className="text-xs text-gray-500">
              {tr("Click the time blocks when you are available. Green means available.")}
            </p>

            {scheduleDays.map((day) => (
              <div key={day} className="border rounded-md p-3 bg-white">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-medium">{day}</div>

                  <button
                    type="button"
                    className="text-xs text-indigo-600 font-medium"
                    onClick={() =>
                      updateSchedule({
                        ...schedule,
                        days: {
                          ...schedule.days,
                          [day]: slots,
                        },
                      })
                    }
                  >
                    {tr("Select all")}
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {slots.map((slot) => {
                    const selected = schedule.days[day].includes(slot);

                    return (
                      <button
                        key={`${day}-${slot}`}
                        type="button"
                        onClick={() => toggleTime(day, slot)}
                        className={`rounded-md border px-2 py-2 text-xs transition ${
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
                  className="mt-2 text-xs text-gray-500"
                  onClick={() =>
                    updateSchedule({
                      ...schedule,
                      days: {
                        ...schedule.days,
                        [day]: [],
                      },
                    })
                  }
                >
                  {tr("Clear")} {day}
                </button>
              </div>
            ))}
          </div>
        );
      })()}
    </div>
  )}
</section>
</EditorBlock>

          {/* Save bar: always in reach, says if something isn't saved yet */}
          <div className="editor-savebar sticky bottom-0 z-20 -mx-4 md:-mx-6 mt-auto border-t border-gray-200 bg-white/95 px-4 md:px-6 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
            <div className="flex items-center justify-between gap-3">
              <p className={`text-sm ${dirty ? "font-medium text-amber-700" : "text-gray-500"}`}>
                {dirty ? tr("● You have unsaved changes") : tr("✓ All changes saved")}
              </p>
              <button
                onClick={saveChanges}
                disabled={saving || !dirty}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? tr("Saving…") : tr("Save changes")}
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Protected settings / subscription: emailed code, then the action runs again */}
      {verifyNeeded && siteId && (
        <div className="fixed inset-0 z-[12000] flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16" role="dialog" aria-modal="true">
          <div className="w-full max-w-md">
            <OwnerVerify
              siteId={siteId}
              title={tr("Confirm it's you")}
              reason={`${verifyNeeded.why} ${tr("This keeps your bookings, client texts and payments safe if someone else gets your edit link.")}`}
              onVerified={() => {
                const retry = verifyNeeded.retry;
                setVerifyNeeded(null);
                retry();
              }}
            />
            <button type="button" onClick={() => setVerifyNeeded(null)} className="mx-auto mt-3 block rounded-lg bg-white/90 px-4 py-2 text-sm font-semibold text-gray-700">
              {tr("Cancel")}
            </button>
          </div>
        </div>
      )}

      {/* Save / error messages (instead of browser pop-ups) */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-20 left-1/2 z-[11000] flex max-w-[92vw] -translate-x-1/2 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-white shadow-2xl ${
            toast.tone === "error" ? "bg-red-600" : toast.tone === "info" ? "bg-gray-900" : "bg-emerald-600"
          }`}
        >
          <span aria-hidden="true" className="text-base">{toast.tone === "error" ? "⚠️" : toast.tone === "info" ? "ℹ️" : "✓"}</span>
          <span>{tr(toast.text)}</span>
          <button type="button" onClick={() => setToast(null)} aria-label={tr("Dismiss")} className="ml-1 text-lg leading-none text-white/80 hover:text-white">
            ×
          </button>
        </div>
      )}

      {/* ================= RIGHT: LIVE PREVIEW ================= */}
      {/* The site preview, in its clients' direction (right to left for Arabic). */}
      <main dir={langDir(clientLanguage(customer))} className={`flex-1 overflow-y-auto ${isEditor && !mobilePreview ? "hidden md:block" : ""}`}>
        <HomePage activeCustomer={customer} />
      </main>

      {/* Phones, while previewing: back to the editor */}
      {isEditor && mobilePreview && (
        <button
          type="button"
          onClick={() => setMobilePreview(false)}
          className="md:hidden fixed bottom-4 left-1/2 z-[9000] -translate-x-1/2 rounded-full bg-gray-900 px-6 py-3 font-semibold text-white shadow-xl"
        >
          {tr("✎ Back to editor")}
        </button>
      )}
    </div>
    </OwnerLanguageProvider>
  );
}

/* =====================================================
   Editor tabs + search
===================================================== */

type EditorTab = "branding" | "hero" | "services" | "booking" | "team" | "account" | "rules" | "mobile" | "shop" | "about" | "gallery" | "reviews" | "contact" | "schedule";

type Toast = { text: string; tone: "success" | "error" | "info"; id: number };

const EDITOR_TABS: { id: EditorTab; label: string; icon: string; pet?: boolean; staff?: boolean }[] = [
  { id: "branding", label: "Branding", icon: "🎨" },
  { id: "hero", label: "Hero", icon: "🖼️" },
  { id: "services", label: "Services & prices", icon: "🏷️" },
  { id: "booking", label: "Booking & payments", icon: "💳", pet: true },
  { id: "team", label: "Team", icon: "👥", pet: true, staff: true },
  { id: "rules", label: "Service rules", icon: "🐾", pet: true },
  { id: "mobile", label: "Mobile & area", icon: "📍", pet: true },
  { id: "shop", label: "Shop", icon: "🛍", pet: true },
  { id: "about", label: "About", icon: "👋" },
  { id: "gallery", label: "Gallery", icon: "📸" },
  { id: "reviews", label: "Reviews", icon: "⭐" },
  { id: "contact", label: "Contact", icon: "📞" },
  { id: "schedule", label: "Schedule", icon: "🗓️" },
  { id: "account", label: "Account & data", icon: "🔐" },
];

/* Sections in each tab (data-block ids). */
const BLOCKS_BY_TAB: Record<EditorTab, string[]> = {
  branding: ["branding"],
  hero: ["hero"],
  services: ["services", "quote"],
  booking: ["booking"],
  team: ["team"],
  rules: ["rules"],
  mobile: ["mobile"],
  shop: ["shop"],
  about: ["about", "amenities", "faq"],
  gallery: ["gallery"],
  reviews: ["reviews"],
  contact: ["contact", "social"],
  schedule: ["timezone", "schedule"],
  account: ["account"],
};

/* Extra words people may search for, beyond what's written in each section. */
const BLOCK_KEYWORDS = {
  branding: "branding logo colour color colours theme accent brand business name font look style language languages client language spanish español portuguese português german deutsch french français translate translation",
  hero: "hero header headline title banner background cover image photo picture subheader subtitle animation animate typing top of page",
  services: "services prices pricing price list menu packages package duration time length description photo picture sale discount percent off",
  quote: "instant quote ask the groomer question message enquiry inquiry",
  booking: "dogs cats dog cat pets which pets dogs only cats only how you get paid payment methods cash card machine reader terminal e-transfer etransfer interac paypal payment link my day morning email offline no signal today daily schedule phone pin dead zone booking rebook reminder price estimate quote calculator deposit agreement policy terms waiver text sms reminders payments pay stripe invoice tips taxes tax card",
  mobile: "mobile van location address base home where travel fee distance km miles zones area service area map radius drive driving route optimize optimise neighbourhood neighborhood",
  shop: "shop store products sell retail accessories shampoo bandana treats items buy",
  about: "about bio story description highlights owner groomer photo picture team homepage about us",
  team: "team staff groomers employees groomer stylist bather assistant hire people workers seats calendar colour color who",
  rules: "service rules new pet first time questions breed weight size coat matted matting puppy kitten senior age aggressive bite biting anxiety behaviour behavior dog cat allow block restrict",
  faq: "faq questions answers frequently asked q&a help",
  amenities: "amenities features cage free cage-free parking locally owned supplies apple pay google pay android pay credit card debit cash e-transfer accessible certified fear free cats",
  gallery: "gallery photos pictures images videos before after slider captions portfolio work",
  reviews: "reviews testimonials google review link qr stars ratings feedback",
  contact: "contact phone number email address location map hide address city whatsapp whats app messages",
  social: "social media instagram facebook tiktok youtube links",
  timezone: "time zone timezone clock region",
  schedule: "schedule hours opening hours availability available working days open closed weekly calendar",
  account: "account delete remove close cancel data export download csv backup privacy gdpr personal information",
} as const;

function EditorBlock({
  id,
  keywords,
  shown,
  children,
}: {
  id: string;
  keywords: string;
  shown: boolean;
  children: React.ReactNode;
}) {
  // Also the section's search words in the groomer's language.
  const lang = useOwnerLanguage();
  return (
    <div data-block={id} data-keywords={lang === "en" ? keywords : `${keywords} ${ownerText(lang, keywords)}`} className={shown ? undefined : "hidden"}>
      {children}
    </div>
  );
}
