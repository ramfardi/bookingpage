import type { CustomerConfig } from "@/app/lib/customerConfig";
import { paymentSummary } from "@/app/lib/payMethods";
import type { ActiveDeposit } from "@/app/lib/deposit";
import { formatDuration } from "@/app/lib/bookingSlots";
import { PET_TYPE_LABEL, type PetType } from "@/app/lib/petType";
import { TAG_INFO, TAG_ORDER, clientFor, monthYear, type ClientStats, type ClientTag } from "@/app/lib/clientInsights";
import { currencySymbol } from "@/app/lib/servicePrice";
import { petCareLines, type PetCare } from "@/app/lib/petCare";
import { linesTotal, type ShopLine } from "@/app/lib/shop";
import { formatPhone } from "@/app/lib/phone";
import {
  appleDirectionsUrl,
  directionsUrl,
  displayLocation,
  formatMoney,
  mapsUrl,
  mobileEnabled,
  travelLine,
  type BookingTravel,
} from "@/app/lib/mobileService";
import { clientLanguage, intlLocale, pick, type ClientLanguage } from "@/app/lib/i18n";
import { emails, type EmailText } from "@/app/lib/i18n/text/emails";
import { shownEmail } from "@/app/lib/clientIdentity";
import { ownerLanguage, ownerLocale, ownerText, type OwnerLanguage } from "@/app/lib/i18n/owner";
import {
  EmailBuilder,
  escapeHtml,
  POWERED_BY,
  poweredBy,
  bold,
  businessContactLine,
  formatDate,
  formatTime,
  isPetSite,
  join,
  link,
  themeFor,
  type Rich,
} from "./template";

/*
 * Appointment emails: request (to the business), confirmation (to both),
 * reminder, review request and pet-grooming rebook reminder.
 * Each returns { subject, html, text }. Pet grooming sites get wording
 * about their pet; everything else is the same for every business.
 */

export type AppointmentInfo = {
  customer: CustomerConfig;
  service: string;
  date: string; // business-local YYYY-MM-DD
  time: string; // business-local HH:MM
  timeZoneLabel?: string;
  durationMinutes?: number;
  clientName?: string;
  clientEmail?: string;
  clientPhone?: string | null;
  petName?: string;
  petType?: PetType | null;
  /* The client agreed to this policy when booking (request email). */
  agreedPolicyTitle?: string | null;
  message?: string;
  /* Business asks for a deposit (their own payment link). */
  deposit?: ActiveDeposit | null;
  depositPaid?: boolean;
  /* Mobile service: client's location + estimated drive / fee. */
  travel?: BookingTravel | null;
  /* Team (app/lib/staff.ts): the groomer the visit is with. Only set when the site has a team. */
  groomer?: string | null;
  /* Shared pet profile link (app/lib/petProfileLinks.ts): the client's or the groomer's. */
  petProfileUrl?: string | null;
  /* Client emails: "Need to cancel?" request link (app/lib/cancelLinks.ts). */
  cancelRequestUrl?: string | null;
  /* Shop items added to this visit (the groomer brings them). */
  shopItems?: ShopLine[];
  /* Reminder: products the groomer suggests with this service, each with a one-tap add link. */
  suggestedProducts?: {
    name: string;
    price: string;
    oldPrice?: string | null;
    description?: string | null;
    imageUrl?: string | null;
    addUrl: string;
  }[];
};

/* "🛍 2× Oatmeal shampoo · $36" lines + total, for the shop items box. */
/* The groomer's language, for the rows only the groomer sees (ClientLanguage -> OwnerLanguage). */
const asOwner = (lang: ClientLanguage): OwnerLanguage => (lang === "fr" || lang === "es" ? lang : "en");

function shopItemsCallout(e: EmailBuilder, customer: CustomerConfig, items: ShopLine[] | undefined, forBusiness: boolean, t: EmailText = emails.en, lang: ClientLanguage = "en") {
  if (!items?.length) return;
  const sym = currencySymbol(customer);
  const fmt = (n: number) => `${sym}${Number.isInteger(n) ? n : n.toFixed(2)}`;
  const lines = items.map((l) => `🛍 ${l.qty > 1 ? `${l.qty}× ` : ""}${l.name} · ${fmt(l.total)}`);
  lines.push(t.itemsTotal(fmt(linesTotal(items))));
  e.callout(
    lines.join("\n"),
    forBusiness ? "warning" : "info",
    forBusiness ? ownerText(asOwner(lang), "Bring to this visit") : t.itemsBring
  );
}

type Email = { subject: string; html: string; text: string };

