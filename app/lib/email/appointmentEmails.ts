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
  directionsUrl,
  formatMoney,
  mapsUrl,
  travelLine,
  type BookingTravel,
} from "@/app/lib/mobileService";
import {
  EmailBuilder,
  POWERED_BY,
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
function shopItemsCallout(e: EmailBuilder, customer: CustomerConfig, items: ShopLine[] | undefined, forBusiness: boolean) {
  if (!items?.length) return;
  const sym = currencySymbol(customer);
  const fmt = (n: number) => `${sym}${Number.isInteger(n) ? n : n.toFixed(2)}`;
  const lines = items.map((l) => `🛍 ${l.qty > 1 ? `${l.qty}× ` : ""}${l.name} · ${fmt(l.total)}`);
  lines.push(`Items total: ${fmt(linesTotal(items))}`);
  e.callout(
    lines.join("\n"),
    forBusiness ? "warning" : "info",
    forBusiness ? "Bring to this visit" : "Items we'll bring to your appointment"
  );
}

type Email = { subject: string; html: string; text: string };

const shortDate = (date: string, time: string) => {
  const d = new Date(`${date}T12:00:00Z`);
  const day = Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  return `${day}, ${formatTime(time)}`;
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

function appointmentRows(info: AppointmentInfo, pet: string, forBusiness: boolean) {
  return [
    ...(forBusiness
      ? ([
          ["Client", info.clientName],
          ["Email", info.clientEmail],
          ["Phone", info.clientPhone ? formatPhone(info.clientPhone) : undefined],
        ] as [string, string | undefined][])
      : []),
    ["Pet", pet && info.petType ? `${pet} (${PET_TYPE_LABEL[info.petType]})` : pet],
    ["Service", info.service],
    ["Date", formatDate(info.date)],
    ["Time", `${formatTime(info.time)}${info.timeZoneLabel ? ` (${info.timeZoneLabel})` : ""}`],
    ["Length", info.durationMinutes ? formatDuration(info.durationMinutes) : undefined],
    ...(!forBusiness ? ([["With", info.customer.businessName]] as [string, string][]) : []),
    ...travelRows(info.travel, forBusiness),
  ] as [string, string | null | undefined][];
}

/* "$6.50" / "No travel fee" / undefined when unknown. */
function feeText(t: BookingTravel): string | undefined {
  if (t.fee === undefined) return undefined;
  return t.fee > 0 ? formatMoney(t.fee, t.currency) : "No travel fee";
}

function travelRows(t: BookingTravel | null | undefined, forBusiness: boolean): [string, string | undefined][] {
  if (!t) return [];
  const fee = feeText(t);
  return [
    [forBusiness ? "Go to" : "Where", t.location],
    ...(forBusiness ? ([["Distance", travelLine(t) ?? "Couldn't be estimated, check the address"]] as [string, string][]) : []),
    ["Travel fee", fee ? `${fee}${t.fee ? " (estimate)" : ""}` : undefined],
  ];
}

/* How a client can reach the business: email and phone as links. */
function contactRich(customer: CustomerConfig): Rich | null {
  const email = customer.contact?.email?.trim();
  const phone = customer.contact?.phone?.trim();
  const parts: Rich[] = [];
  if (phone) parts.push(link(phone, `tel:${phone.replace(/[^\d+]/g, "")}`));
  if (email) parts.push(link(email, `mailto:${email}`));
  if (!parts.length) return null;
  return parts.length === 2 ? join(parts[0], " or ", parts[1]) : parts[0];
}

function clientFooter(customer: CustomerConfig, reason: string): Rich[] {
  const branded = !customer.entitlements?.removeBranding; // Pro removes it
  return [businessContactLine(customer), reason, branded ? POWERED_BY : null].filter(Boolean) as Rich[];
}

/* =====================================================
   1. New booking request -> business
===================================================== */

/* "New client" / "Returning client · 7 visits · ..." for the groomer. */
function clientHistoryCallout(e: EmailBuilder, customer: CustomerConfig, h: ClientStats & { tags: ClientTag[] }) {
  if (h.visits === 0 && h.noShows === 0) {
    e.callout(
      h.cancellations
        ? `First visit with you (they cancelled ${h.cancellations} booking${h.cancellations === 1 ? "" : "s"} before).`
        : "This is their first booking with you.",
      "success",
      "🆕 New client"
    );
    return;
  }
  const tags = TAG_ORDER.filter((t) => h.tags.includes(t) && t !== "new" && t !== "no_shows").map((t) => `${TAG_INFO[t].emoji} ${TAG_INFO[t].label}`);
  const sym = currencySymbol(customer);
  const facts = [
    `${h.visits} past visit${h.visits === 1 ? "" : "s"}`,
    h.firstVisit ? `client for ${clientFor(h.firstVisit)} (since ${monthYear(h.firstVisit)})` : "",
    h.spent > 0 ? `about ${sym}${Math.round(h.spent).toLocaleString("en-US")} spent` : "",
  ].filter(Boolean);
  const warn = [
    h.noShows ? `${h.noShows} no-show${h.noShows === 1 ? "" : "s"}` : "",
    h.cancellations ? `${h.cancellations} cancellation${h.cancellations === 1 ? "" : "s"}` : "",
  ].filter(Boolean);
  e.callout(
    [tags.join(" · "), facts.join(" · "), warn.length ? `⚠️ ${warn.join(", ")}` : ""].filter(Boolean).join("\n"),
    h.noShows ? "warning" : "info",
    "Returning client"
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
  const who = info.clientName?.trim() || info.clientEmail || "A client";
  const e = new EmailBuilder(
    themeFor(info.customer),
    `${who} wants ${info.service} on ${shortDate(info.date, info.time)}. Confirm with one tap.`
  );

  e.heading("New booking request");
  e.paragraph(bold(`**${who}** would like to book **${info.service}**${pet ? ` for **${pet}**` : ""}.`));
  if (info.clientHistory) clientHistoryCallout(e, info.customer, info.clientHistory);
  shopItemsCallout(e, info.customer, info.shopItems, true);
  if (info.petCare) {
    e.callout(
      petCareLines(info.petCare).join("\n"),
      info.petCare.healthIssues || info.petCare.difficulty === "hard" ? "warning" : "info",
      `About ${pet || "this pet"} (from your notes)`
    );
  }
  if (info.petProfileUrl) e.paragraph(join("🐾 ", link(`Open ${pet || "the pet"}'s profile`, info.petProfileUrl), " (history, vaccines, owner's notes)"));
  e.details(appointmentRows(info, pet, true));
  if (message) e.callout(message, "info", "Message from the client");
  if (info.travel) {
    e.callout(
      join(
        info.travel.driveMinutes
          ? `Your calendar will block about ${info.travel.driveMinutes} minutes of drive time before it. `
          : "We couldn't place this location on the map, so please check the address with the client. ",
        link("Open in Maps", mapsUrl(info.travel.location))
      ),
      "info",
      "Mobile visit"
    );
  }
  e.buttons([
    { label: "Confirm appointment", href: info.confirmUrl },
    { label: "Suggest another time", href: info.rescheduleUrl },
  ]);
  if (info.deposit) {
    e.callout(
      `${info.deposit.label}. When you confirm, the client's confirmation email includes your payment link.`,
      "info",
      "Deposit"
    );
  }
  if (info.agreedPolicyTitle) {
    e.small(`✓ The client agreed to your ${info.agreedPolicyTitle.toLowerCase()} when booking.`);
  }
  if (info.holdHours) {
    e.small(
      `We're holding this time for ${info.holdHours} hours so nobody else can book it. Confirm or suggest another time before then, or it opens up again.`
    );
  }
  e.small(
    "Confirming sends the client a confirmation and schedules their reminder. Reply to this email to message the client directly."
  );

  return {
    subject: clean(`New booking request: ${info.service} – ${who} – ${shortDate(info.date, info.time)}`),
    ...e.build({
      footer: ["You're receiving this because someone used your SimpleBookMe booking page.", POWERED_BY],
    }),
  };
}

/* =====================================================
   2. Confirmation -> client
===================================================== */

export function confirmationToClientEmail(info: AppointmentInfo): Email {
  const { customer } = info;
  const { pet, message } = splitPet(info);
  const business = customer.businessName || "the business";
  const petSite = isPetSite(customer);

  const e = new EmailBuilder(
    themeFor(customer),
    `${info.service} on ${shortDate(info.date, info.time)} is confirmed.`
  );

  e.heading(petSite && pet ? `${pet} is booked in` : "Your appointment is confirmed");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(
      petSite && pet
        ? `**${business}** has confirmed ${pet}'s appointment. Here are the details:`
        : `**${business}** has confirmed your appointment. Here are the details:`
    )
  );
  e.details(appointmentRows(info, pet, false));
  shopItemsCallout(e, customer, info.shopItems, false);
  if (message) e.callout(message, "info", "Your message");
  // How the groomer takes payment (only the methods they chose).
  const paySummary = petSite ? paymentSummary(customer) : null;
  if (paySummary) e.small(`💳 How to pay: ${paySummary}.`);

  if (info.travel) {
    e.callout(
      info.travel.fee
        ? `${business} will come to you. The travel fee is an estimate based on distance and is added to your service price.`
        : `${business} will come to you. Please make sure the address above is complete.`,
      "info",
      "Mobile visit"
    );
  }

  if (info.deposit) {
    e.callout(
      [info.deposit.label, info.deposit.policy].filter(Boolean).join("\n"),
      "warning",
      "Please pay your deposit to secure this appointment"
    );
    e.button("Pay deposit", info.deposit.url);
  }

  if (petSite && info.petProfileUrl) {
    e.callout(
      `Keep ${pet || "your pet"}'s details up to date: vaccinations, vet, health and anything we should know. You can open it any time from this email.`,
      "info",
      `${pet ? `${pet}'s` : "Your pet's"} profile`
    );
    e.button(`Open ${pet ? `${pet}'s` : "your pet's"} profile`, info.petProfileUrl);
  }

  if (petSite) {
    e.callout(
      "A short walk before the appointment helps most dogs settle. Let us know about any matting, skin sensitivities or behaviour we should be aware of.",
      "success",
      "Getting ready"
    );
  }

  const contact = contactRich(customer);
  e.subheading("Need to make a change?");
  e.paragraph(
    contact
      ? join(`Please contact ${business} at `, contact, ", or simply reply to this email.")
      : `Simply reply to this email to reach ${business}.`
  );
  if (info.cancelRequestUrl) e.paragraph(join("Can't make it? ", link("Request a cancellation", info.cancelRequestUrl), "."));
  e.small("You'll get a reminder the day before.");

  return {
    subject: clean(`Confirmed: ${info.service} with ${business} on ${shortDate(info.date, info.time)}`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you booked with ${business}.`) }),
  };
}

/* =====================================================
   3. Confirmation -> business
===================================================== */

export function confirmationToBusinessEmail(
  info: AppointmentInfo & { googleCalendarUrl: string; cancelUrl: string }
): Email {
  const { pet, message } = splitPet(info);
  const who = info.clientName?.trim() || info.clientEmail || "Client";
  const e = new EmailBuilder(
    themeFor(info.customer),
    `${who} · ${info.service} · ${shortDate(info.date, info.time)}. Added to your bookings.`
  );

  e.heading("Appointment confirmed");
  e.paragraph(
    "The client has been sent a confirmation, and a reminder is scheduled for the day before."
  );
  e.details(appointmentRows(info, pet, true));
  shopItemsCallout(e, info.customer, info.shopItems, true);
  if (message) e.callout(message, "info", "Message from the client");
  if (info.petProfileUrl) e.paragraph(join("🐾 ", link(`Open ${pet || "the pet"}'s profile`, info.petProfileUrl), " (history, vaccines, owner's notes)"));
  if (info.deposit) {
    e.callout(
      `The client was sent your deposit link (${info.deposit.label}). Once it shows up in your payment app, mark it as paid in Clients.`,
      "info",
      "Deposit"
    );
  }
  if (info.travel) {
    e.callout(
      join(
        "We'll email you when it's time to leave for this visit. ",
        link("Get directions", directionsUrl(info.travel.location))
      ),
      "info",
      "Mobile visit"
    );
  }
  e.button("Add to Google Calendar", info.googleCalendarUrl);
  e.small("Using Apple Calendar, Outlook or another app? Open the attached calendar file.");
  e.divider();
  e.small(
    join(
      "Need to cancel? ",
      link("Cancel this appointment", info.cancelUrl),
      " to free up the time on your booking page."
    )
  );

  return {
    subject: clean(`Appointment confirmed: ${info.service} – ${who} – ${shortDate(info.date, info.time)}`),
    ...e.build({
      footer: ["You're receiving this because you confirmed a booking on SimpleBookMe.", POWERED_BY],
    }),
  };
}

/* =====================================================
   4. Reminder -> client (day before)
===================================================== */

export function reminderEmail(info: AppointmentInfo): Email {
  const { customer } = info;
  const business = customer.businessName || "the business";
  const petSite = isPetSite(customer);
  const e = new EmailBuilder(
    themeFor(customer),
    `${info.service} with ${business}, ${shortDate(info.date, info.time)}.`
  );

  e.heading(petSite ? "See you and your pet soon" : "See you soon");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(bold(`This is a reminder of your upcoming appointment with **${business}**.`));
  e.details(appointmentRows(info, "", false));
  shopItemsCallout(e, customer, info.shopItems, false);
  if (petSite && info.petProfileUrl) {
    e.paragraph(join("🐾 Anything changed since last time? ", link(`Update ${info.petName?.trim() ? `${info.petName.trim()}'s` : "your pet's"} profile`, info.petProfileUrl), "."));
  }

  // Products the groomer recommends with this service (Shop, Pro).
  if (info.suggestedProducts?.length) {
    e.subheading(`Recommended for your ${info.service}`);
    e.small(`Add any of these and ${business} will bring them tomorrow. You pay for them with your groom.`);
    for (const p of info.suggestedProducts) {
      e.product({
        name: p.name,
        price: p.price,
        oldPrice: p.oldPrice,
        description: p.description,
        imageUrl: p.imageUrl,
        button: { label: "Add to my appointment", href: p.addUrl },
      });
    }
  }

  if (info.deposit && !info.depositPaid) {
    e.callout(
      [info.deposit.label, info.deposit.policy].filter(Boolean).join("\n"),
      "warning",
      // Scheduled in advance, so it can't know about later payments.
      "Haven't paid your deposit yet?"
    );
    e.button("Pay deposit", info.deposit.url);
  }

  const contact = contactRich(customer);
  e.subheading("Can't make it?");
  e.paragraph(
    contact
      ? join(`Please let ${business} know as soon as possible: `, contact, ", or reply to this email.")
      : `Please reply to this email to let ${business} know as soon as possible.`
  );
  if (info.cancelRequestUrl) e.paragraph(join("Or ", link("request a cancellation online", info.cancelRequestUrl), "."));

  return {
    subject: clean(`Reminder: ${info.service} with ${business} on ${shortDate(info.date, info.time)}`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you booked with ${business}.`) }),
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
  const business = customer.businessName || "us";
  const petSite = isPetSite(customer);
  const e = new EmailBuilder(
    themeFor(customer),
    `A quick review helps ${business} more than you might think.`
  );

  e.heading(petSite ? "How did the groom go?" : `How was your visit?`);
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    petSite
      ? `Thank you for trusting ${business} with your pet today. We hope they're feeling fresh and happy.`
      : `Thank you for choosing ${business} today. We hope everything went well.`
  );

  if (info.reviewUrl) {
    e.paragraph(
      "If you have a minute, a short review would mean a lot. It helps other people in the area find us."
    );
    e.button("Leave a review", info.reviewUrl);
    e.small("Something not right? Just reply to this email and we'll make it right.");
  } else {
    const contact = contactRich(customer);
    e.paragraph(
      contact
        ? join("We'd love to hear how it went. Reply to this email or reach us at ", contact, ".")
        : "We'd love to hear how it went. Just reply to this email."
    );
  }

  return {
    subject: clean(petSite ? `How did the groom go? A quick note from ${business}` : `How was your visit to ${business}?`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you had an appointment with ${business}.`) }),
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
  const business = customer.businessName || "your groomer";
  const pet = info.petName?.trim() || "";
  const since = info.weeksSince === 1 ? "a week" : `about ${info.weeksSince} weeks`;
  const e = new EmailBuilder(
    themeFor(customer),
    `${pet || "Your pet"} will be due for a groom next week. Book a time that suits you.`
  );

  e.heading(pet ? `Time for ${pet}'s next groom` : "Time for the next groom");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(
      `It's been ${since} since ${pet ? `${pet}'s` : "your pet's"} last visit with **${business}**, so ${
        pet || "they"
      } will be due for a groom next week.`
    )
  );
  e.paragraph(
    "Regular grooming keeps coats healthy and mat-free, and booking early gets you the time that suits you best."
  );
  if (info.bookingUrl) e.button("Book the next groom", info.bookingUrl);

  const contact = contactRich(customer);
  if (contact) e.small(join("Questions? Contact ", business, " at ", contact, "."));

  return {
    subject: clean(pet ? `${pet} is almost due for a groom` : "Time to book your pet's next groom"),
    ...e.build({
      footer: clientFooter(
        customer,
        `You're receiving this because you booked with ${business}. Don't want these reminders? Reply and let us know.`
      ),
    }),
  };
}


/* =====================================================
   7. Time to leave -> business (mobile visit)
===================================================== */

export function leaveReminderEmail(info: AppointmentInfo & { travel: BookingTravel; leaveByTime: string }): Email {
  const { pet } = splitPet(info);
  const who = info.clientName?.trim() || info.clientEmail || "your client";
  const t = info.travel;
  const drive = t.driveMinutes ? `about ${t.driveMinutes} min drive` : "drive time unknown";
  const e = new EmailBuilder(
    themeFor(info.customer),
    `Leave by ${formatTime(info.leaveByTime)} for ${who} at ${formatTime(info.time)} (${drive}).`
  );

  e.heading(`Leave by ${formatTime(info.leaveByTime)}`);
  e.paragraph(
    bold(
      `Your mobile appointment with **${who}**${pet ? ` (${pet})` : ""} starts at **${formatTime(info.time)}**. ${
        t.driveMinutes
          ? `It's ${travelLine(t)?.toLowerCase()}.`
          : "We couldn't estimate the drive, so allow extra time."
      }`
    )
  );
  e.details(appointmentRows(info, pet, true));
  e.button("Get directions", directionsUrl(t.location));
  e.small("Drive times are estimates without live traffic. Reply to this email to message the client.");

  return {
    subject: clean(`Time to leave: ${info.service} – ${who} at ${formatTime(info.time)}`),
    ...e.build({
      footer: ["You're receiving this because you have a mobile appointment booked through SimpleBookMe.", POWERED_BY],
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
  const business = customer.businessName || "Your groomer";
  const pet = info.petName?.trim();
  const onWay = info.kind === "on_my_way";
  const eta = info.etaTime ? formatTime(info.etaTime) : null;

  const e = new EmailBuilder(
    themeFor(customer),
    onWay
      ? `${business} is on the way${eta ? `, arriving around ${eta}` : ""}.`
      : `${business} is running about ${info.minutes} minutes late.`
  );

  if (onWay) {
    e.heading("We're on our way");
    if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
    e.paragraph(
      bold(
        `**${business}** is on the way${pet ? ` for ${pet}'s ${info.service}` : ` for your ${info.service}`} and should arrive in about **${info.minutes} minutes**${eta ? ` (around **${eta}**)` : ""}.`
      )
    );
    e.callout(
      pet
        ? `Please have ${pet} ready, with access to water and a power outlet if we need one. Thank you!`
        : "Please be ready for us, with access to water and a power outlet if we need one. Thank you!",
      "info",
      "Getting ready"
    );
  } else {
    e.heading("Running a little late");
    if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
    e.paragraph(
      bold(
        `Sorry, **${business}** is running about **${info.minutes} minutes** behind. Your ${info.service} at ${formatTime(info.time)} will start a little later${eta ? `, around **${eta}**` : ""}.`
      )
    );
    e.paragraph("Thank you for your patience. Reply to this email if the new time doesn't work for you.");
  }

  const contact = contactRich(customer);
  if (contact) e.small(join("Need to reach us? ", contact, "."));

  return {
    subject: clean(onWay ? `${business} is on the way${eta ? ` – arriving around ${eta}` : ""}` : `Running about ${info.minutes} minutes late – ${business}`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you have an appointment with ${business} today.`) }),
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
  const business = customer.businessName || "Your groomer";
  const pet = info.petName?.trim();
  const next = card.nextWeeks && card.nextWeeks > 0 ? card.nextWeeks : null;
  const nextDate = next
    ? new Date(new Date(`${info.date}T12:00:00Z`).getTime() + next * 7 * 86_400_000).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      })
    : null;

  const e = new EmailBuilder(
    themeFor(customer),
    `${pet ? `${pet}'s` : "Your pet's"} grooming report from ${business}${card.photos.length ? ", with photos" : ""}.`
  );

  e.heading(pet ? `${pet}'s grooming report` : "Your pet's grooming report");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(
      `Thank you for choosing **${business}**. Here's how ${pet ? `**${pet}**` : "your pet"}'s ${info.service.toLowerCase()} went on ${formatDate(info.date)}.`
    )
  );

  e.images(card.photos.slice(0, 3), pet ? `${pet} after grooming` : "After grooming");

  e.details([
    ["Coat", card.coat?.trim()],
    ["Behaviour", card.behaviour?.trim()],
  ]);
  if (card.notes?.trim()) e.callout(card.notes.trim(), "info", "Notes from your groomer");

  if (next) {
    e.callout(
      `We recommend the next groom in about ${next} week${next === 1 ? "" : "s"}${nextDate ? `, around ${nextDate}` : ""}, to keep the coat healthy and mat-free.`,
      "success",
      "Next groom"
    );
  }
  const buttons = [
    ...(info.bookingUrl ? [{ label: "Book the next groom", href: info.bookingUrl }] : []),
    ...(info.reviewUrl ? [{ label: "Leave a review", href: info.reviewUrl }] : []),
  ];
  if (buttons.length) e.buttons(buttons);

  const contact = contactRich(customer);
  if (contact) e.small(join("Questions about the groom? Reply to this email or contact ", contact, "."));

  return {
    subject: clean(pet ? `${pet}'s grooming report from ${business}` : `Your pet's grooming report from ${business}`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you had an appointment with ${business}.`) }),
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
  const business = customer.businessName || "your groomer";
  const pet = info.petName?.trim();
  const first = info.visits[0];
  const e = new EmailBuilder(
    themeFor(customer),
    `${pet ? `${pet}'s` : "Your"} next ${info.visits.length === 1 ? "groom is" : `${info.visits.length} grooms are`} booked with ${business}.`
  );

  e.heading(pet ? `${pet}'s next grooms are booked` : "Your next appointments are booked");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(
      `**${business}** has set up ${pet ? `${pet}'s` : "your"} **${info.service}** to repeat **every ${info.weeks} weeks**, so you never have to remember to book. ${info.visits.length === 1 ? "Your next visit is:" : "Your next visits are:"}`
    )
  );
  e.details(
    info.visits.map((v) => [
      formatDate(v.date),
      `${formatTime(v.time)}${info.timeZoneLabel ? ` (${info.timeZoneLabel})` : ""}`,
    ])
  );
  e.small("You'll get a reminder the day before each visit. Further visits are booked automatically and we'll let you know.");

  const contact = contactRich(customer);
  e.subheading("Need a different time, or want to stop?");
  e.paragraph(
    contact
      ? join(`Just reply to this email or contact ${business} at `, contact, ".")
      : `Just reply to this email and ${business} will sort it out.`
  );

  return {
    subject: clean(`Booked: ${info.service} every ${info.weeks} weeks${first ? ` – next on ${shortDate(first.date, first.time)}` : ""}`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you have repeat appointments with ${business}.`) }),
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
  const business = customer.businessName || "your groomer";
  const pet = info.petName?.trim();
  const e = new EmailBuilder(
    themeFor(customer),
    `A time just opened up on ${shortDate(info.date, info.time)}. Book it before someone else does.`
  );

  e.heading("A time just opened up");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(
      `You're on the waitlist with **${business}**, and a spot just became free${pet ? ` for ${pet}` : ""}: **${formatDate(info.date)} at ${formatTime(info.time)}**${info.service ? ` (${info.service})` : ""}.`
    )
  );
  e.paragraph("It goes to the first person who books it, so don't wait too long.");
  if (info.bookingUrl) e.button("Book this time", info.bookingUrl);
  e.small("Not a good time? You're still on the waitlist, and we'll email you if another spot opens up.");

  return {
    subject: clean(`A spot opened up: ${shortDate(info.date, info.time)} with ${business}`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you joined ${business}'s waitlist.`) }),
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
  const business = customer.businessName || "your groomer";
  const pet = info.petName?.trim();
  const e = new EmailBuilder(themeFor(customer), `Pay ${info.amountText} for ${pet ? `${pet}'s ` : ""}${info.service} securely online.`);

  e.heading("Your payment link");
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(`Thank you for choosing **${business}**. You can pay **${info.amountText}** for ${pet ? `${pet}'s ` : "your "}${info.service} securely online, and add a tip if you'd like.`)
  );
  e.button(`Pay ${info.amountText}`, info.payUrl);
  e.small("Payments are processed securely by Stripe and go directly to the business.");

  return {
    subject: clean(`Payment for ${info.service} – ${business}`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you had an appointment with ${business}.`) }),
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
  const who = info.clientName?.trim() || info.clientEmail;
  const total = info.items.reduce((s, i) => s + i.cents, 0);
  const e = new EmailBuilder(
    themeFor(info.customer),
    `${info.petName ? `${info.petName}'s` : "The"} ${info.service} is done. Review the invoice (${centsText(total, info.currency)}) and send it.`
  );
  e.heading("Review and send the invoice");
  e.paragraph(
    bold(`**${who}**${info.petName ? ` (${info.petName})` : ""} · ${info.service} · ${formatDate(info.date)} at ${formatTime(info.time)}.`)
  );
  e.details([...info.items.map((i) => [i.label, centsText(i.cents, info.currency)] as [string, string]), ["Total", centsText(total, info.currency)]]);
  e.button("Review & send", info.reviewUrl);
  e.small("Add or remove items (de-matting, nail trim, discount...), adjust the price, then send it to the client with your payment link. Nothing is sent until you click Send.");
  return {
    subject: clean(`Invoice ready to review: ${info.service} – ${who}`),
    ...e.build({ footer: ["You're receiving this because you had an appointment booked through SimpleBookMe.", POWERED_BY] }),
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
  const business = customer.businessName || "Your groomer";
  const total = centsText(info.totalCents, info.currency);
  const e = new EmailBuilder(themeFor(customer), `Your invoice from ${business}: ${total}.`);

  e.heading(`Invoice: ${total}`);
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(bold(`Thank you for choosing **${business}**. Here's your invoice for ${info.petName ? `${info.petName}'s ` : ""}${info.service}.`));
  e.details([...info.items.map((i) => [i.label, centsText(i.cents, info.currency)] as [string, string]), ["Total", total]]);
  if (info.note) e.callout(info.note, "info", "Note");

  if (info.totalCents > 0) {
    if (info.payUrl) {
      e.button(`Pay ${total}`, info.payUrl);
      if (!info.exactAmountInLink) e.small(`If the payment page asks for an amount, please enter ${total}.`);
    }
    if (info.instructions) e.callout(info.instructions, "info", info.payUrl ? "Other ways to pay" : "How to pay");
  }

  const contact = contactRich(customer);
  if (contact) e.small(join("Questions about this invoice? Reply to this email or contact ", contact, "."));
  return {
    subject: clean(`Invoice from ${business} – ${total}`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you had an appointment with ${business}.`) }),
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
  const business = customer.businessName || "your groomer";
  const pet = info.petName.trim() || "your pet";
  const e = new EmailBuilder(themeFor(customer), `Help ${business} get ready for ${pet}'s first groom.`);
  e.heading(`Tell us about ${pet}`);
  if (info.clientName) e.paragraph(`Hi ${info.clientName},`);
  e.paragraph(
    bold(
      `Thanks for booking ${pet}'s first groom with **${business}**. A few details help us plan the right groom and keep ${pet} safe and comfortable.`
    )
  );
  e.steps([
    "Vaccination records and expiry dates",
    "Your vet, and any health conditions or medications",
    "Allergies, preferred cut, and anything else we should know",
  ]);
  if (info.prefilled) e.small("We've already filled in what you told us when booking, so you only need to add the rest.");
  e.button(`Fill in ${pet}'s profile`, info.profileUrl);
  e.small(`It takes about 2 minutes. You can come back and update it any time; ${business} sees the same profile.`);
  return {
    subject: clean(`Tell us about ${pet} before the first groom`),
    ...e.build({ footer: clientFooter(customer, `You're receiving this because you booked with ${business}.`) }),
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
}): Email {
  const { customer, visits } = info;
  const n = visits.length;
  const day = formatDate(info.date);
  const e = new EmailBuilder(themeFor(customer), `${n} visit${n === 1 ? "" : "s"} today, first at ${formatTime(visits[0]?.time ?? "")}.`);
  e.heading(`Your day: ${day}`);
  e.paragraph(`${n} visit${n === 1 ? "" : "s"}, prepared ${info.preparedAt}. Keep this email: it opens even without signal.`);
  if (info.todayUrl) e.paragraph(join("For bookings or changes after that, ", link("open Today", info.todayUrl), "."));

  visits.forEach((v, i) => {
    e.divider();
    e.subheading(`${i + 1}. ${formatTime(v.time)}–${formatTime(v.endTime)} · ${v.petName || "Pet"}${v.clientName ? ` (${v.clientName})` : ""}`);
    const p = v.pet;
    e.details([
      ["Service", v.service],
      ["Phone", v.phone ? formatPhone(v.phone) : null],
      ["Address", v.location],
      ["Pet", [v.petType === "cat" ? "Cat" : v.petType === "dog" ? "Dog" : null, p.breed, p.size, p.coat].filter(Boolean).join(" · ") || null],
      ["Preferred cut", p.preferredCut],
      ["Allergies", p.allergies],
      ["Health", [p.medical, p.medications && `Medications: ${p.medications}`].filter(Boolean).join(" · ") || null],
      ["Behaviour", p.behaviour],
      ["Vet", p.vet],
      ["Total", v.total ? `${v.total}${v.depositPaid ? " (deposit paid)" : ""}` : null],
      ["Bring", v.shopItems.join(", ") || null],
    ]);
    if (v.location && v.mapsUrl) e.paragraph(link("Open in Maps", v.mapsUrl));
    if (v.vaccineAlert) e.callout(v.vaccineAlert, "warning");
    if (v.privateNotes.length) e.callout(v.privateNotes.join("\n"), "info", "Your notes");
    if (p.ownerNotes) e.callout(p.ownerNotes, "info", "From the owner");
    if (v.message) e.callout(v.message, "info", "Booking message");
  });

  e.divider();
  e.small(
    "Tip: download your area in Google Maps or Apple Maps once, so directions also work without signal. Phone calls and texts work with just cell signal."
  );
  e.small(info.settingsNote);
  return {
    subject: clean(`Your day: ${n} visit${n === 1 ? "" : "s"} on ${day}`),
    ...e.build({ footer: ["You're receiving this because you turned on the morning email in your SimpleBookMe editor.", POWERED_BY] }),
  };
}