const shortDate = (date: string, time: string, lang: ClientLanguage = "en") => {
  const d = new Date(`${date}T12:00:00Z`);
  const day = Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString(intlLocale(lang), { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  return `${day}, ${formatTime(time, lang)}`;
};

/* A client email's language and wording (English for groomers and non-pet sites). */
const clientText = (customer: CustomerConfig) => {
  const lang = clientLanguage(customer);
  return { lang, t: pick(emails, lang) };
};

/* Subjects: no emoji, no ALL CAPS, no "!!!" — all spam-filter triggers. */
const clean = (s: string) => s.replace(/[\r\n]+/g, " ").trim().slice(0, 150);

/* "Pet: Bella\n..." prefix added by the booking API; shown as its own row. */
function splitPet(info: AppointmentInfo) {
  let pet = info.petName?.trim() || "";
  let message = info.message?.trim() || "";
  const m = /^Pet: (.+?)(?:\n|$)/.exec(message);
  if (m) {
    pet = pet || m[1].trim();
    message = message.slice(m[0].length).trim();
  }
  return { pet, message };
}

function appointmentRows(info: AppointmentInfo, pet: string, forBusiness: boolean, t: EmailText = emails.en, lang: ClientLanguage = "en") {
  const petType = info.petType ? (lang === "en" ? PET_TYPE_LABEL[info.petType] : t.petTypes[info.petType] ?? PET_TYPE_LABEL[info.petType]) : "";
  return [
    ...(forBusiness
      ? ([
          [ownerText(asOwner(lang), "Client"), info.clientName],
          [ownerText(asOwner(lang), "Email"), shownEmail(info.clientEmail) || undefined],
          [ownerText(asOwner(lang), "Phone"), info.clientPhone ? formatPhone(info.clientPhone) : undefined],
          [ownerText(asOwner(lang), "Groomer"), info.groomer ?? undefined],
        ] as [string, string | undefined][])
      : []),
    [t.rowPet, pet && petType ? `${pet} (${petType})` : pet],
    [t.rowService, info.service],
    [t.rowDate, formatDate(info.date, lang)],
    [t.rowTime, `${formatTime(info.time, lang)}${info.timeZoneLabel ? ` (${info.timeZoneLabel})` : ""}`],
    [t.rowLength, info.durationMinutes ? formatDuration(info.durationMinutes, lang) : undefined],
    ...(!forBusiness ? ([[t.rowWith, info.groomer ? `${info.groomer} · ${info.customer.businessName}` : info.customer.businessName]] as [string, string][]) : []),
    ...travelRows(info.travel, forBusiness, t, lang),
  ] as [string, string | null | undefined][];
}

/* "$6.50" / "No travel fee" / undefined when unknown. */
function feeText(t: BookingTravel, tx: EmailText = emails.en): string | undefined {
  if (t.fee === undefined) return undefined;
  return t.fee > 0 ? formatMoney(t.fee, t.currency) : tx.noTravelFee;
}

function travelRows(t: BookingTravel | null | undefined, forBusiness: boolean, tx: EmailText = emails.en, lang: ClientLanguage = "en"): [string, string | undefined][] {
  if (!t) return [];
  const fee = feeText(t, tx);
  // Groomer rows in the groomer's language ("About 5 km away · about 12 min drive").
  const ol = asOwner(lang);
  const line =
    ol === "en" || t.distance === undefined
      ? travelLine(t)
      : ownerText(ol, "About {d} {unit} away", { d: t.distance, unit: t.unit ?? "km" }) +
        (t.driveMinutes ? ` · ${ownerText(ol, "about {n} min drive", { n: t.driveMinutes })}` : "");
  return [
    [forBusiness ? ownerText(ol, "Go to") : tx.rowWhere, forBusiness ? displayLocation(t.location, tx.pinnedOnMap) : displayLocation(t.location, tx.pinnedOnMap)],
    ...(forBusiness ? ([[ownerText(ol, "Distance"), line ?? ownerText(ol, "Couldn't be estimated, check the address")]] as [string, string][]) : []),
    [tx.rowTravelFee, fee ? `${fee}${t.fee ? tx.estimateSuffix : ""}` : undefined],
  ];
}

/* How a client can reach the business: email and phone as links. */
/*
 * Owner / groomer emails, mobile visits: the client's location with
 * one-tap directions in Google Maps or Apple Maps, and a plain link to
 * forward (a teammate, a text message). Picked-on-map locations open at
 * the exact pin (mobileService mapTarget).
 */
export function locationBox(e: EmailBuilder, location: string | null | undefined, note?: string, lang: OwnerLanguage = "en") {
  const where = location?.trim();
  if (!where) return;
  const share = mapsUrl(where);
  const t = (en: string) => ownerText(lang, en);
  e.callout(
    join(
      // dir="auto": an Arabic address reads right to left inside the English email.
      { html: `<strong dir="auto" style="display:block;">${escapeHtml(displayLocation(where, t("pinned on map")))}</strong>`, text: `${displayLocation(where, t("pinned on map"))}\n` },
      link(t("Directions in Google Maps"), directionsUrl(where)),
      " · ",
      link("Apple Maps", appleDirectionsUrl(where)),
      `\n${t("Share this location:")} `,
      // The link itself as the text, so it can be copied or long-pressed to share.
      { html: `<a href="${escapeHtml(share)}" style="color:inherit;word-break:break-all;">${escapeHtml(share)}</a>`, text: share },
      ...(note ? ["\n", note] : [])
    ),
    "info",
    t("📍 Client location")
  );
}

/* The groomer's salon / studio address, or null when it's private or has no street. */
export function salonAddress(customer: CustomerConfig): string | null {
  const c = customer.contact;
  if (!c || c.hideAddress || !c.address?.trim()) return null;
  return [c.address, c.city, c.province].map((p) => p?.trim()).filter(Boolean).join(", ");
}

/*
 * Client emails, visits at the salon (not mobile): where to go, with
 * one-tap directions. Nothing when the address is private (hideAddress).
 */
function salonBox(e: EmailBuilder, customer: CustomerConfig, t: EmailText) {
  const where = salonAddress(customer);
  if (!where) return;
  e.callout(
    join(
      { html: `<strong dir="auto" style="display:block;">${escapeHtml(where)}</strong>`, text: `${where}\n` },
      `${t.salonDirections} `,
      link("Google Maps", directionsUrl(where)),
      " · ",
      link("Apple Maps", appleDirectionsUrl(where))
    ),
    "info",
    t.salonTitle
  );
}

function contactRich(customer: CustomerConfig, or = " or "): Rich | null {
  const email = customer.contact?.email?.trim();
  const phone = customer.contact?.phone?.trim();
  const parts: Rich[] = [];
  if (phone) parts.push(link(phone, `tel:${phone.replace(/[^\d+]/g, "")}`));
  if (email) parts.push(link(email, `mailto:${email}`));
  if (!parts.length) return null;
  return parts.length === 2 ? join(parts[0], or, parts[1]) : parts[0];
}

function clientFooter(customer: CustomerConfig, reason: string): Rich[] {
  const branded = !customer.entitlements?.removeBranding; // Pro removes it
  return [businessContactLine(customer), reason, branded ? poweredBy(clientLanguage(customer)) : null].filter(Boolean) as Rich[];
}

/* =====================================================
   1. New booking request -> business
===================================================== */

/* "New client" / "Returning client · 7 visits · ..." for the groomer. */
/* "2 years" / "2 ans" / "2 años" (clientFor in the groomer's language). */
function clientForText(firstVisit: string, lang: OwnerLanguage): string {
  if (lang === "en") return clientFor(firstVisit);
  const days = Math.floor((Date.now() - new Date(firstVisit).getTime()) / 86_400_000);
  const t = (en: string, n?: number) => ownerText(lang, en, n === undefined ? undefined : { n });
  if (days >= 730) return t("{n} years", Math.floor(days / 365));
  if (days >= 365) return t("1 year");
  if (days >= 60) return t("{n} months", Math.floor(days / 30));
  if (days >= 14) return t("{n} weeks", Math.floor(days / 7));
  return days <= 1 ? t("1 day") : t("{n} days", days);
}

function clientHistoryCallout(e: EmailBuilder, customer: CustomerConfig, h: ClientStats & { tags: ClientTag[] }, lang: OwnerLanguage = "en") {
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  if (h.visits === 0 && h.noShows === 0) {
    e.callout(
      h.cancellations
        ? ot(h.cancellations === 1 ? "First visit with you (they cancelled 1 booking before)." : "First visit with you (they cancelled {n} bookings before).", { n: h.cancellations })
        : ot("This is their first booking with you."),
      "success",
      ot("🆕 New client")
    );
    return;
  }
  const tags = TAG_ORDER.filter((t) => h.tags.includes(t) && t !== "new" && t !== "no_shows").map((t) => `${TAG_INFO[t].emoji} ${ot(TAG_INFO[t].label)}`);
  const sym = currencySymbol(customer);
  const since = lang === "en" ? monthYear : (iso: string) => new Date(iso).toLocaleDateString(ownerLocale(lang), { month: "short", year: "numeric", timeZone: "UTC" });
  const facts = [
    ot(h.visits === 1 ? "1 past visit" : "{n} past visits", { n: h.visits }),
    h.firstVisit ? ot("client for {time} (since {date})", { time: clientForText(h.firstVisit, lang), date: since(h.firstVisit) }) : "",
    h.spent > 0 ? ot("about {amount} spent", { amount: `${sym}${Math.round(h.spent).toLocaleString(ownerLocale(lang))}` }) : "",
  ].filter(Boolean);
  const warn = [
    h.noShows ? ot(h.noShows === 1 ? "1 no-show" : "{n} no-shows", { n: h.noShows }) : "",
    h.cancellations ? ot(h.cancellations === 1 ? "1 cancellation" : "{n} cancellations", { n: h.cancellations }) : "",
  ].filter(Boolean);
  e.callout(
    [tags.join(" · "), facts.join(" · "), warn.length ? `⚠️ ${warn.join(", ")}` : ""].filter(Boolean).join("\n"),
    h.noShows ? "warning" : "info",
    ot("Returning client")
  );
}

export function bookingRequestEmail(
  info: AppointmentInfo & {
    confirmUrl: string;
    rescheduleUrl: string;
    clientHistory?: (ClientStats & { tags: ClientTag[] }) | null;
    petCare?: PetCare | null; // the booked pet's card in Clients
    holdHours?: number; // the time is held for the client this long
  }
): Email {
  const { pet, message } = splitPet(info);
  // In the groomer's language (app/lib/i18n/owner.ts); the row labels come from the client email texts.
  const lang = ownerLanguage(info.customer);
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const tx = pick(emails, lang);
  const when = shortDate(info.date, info.time, lang);
  const who = info.clientName?.trim() || shownEmail(info.clientEmail) || ot("A client");
  const e = new EmailBuilder(
    themeFor(info.customer),
    ot("{who} wants {service} on {when}. Confirm with one tap.", { who, service: info.service, when })
  );

  e.heading(ot("New booking request"));
  e.paragraph(
    bold(
      pet
        ? ot("**{who}** would like to book **{service}** for **{pet}**.", { who, service: info.service, pet })
        : ot("**{who}** would like to book **{service}**.", { who, service: info.service })
    )
  );
  if (info.clientHistory) clientHistoryCallout(e, info.customer, info.clientHistory, lang);
  shopItemsCallout(e, info.customer, info.shopItems, true, tx, lang);
  if (info.petCare) {
    e.callout(
      petCareLines(info.petCare).join("\n"),
      info.petCare.healthIssues || info.petCare.difficulty === "hard" ? "warning" : "info",
      pet ? ot("About {pet} (from your notes)", { pet }) : ot("About this pet (from your notes)")
    );
  }
  if (info.petProfileUrl)
    e.paragraph(
      join("🐾 ", link(pet ? ot("Open {pet}'s profile", { pet }) : ot("Open the pet's profile"), info.petProfileUrl), ` ${ot("(history, vaccines, owner's notes)")}`)
    );
  e.details(appointmentRows(info, pet, true, tx, lang));
  if (message) e.callout(message, "info", ot("Message from the client"));
  if (info.travel) {
    locationBox(
      e,
      info.travel.location,
      info.travel.driveMinutes
        ? ot("Your calendar will block about {n} minutes of drive time before it.", { n: info.travel.driveMinutes })
        : ot("We couldn't place this location on the map, so please check the address with the client."),
      lang
    );
  } else if (mobileEnabled(info.customer)) {
    // Groomer with a van and a salon: say plainly this one is at the salon.
    e.small(ot("🏠 At your salon: no travel for this visit."));
  }
  e.buttons([
    { label: ot("Confirm appointment"), href: info.confirmUrl },
    { label: ot("Suggest another time"), href: info.rescheduleUrl },
  ]);
  if (info.deposit) {
    e.callout(
      `${info.deposit.label}. ${ot("When you confirm, the client's confirmation email includes your payment link.")}`,
      "info",
      ot("Deposit")
    );
  }
  if (info.agreedPolicyTitle) {
    e.small(ot("✓ The client agreed to your {policy} when booking.", { policy: info.agreedPolicyTitle.toLowerCase() }));
  }
  if (info.holdHours) {
    e.small(
      ot("We're holding this time for {n} hours so nobody else can book it. Confirm or suggest another time before then, or it opens up again.", { n: info.holdHours })
    );
  }
  e.small(
    ot("Confirming sends the client a confirmation and schedules their reminder. Reply to this email to message the client directly.")
  );

  return {
    subject: clean(ot("New booking request: {service} – {who} – {when}", { service: info.service, who, when })),
    ...e.build({
      lang,
      footer: [ot("You're receiving this because someone used your SimpleBookMe booking page."), POWERED_BY],
    }),
  };
}

/* =====================================================
   2. Confirmation -> client
===================================================== */

export function confirmationToClientEmail(info: AppointmentInfo): Email {
  const { customer } = info;
  const { pet, message } = splitPet(info);
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.theBusiness;
  const petSite = isPetSite(customer);

  const e = new EmailBuilder(themeFor(customer), t.confirmPreheader(info.service, shortDate(info.date, info.time, lang)));

  e.heading(petSite && pet ? t.confirmHeadingPet(pet) : t.confirmHeading);
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(petSite && pet ? t.confirmTextPet(business, pet) : t.confirmText(business)));
  e.details(appointmentRows(info, pet, false, t, lang));
  shopItemsCallout(e, customer, info.shopItems, false, t);
  if (message) e.callout(message, "info", t.yourMessage);
  // How the groomer takes payment (only the methods they chose).
  const paySummary = petSite ? paymentSummary(customer, lang === "en" ? undefined : t) : null;
  if (paySummary) e.small(t.howToPay(paySummary));

  if (info.travel) {
    e.callout(info.travel.fee ? t.comeToYouFee(business) : t.comeToYou(business), "info", t.mobileVisit);
  } else {
    // At the salon: where to go.
    salonBox(e, customer, t);
  }

  if (info.deposit) {
    e.callout([info.deposit.label, info.deposit.policy].filter(Boolean).join("\n"), "warning", t.payDepositTitle);
    e.button(t.payDeposit, info.deposit.url);
  }

  if (petSite && info.petProfileUrl) {
    e.callout(t.profileKeep(pet), "info", t.profileTitle(pet));
    e.button(t.profileOpen(pet), info.petProfileUrl);
  }

  if (petSite) e.callout(t.gettingReady, "success", t.gettingReadyTitle);

  const contact = contactRich(customer, t.or);
  e.subheading(t.needChange);
  e.paragraph(contact ? join(t.contactAt(business), contact, t.orReply) : t.replyToReach(business));
  if (info.cancelRequestUrl) e.paragraph(join(t.cantMake, link(t.requestCancel, info.cancelRequestUrl), "."));
  e.small(t.reminderDayBefore);

  return {
    subject: clean(t.confirmSubject(info.service, business, shortDate(info.date, info.time, lang))),
    ...e.build({ footer: clientFooter(customer, t.footBooked(business)), lang }),
  };
}

/* =====================================================
   3. Confirmation -> business
===================================================== */

export function confirmationToBusinessEmail(
  info: AppointmentInfo & { googleCalendarUrl: string; cancelUrl: string }
): Email {
  const { pet, message } = splitPet(info);
  // In the groomer's language (app/lib/i18n/owner.ts).
  const lang = ownerLanguage(info.customer);
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const tx = pick(emails, lang);
  const when = shortDate(info.date, info.time, lang);
  const who = info.clientName?.trim() || shownEmail(info.clientEmail) || ot("Client");
  const e = new EmailBuilder(
    themeFor(info.customer),
    ot("{who} · {service} · {when}. Added to your bookings.", { who, service: info.service, when })
  );

  e.heading(ot("Appointment confirmed"));
  e.paragraph(
    ot("The client has been sent a confirmation, and a reminder is scheduled for the day before.")
  );
  e.details(appointmentRows(info, pet, true, tx, lang));
  shopItemsCallout(e, info.customer, info.shopItems, true, tx, lang);
  if (message) e.callout(message, "info", ot("Message from the client"));
  if (info.petProfileUrl)
    e.paragraph(
      join("🐾 ", link(pet ? ot("Open {pet}'s profile", { pet }) : ot("Open the pet's profile"), info.petProfileUrl), ` ${ot("(history, vaccines, owner's notes)")}`)
    );
  if (info.deposit) {
    e.callout(
      ot("The client was sent your deposit link ({deposit}). Once it shows up in your payment app, mark it as paid in Clients.", { deposit: info.deposit.label }),
      "info",
      ot("Deposit")
    );
  }
  if (info.travel) locationBox(e, info.travel.location, ot("We'll email you when it's time to leave for this visit."), lang);
  else if (mobileEnabled(info.customer)) e.small(ot("🏠 At your salon: no travel for this visit."));
  e.button(ot("Add to Google Calendar"), info.googleCalendarUrl);
  e.small(ot("Using Apple Calendar, Outlook or another app? Open the attached calendar file."));
  e.divider();
  e.small(
    join(
      ot("Need to cancel? "),
      link(ot("Cancel this appointment"), info.cancelUrl),
      ot(" to free up the time on your booking page.")
    )
  );

  return {
    subject: clean(ot("Appointment confirmed: {service} – {who} – {when}", { service: info.service, who, when })),
    ...e.build({
      lang,
      footer: [ot("You're receiving this because you confirmed a booking on SimpleBookMe."), POWERED_BY],
    }),
  };
}

/* =====================================================
   4. Reminder -> client (day before)
===================================================== */

export function reminderEmail(info: AppointmentInfo): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.theBusiness;
  const petSite = isPetSite(customer);
  const e = new EmailBuilder(themeFor(customer), t.reminderPreheader(info.service, business, shortDate(info.date, info.time, lang)));

  e.heading(petSite ? t.reminderHeadingPet : t.reminderHeading);
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.reminderText(business)));
  e.details(appointmentRows(info, "", false, t, lang));
  // At the salon (not a mobile visit): where to go.
  if (!info.travel) salonBox(e, customer, t);
  shopItemsCallout(e, customer, info.shopItems, false, t);
  if (petSite && info.petProfileUrl) {
    e.paragraph(join(t.anythingChanged, link(t.updateProfile(info.petName?.trim() ?? ""), info.petProfileUrl), "."));
  }

  // Products the groomer recommends with this service (Shop, Pro).
  if (info.suggestedProducts?.length) {
    e.subheading(t.recommendedFor(info.service));
    e.small(t.addTheseTomorrow(business));
    for (const p of info.suggestedProducts) {
      e.product({
        name: p.name,
        price: p.price,
        oldPrice: p.oldPrice,
        description: p.description,
        imageUrl: p.imageUrl,
        button: { label: t.addToAppointment, href: p.addUrl },
      });
    }
  }

  if (info.deposit && !info.depositPaid) {
    e.callout(
      [info.deposit.label, info.deposit.policy].filter(Boolean).join("\n"),
      "warning",
      // Scheduled in advance, so it can't know about later payments.
      t.depositNotPaid
    );
    e.button(t.payDeposit, info.deposit.url);
  }

  const contact = contactRich(customer, t.or);
  e.subheading(t.cantMakeTitle);
  e.paragraph(contact ? join(t.letKnow(business), contact, t.orReplyShort) : t.replyLetKnow(business));
  if (info.cancelRequestUrl) e.paragraph(join(t.orWord, link(t.requestCancelOnline, info.cancelRequestUrl), "."));

  return {
    subject: clean(t.reminderSubject(info.service, business, shortDate(info.date, info.time, lang))),
    ...e.build({ footer: clientFooter(customer, t.footBooked(business)), lang }),
  };
}

/* =====================================================
   5. Review request -> client (1 hour after it ends)
===================================================== */

export function reviewRequestEmail(info: {
  customer: CustomerConfig;
  clientName?: string;
  reviewUrl?: string | null;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.us;
  const petSite = isPetSite(customer);
  const e = new EmailBuilder(themeFor(customer), t.reviewPreheader(business));

  e.heading(petSite ? t.reviewHeading : `How was your visit?`);
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(petSite ? t.reviewText(business) : `Thank you for choosing ${business} today. We hope everything went well.`);

  if (info.reviewUrl) {
    e.paragraph(t.reviewAsk);
    e.button(t.leaveReview, info.reviewUrl);
    e.small(t.reviewNotRight);
  } else {
    const contact = contactRich(customer, t.or);
    e.paragraph(contact ? join(t.reviewHowWent, contact, ".") : t.reviewHowWentReply);
  }

  return {
    subject: clean(petSite ? t.reviewSubject(business) : `How was your visit to ${business}?`),
    ...e.build({ footer: clientFooter(customer, t.footHad(business)), lang }),
  };
}

/* =====================================================
   6. Rebook reminder -> pet owner (pet grooming)
===================================================== */

export function rebookReminderEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  weeksSince: number;
  bookingUrl: string | null;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.yourGroomer;
  const pet = info.petName?.trim() || "";
  const e = new EmailBuilder(themeFor(customer), t.rebookPreheader(pet));

  e.heading(t.rebookHeading(pet));
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.rebookText(info.weeksSince, pet, business)));
  e.paragraph(t.rebookWhy);
  if (info.bookingUrl) e.button(t.bookNextGroom, info.bookingUrl);

  const contact = contactRich(customer, t.or);
  if (contact) e.small(join(t.questionsContact(business), contact, "."));

  return {
    subject: clean(t.rebookSubject(pet)),
    ...e.build({ footer: clientFooter(customer, t.footRebook(business)), lang }),
  };
}


/* =====================================================
   7. Time to leave -> business (mobile visit)
===================================================== */

export function leaveReminderEmail(info: AppointmentInfo & { travel: BookingTravel; leaveByTime: string }): Email {
  const { pet } = splitPet(info);
  // In the groomer's language (app/lib/i18n/owner.ts).
  const lang = ownerLanguage(info.customer);
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const tm = (time: string) => formatTime(time, lang);
  const who = info.clientName?.trim() || shownEmail(info.clientEmail) || ot("your client");
  const t = info.travel;
  const drive = t.driveMinutes ? ot("about {n} min drive", { n: t.driveMinutes }) : ot("drive time unknown");
  const e = new EmailBuilder(
    themeFor(info.customer),
    ot("Leave by {leave} for {who} at {time} ({drive}).", { leave: tm(info.leaveByTime), who, time: tm(info.time), drive })
  );

  e.heading(ot("Leave by {time}", { time: tm(info.leaveByTime) }));
  const line =
    lang === "en"
      ? travelLine(t)?.toLowerCase()
      : t.distance !== undefined
        ? ot("About {d} {unit} away", { d: t.distance, unit: t.unit ?? "km" }).toLowerCase() + (t.driveMinutes ? ` · ${ot("about {n} min drive", { n: t.driveMinutes })}` : "")
        : undefined;
  e.paragraph(
    bold(
      `${pet ? ot("Your mobile appointment with **{who}** ({pet}) starts at **{time}**.", { who, pet, time: tm(info.time) }) : ot("Your mobile appointment with **{who}** starts at **{time}**.", { who, time: tm(info.time) })} ${
        t.driveMinutes
          ? ot("It's {line}.", { line: line ?? "" })
          : ot("We couldn't estimate the drive, so allow extra time.")
      }`
    )
  );
  e.details(appointmentRows(info, pet, true, pick(emails, lang), lang));
  e.button(ot("Get directions"), directionsUrl(t.location));
  locationBox(e, t.location, undefined, lang);
  e.small(ot("Drive times are estimates without live traffic. Reply to this email to message the client."));

  return {
    subject: clean(ot("Time to leave: {service} – {who} at {time}", { service: info.service, who, time: tm(info.time) })),
    ...e.build({
      lang,
      footer: [ot("You're receiving this because you have a mobile appointment booked through SimpleBookMe."), POWERED_BY],
    }),
  };
}

/* =====================================================
   8. On my way / running late -> client (mobile, sent by the groomer)
===================================================== */

export function onTheWayEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service: string;
  time: string; // appointment, business-local HH:MM
  kind: "on_my_way" | "late";
  minutes: number;
  etaTime?: string | null; // business-local HH:MM
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.YourGroomer;
  const pet = info.petName?.trim() ?? "";
  const onWay = info.kind === "on_my_way";
  const eta = info.etaTime ? formatTime(info.etaTime, lang) : "";

  const e = new EmailBuilder(themeFor(customer), onWay ? t.onWayPreheader(business, eta) : t.latePreheader(business, info.minutes));

  if (onWay) {
    e.heading(t.onWayHeading);
    if (info.clientName) e.paragraph(t.hi(info.clientName));
    e.paragraph(bold(t.onWayText(business, pet, info.service, info.minutes, eta)));
    e.callout(t.onWayReady(pet), "info", t.gettingReadyTitle);
  } else {
    e.heading(t.lateHeading);
    if (info.clientName) e.paragraph(t.hi(info.clientName));
    e.paragraph(bold(t.lateText(business, info.minutes, info.service, formatTime(info.time, lang), eta)));
    e.paragraph(t.latePatience);
  }

  const contact = contactRich(customer, t.or);
  if (contact) e.small(join(t.needReach, contact, "."));

  return {
    subject: clean(onWay ? t.onWaySubject(business, eta) : t.lateSubject(business, info.minutes)),
    ...e.build({ footer: clientFooter(customer, t.footToday(business)), lang }),
  };
}

/* =====================================================
   9. Grooming report card -> client (after the visit)
===================================================== */

export type ReportCardInput = {
  photos: string[]; // https URLs, already uploaded (max 3)
  coat?: string | null; // e.g. "Some tangles behind ears"
  behaviour?: string | null; // e.g. "Calm, a bit nervous with the dryer"
  notes?: string | null; // anything else / tips for home
  nextWeeks?: number | null; // recommended next groom
};

export function reportCardEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service: string;
  date: string; // business-local YYYY-MM-DD of the visit
  card: ReportCardInput;
  bookingUrl?: string | null;
  reviewUrl?: string | null;
}): Email {
  const { customer, card } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.YourGroomer;
  const pet = info.petName?.trim() ?? "";
  const next = card.nextWeeks && card.nextWeeks > 0 ? card.nextWeeks : null;
  const nextDate = next
    ? new Date(new Date(`${info.date}T12:00:00Z`).getTime() + next * 7 * 86_400_000).toLocaleDateString(intlLocale(lang), {
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;

  const e = new EmailBuilder(themeFor(customer), t.reportPreheader(pet, business, card.photos.length > 0));

  e.heading(t.reportHeading(pet));
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.reportText(business, pet, info.service, formatDate(info.date, lang))));

  e.images(card.photos.slice(0, 3), t.afterGroomingAlt(pet));

  e.details([
    [t.rowCoat, card.coat?.trim()],
    [t.rowBehaviour, card.behaviour?.trim()],
  ]);
  if (card.notes?.trim()) e.callout(card.notes.trim(), "info", t.groomerNotes);

  if (next) e.callout(t.nextGroomText(next, nextDate ?? ""), "success", t.nextGroomTitle);
  const buttons = [
    ...(info.bookingUrl ? [{ label: t.bookNextGroom, href: info.bookingUrl }] : []),
    ...(info.reviewUrl ? [{ label: t.leaveReview, href: info.reviewUrl }] : []),
  ];
  if (buttons.length) e.buttons(buttons);

  const contact = contactRich(customer, t.or);
  if (contact) e.small(join(t.reportQuestions, contact, "."));

  return {
    subject: clean(t.reportSubject(pet, business)),
    ...e.build({ footer: clientFooter(customer, t.footHad(business)), lang }),
  };
}

/* =====================================================
   10. Recurring appointments -> client (new dates booked)
===================================================== */

export function recurringBookedEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service: string;
  weeks: number;
  visits: { date: string; time: string }[]; // business-local
  timeZoneLabel?: string;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.yourGroomer;
  const pet = info.petName?.trim() ?? "";
  const first = info.visits[0];
  const e = new EmailBuilder(themeFor(customer), t.recurringPreheader(pet, info.visits.length, business));

  e.heading(t.recurringHeading(pet));
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.recurringText(business, pet, info.service, info.weeks, info.visits.length)));
  e.details(
    info.visits.map((v) => [
      formatDate(v.date, lang),
      `${formatTime(v.time, lang)}${info.timeZoneLabel ? ` (${info.timeZoneLabel})` : ""}`,
    ])
  );
  e.small(t.recurringNote);

  const contact = contactRich(customer, t.or);
  e.subheading(t.recurringChange);
  e.paragraph(contact ? join(t.recurringReplyContact(business), contact, ".") : t.recurringReply(business));

  return {
    subject: clean(t.recurringSubject(info.service, info.weeks, first ? shortDate(first.date, first.time, lang) : "")),
    ...e.build({ footer: clientFooter(customer, t.footRepeat(business)), lang }),
  };
}

/* =====================================================
   11. Waitlist: a time opened up -> client
===================================================== */

export function waitlistOpeningEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service?: string;
  date: string;
  time: string;
  bookingUrl?: string | null;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.yourGroomer;
  const pet = info.petName?.trim() ?? "";
  const e = new EmailBuilder(themeFor(customer), t.waitlistPreheader(shortDate(info.date, info.time, lang)));

  e.heading(t.waitlistHeading);
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.waitlistText(business, pet, formatDate(info.date, lang), formatTime(info.time, lang), info.service ?? "")));
  e.paragraph(t.waitlistHurry);
  if (info.bookingUrl) e.button(t.bookThisTime, info.bookingUrl);
  e.small(t.waitlistStill);

  return {
    subject: clean(t.waitlistSubject(shortDate(info.date, info.time, lang), business)),
    ...e.build({ footer: clientFooter(customer, t.footWaitlist(business)), lang }),
  };
}

/* =====================================================
   12. Payment request -> client (pay link, tip on the pay page)
===================================================== */

export function paymentRequestEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service: string;
  amountText: string; // "$91.30"
  payUrl: string;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.yourGroomer;
  const pet = info.petName?.trim() ?? "";
  const e = new EmailBuilder(themeFor(customer), t.payPreheader(info.amountText, pet, info.service));

  e.heading(t.payHeading);
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.payText(business, info.amountText, pet, info.service)));
  e.button(t.payButton(info.amountText), info.payUrl);
  e.small(t.payStripe);

  return {
    subject: clean(t.paySubject(info.service, business)),
    ...e.build({ footer: clientFooter(customer, t.footHad(business)), lang }),
  };
}

/* =====================================================
   13. Invoice ready -> owner (after the visit), and invoice -> client
===================================================== */

const centsText = (cents: number, currency = "usd") =>
  `${cents < 0 ? "−" : ""}${currency === "eur" ? "€" : currency === "gbp" ? "£" : "$"}${(Math.abs(cents) / 100).toFixed(2)}`;

export function invoiceReadyEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  clientEmail: string;
  petName?: string | null;
  service: string;
  date: string;
  time: string;
  items: { label: string; cents: number }[];
  currency?: string;
  reviewUrl: string;
}): Email {
  // In the groomer's language (app/lib/i18n/owner.ts).
  const lang = ownerLanguage(info.customer);
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const who = info.clientName?.trim() || info.clientEmail;
  const total = info.items.reduce((s, i) => s + i.cents, 0);
  const amount = centsText(total, info.currency);
  const e = new EmailBuilder(
    themeFor(info.customer),
    info.petName
      ? ot("{pet}'s {service} is done. Review the invoice ({amount}) and send it.", { pet: info.petName, service: info.service, amount })
      : ot("The {service} is done. Review the invoice ({amount}) and send it.", { service: info.service, amount })
  );
  e.heading(ot("Review and send the invoice"));
  e.paragraph(
    bold(
      `**${who}**${info.petName ? ` (${info.petName})` : ""} · ${info.service} · ${ot("{date} at {time}", { date: formatDate(info.date, lang), time: formatTime(info.time, lang) })}.`
    )
  );
  e.details([...info.items.map((i) => [i.label, centsText(i.cents, info.currency)] as [string, string]), [ot("Total"), amount]]);
  e.button(ot("Review & send"), info.reviewUrl);
  e.small(ot("Add or remove items (de-matting, nail trim, discount...), adjust the price, then send it to the client with your payment link. Nothing is sent until you click Send."));
  return {
    subject: clean(ot("Invoice ready to review: {service} – {who}", { service: info.service, who })),
    ...e.build({ lang, footer: [ot("You're receiving this because you had an appointment booked through SimpleBookMe."), POWERED_BY] }),
  };
}

export function invoiceEmail(info: {
  customer: CustomerConfig;
  clientName?: string | null;
  petName?: string | null;
  service: string;
  items: { label: string; cents: number }[];
  totalCents: number;
  currency?: string;
  note?: string | null;
  payUrl?: string | null;
  instructions?: string | null;
  exactAmountInLink: boolean;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.YourGroomer;
  const total = centsText(info.totalCents, info.currency);
  const e = new EmailBuilder(themeFor(customer), t.invoicePreheader(business, total));

  e.heading(t.invoiceHeading(total));
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.invoiceText(business, info.petName?.trim() ?? "", info.service)));
  e.details([...info.items.map((i) => [i.label, centsText(i.cents, info.currency)] as [string, string]), [t.rowTotal, total]]);
  if (info.note) e.callout(info.note, "info", t.note);

  if (info.totalCents > 0) {
    if (info.payUrl) {
      e.button(t.payButton(total), info.payUrl);
      if (!info.exactAmountInLink) e.small(t.enterAmount(total));
    }
    if (info.instructions) e.callout(info.instructions, "info", info.payUrl ? t.otherWays : t.howToPayTitle);
  }

  const contact = contactRich(customer, t.or);
  if (contact) e.small(join(t.invoiceQuestions, contact, "."));
  return {
    subject: clean(t.invoiceSubject(business, total)),
    ...e.build({ footer: clientFooter(customer, t.footHad(business)), lang }),
  };
}

/* =====================================================
   Shared pet profile
===================================================== */

/* -> client, after a new pet's first booking is confirmed. */
export function petProfileRequestEmail(info: {
  customer: CustomerConfig;
  clientName?: string;
  petName: string;
  prefilled: boolean;
  profileUrl: string;
}): Email {
  const { customer } = info;
  const { lang, t } = clientText(customer);
  const business = customer.businessName || t.yourGroomer;
  const pet = info.petName.trim() || { en: "your pet", es: "tu mascota", pt: "seu pet", de: "Ihr Tier", fr: "votre animal", ar: "حيوانك الأليف" }[lang];
  const e = new EmailBuilder(themeFor(customer), t.profilePreheader(business, pet));
  e.heading(t.profileHeading(pet));
  if (info.clientName) e.paragraph(t.hi(info.clientName));
  e.paragraph(bold(t.profileText(pet, business)));
  e.steps(t.profileSteps);
  if (info.prefilled) e.small(t.profilePrefilled);
  e.button(t.profileFill(pet), info.profileUrl);
  e.small(t.profileTime(business));
  return {
    subject: clean(t.profileSubject(pet)),
    ...e.build({ footer: clientFooter(customer, t.footBooked(business)), lang }),
  };
}

/* -> groomer, when the pet's owner changes the profile. */
export function petProfileUpdatedEmail(info: {
  customer: CustomerConfig;
  petName: string;
  clientEmail: string;
  changes: string[];
  profileUrl: string;
  isNew: boolean;
}): Email {
  const e = new EmailBuilder(themeFor(info.customer), `${info.petName}'s owner ${info.isNew ? "filled in" : "updated"} the pet profile.`);
  e.heading(`${info.petName}'s profile was ${info.isNew ? "filled in" : "updated"}`);
  e.paragraph(bold(`**${info.clientEmail}** ${info.isNew ? "filled in" : "changed"} ${info.petName}'s profile:`));
  e.callout(info.changes.slice(0, 30).join("\n"), "info", "What changed");
  e.button("Open the profile", info.profileUrl);
  e.small("Your private notes (difficulty, health issues, groom time) are never shown to the client.");
  return {
    subject: clean(`${info.petName}'s profile was ${info.isNew ? "filled in" : "updated"} by the owner`),
    ...e.build({ footer: ["You're receiving this because a client updated their pet's profile on your SimpleBookMe site.", POWERED_BY] }),
  };
}

/* =====================================================
   "My day" morning email -> groomer (Pro, opt-in)
===================================================== */

export function dayPlanEmail(info: {
  customer: CustomerConfig;
  date: string; // YYYY-MM-DD
  preparedAt: string; // "9:00 PM yesterday"
  visits: import("@/app/lib/dayPlan").DayVisit[];
  todayUrl: string | null; // offline Today screen, when it's on
  settingsNote: string;
  groomer?: { name: string; dayUrl: string }; // team: a groomer's own email, with their "My day" link
}): Email {
  const { customer, visits } = info;
  // In the salon owner's language (app/lib/i18n/owner.ts), also for groomers' copies.
  const lang = ownerLanguage(customer);
  const ot = (en: string, vars?: Record<string, string | number>) => ownerText(lang, en, vars);
  const tm = (time: string) => formatTime(time, lang);
  const n = visits.length;
  const day = formatDate(info.date, lang);
  const visitsText = ot(n === 1 ? "1 visit" : "{n} visits", { n });
  const e = new EmailBuilder(themeFor(customer), ot("{visits} today, first at {time}.", { visits: visitsText, time: tm(visits[0]?.time ?? "") }));
  e.heading(info.groomer ? ot("{name}, your day: {date}", { name: info.groomer.name, date: day }) : ot("Your day: {date}", { date: day }));
  e.paragraph(ot("{visits}, prepared {when}. Keep this email: it opens even without signal.", { visits: visitsText, when: info.preparedAt }));
  if (info.groomer) e.paragraph(join(ot("For bookings or changes after that, "), link(ot("open My day"), info.groomer.dayUrl), "."));
  else if (info.todayUrl) e.paragraph(join(ot("For bookings or changes after that, "), link(ot("open Today"), info.todayUrl), "."));

  visits.forEach((v, i) => {
    e.divider();
    e.subheading(`${i + 1}. ${tm(v.time)}–${tm(v.endTime)} · ${v.petName || ot("Pet")}${v.clientName ? ` (${v.clientName})` : ""}`);
    const p = v.pet;
    e.details([
      [ot("Service"), v.service],
      [ot("Groomer"), info.groomer ? null : v.groomer],
      [ot("Phone"), v.phone ? formatPhone(v.phone) : null],
      [ot("Address"), v.location ? displayLocation(v.location, ot("pinned on map")) : null],
      [ot("Pet"), [v.petType === "cat" ? ot("Cat") : v.petType === "dog" ? ot("Dog") : null, p.breed, p.size, p.coat].filter(Boolean).join(" · ") || null],
      [ot("Preferred cut"), p.preferredCut],
      [ot("Allergies"), p.allergies],
      [ot("Health"), [p.medical, p.medications && `${ot("Medications:")} ${p.medications}`].filter(Boolean).join(" · ") || null],
      [ot("Behaviour"), p.behaviour],
      [ot("Vet"), p.vet],
      [ot("Total"), v.total ? `${v.total}${v.depositPaid ? ` ${ot("(deposit paid)")}` : ""}` : null],
      [ot("Bring"), v.shopItems.join(", ") || null],
    ]);
    locationBox(e, v.location, undefined, lang);
    if (v.vaccineAlert) e.callout(v.vaccineAlert, "warning");
    if (v.privateNotes.length) e.callout(v.privateNotes.join("\n"), "info", info.groomer ? ot("Salon notes") : ot("Your notes"));
    if (p.ownerNotes) e.callout(p.ownerNotes, "info", ot("From the owner"));
    if (v.message) e.callout(v.message, "info", ot("Booking message"));
  });

  e.divider();
  e.small(
    ot("Tip: download your area in Google Maps or Apple Maps once, so directions also work without signal. Phone calls and texts work with just cell signal.")
  );
  e.small(info.settingsNote);
  return {
    subject: clean(ot("Your day: {visits} on {date}", { visits: visitsText, date: day })),
    ...e.build({
      lang,
      footer: [
        info.groomer
          ? ot("You're receiving this because {name} added you to their team.", { name: customer.businessName || ot("your salon") })
          : ot("You're receiving this because you turned on the morning email in your SimpleBookMe editor."),
        POWERED_BY,
      ],
    }),
  };
}
