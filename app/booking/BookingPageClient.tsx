"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useHostConfig,
  type HostConfigProps,
} from "@/app/lib/useHostConfig";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import TimePicker from "@/components/booking/TimePicker";
import DepositNotice from "@/components/booking/DepositNotice";
import AgreementCheckbox from "@/components/booking/AgreementCheckbox";
import WaitlistForm from "@/components/booking/WaitlistForm";
import { activeDeposit } from "@/app/lib/deposit";
import MobileLocationField, {
  MobileBanner,
  serviceOptionLabel,
  type ClientLocation,
} from "@/components/booking/MobileLocationField";
import { clientChoosesVisit, isMobileService, mobileEnabled, type VisitChoice } from "@/app/lib/mobileService";
import { joinCombo, selectedFromParam } from "@/app/lib/serviceCombo";
import { formatDuration, getServiceDuration } from "@/app/lib/bookingSlots";
import { servicePrice, currencySymbol } from "@/app/lib/servicePrice";
import { linesTotal, parseSelection, selectionParam, shopLines } from "@/app/lib/shop";
import { smsPlatformOn } from "@/components/pet/SmsSettings";
import { onlineBooking, textOnly } from "@/app/lib/messaging";
import { onlySpecies } from "@/app/lib/petKinds";
import { noteRemoved, saveSelection, unnoteRemoved } from "@/app/lib/bookingSelection";
import NewPetCheck from "@/components/booking/NewPetCheck";
import GroomerPicker from "@/components/booking/GroomerPicker";
import { bookableGroomers, clientsChoose, groomerDoes } from "@/app/lib/staff";
import { splitCombo } from "@/app/lib/serviceCombo";
import { clientLanguage, pick } from "@/app/lib/i18n";
import { booking } from "@/app/lib/i18n/text/booking";
import type { IntakeAnswers } from "@/app/lib/serviceRules";

/* Something to fix before sending: the text, and the field it's about (name, or null). */
type FormIssue = { text: string; target: string | null };

type DirectBusinessContact = {
  businessName: string | null;
  phone: string | null;
  email: string | null;
};

export default function BookingPage(props: HostConfigProps) {
  // SEO: customer resolved on the server (page.tsx), so the booking
  // form is in the HTML. customerKey (needed to submit) still comes
  // from the browser lookup inside useHostConfig, as before.
  const { customer, mode, customerKey } = useHostConfig(props);
  const router = useRouter();
  const isPet = mode === "client" && (customer as CustomerConfig | null)?.templateId === "pet";

  const [submitted, setSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [savingCard, setSavingCard] = useState(false);
  const [loading, setLoading] = useState(false);
  // Service done at home or at the salon: the client's choice (home by default).
  const [visitChoice, setVisitChoice] = useState<VisitChoice>("mobile");
  // What to fix before the booking can be sent (shown above the button).
  const [issues, setIssues] = useState<FormIssue[]>([]);
  const formRef = useRef<HTMLFormElement | null>(null);
  const issuesRef = useRef<HTMLDivElement | null>(null);


  /*
   * Set when the site's email quota has been reached or when
   * quota checking is temporarily unavailable.
   */
  const [
    directBusinessContact,
    setDirectBusinessContact,
  ] = useState<DirectBusinessContact | null>(null);

  const [
    bookingUnavailableMessage,
    setBookingUnavailableMessage,
  ] = useState("");

  // Bumped to reload open times after a failed request.
  const [slotRefresh, setSlotRefresh] = useState(0);

  // Mobile service: the client's estimated drive time (from their location).
  const [driveMinutes, setDriveMinutes] = useState(0);
  // Mobile: the client's zone days + approximate point (from their address).
  const [clientLocation, setClientLocation] = useState<ClientLocation | null>(null);

  // Controlled service selection
  const [selectedService, setSelectedService] =
    useState<string>("");
  // The client removed every service on this page (shows "Choose services").
  const clearedRef = useRef(false);
  const [cleared, setCleared] = useState(false);
  // Shop items added on the Services page (?items=id:2,id2:1).
  const [shopSel, setShopSel] = useState<Record<string, number>>({});
  // Pet grooming: "first groom with us?" answered, plus the new pet's
  // answers when Service rules are on.
  const [petCheck, setPetCheck] = useState<{ done: boolean; answers: IntakeAnswers | null; firstVisit: boolean }>({ done: false, answers: null, firstVisit: false });
  // Team: the groomer the client picked (null = anyone available), remembered on this device.
  const [groomerId, setGroomerId] = useState<string | null>(null);
  const groomerKey = `sbm_groomer:${(customer as CustomerConfig | null)?.siteId ?? ""}`;
  useEffect(() => {
    try {
      const saved = localStorage.getItem(groomerKey);
      if (saved) setGroomerId(saved);
    } catch {
      // Private mode: nothing remembered.
    }
  }, [groomerKey]);
  const chooseGroomer = (id: string | null) => {
    setGroomerId(id);
    try {
      if (id) localStorage.setItem(groomerKey, id);
      else localStorage.removeItem(groomerKey);
    } catch {
      // Private mode.
    }
  };
  useEffect(() => {
    setShopSel(parseSelection(new URLSearchParams(window.location.search).get("items")));
  }, []);

// Preselect service when coming from the pricing page
useEffect(() => {
  if (!customer || mode !== "client") {
    return;
  }

  const serviceFromUrl =
    new URLSearchParams(window.location.search).get("service");

  const customerConfig =
    customer as CustomerConfig;

  // Pet grooming: no service drop-down. The services come from the
  // Services page (one or several, "A + B"); without any, go pick them.
  if (customerConfig.templateId === "pet") {
    if (clearedRef.current) return; // the client removed everything: stay here
    const picked = selectedFromParam(customerConfig, serviceFromUrl);
    if (picked.length) {
      const items = parseSelection(new URLSearchParams(window.location.search).get("items"));
      setSelectedService(joinCombo(picked));
      // Same picks on the Services page; they were picked again, so not "removed".
      unnoteRemoved("services", picked);
      unnoteRemoved("items", Object.keys(items));
      saveSelection(joinCombo(picked), selectionParam(items));
    } else router.replace("/pricing");
    return;
  }

  if (!serviceFromUrl) {
    return;
  }

  const services =
    customerConfig.services || [];

  // Only preselect a service that actually exists
  if (services.includes(serviceFromUrl)) {
    setSelectedService(serviceFromUrl);
  }
}, [customer, mode]);

  useEffect(() => {
    if (!customer || mode !== "client") {
      return;
    }

    const customerConfig =
      customer as CustomerConfig;

    // Pet grooming: the selection is checked when read from the link.
    if (customerConfig.templateId === "pet") {
      return;
    }

    const services =
      customerConfig.services || [];

    if (
      selectedService &&
      !services.includes(selectedService)
    ) {
      setSelectedService("");
    }
  }, [customer, mode, selectedService]);

  // Booking page is client-only
  if (mode !== "client") {
    return null;
  }

  const customerConfig =
    customer as CustomerConfig;
  // Pet grooming sites can show clients another language; everyone else is English.
  const lang = clientLanguage(customerConfig);
  const bx = pick(booking, lang);
  // Server messages are English: other languages use their own wording.
  const serverText = (text?: string | null) => (lang === "en" ? text : null);
  // The site's ID: from the page itself, or the browser lookup if that's all we have.
  const siteKey = customerConfig.siteId || customerKey;

  // Team (app/lib/staff.ts): "Choose your groomer". A remembered groomer who
  // left, or doesn't do the chosen service, falls back to anyone available.
  const groomers = isPet ? bookableGroomers(customerConfig, customerConfig.entitlements?.staffSeats) : [];
  const showGroomers = isPet && clientsChoose(customerConfig, groomers);
  const serviceParts = splitCombo(customerConfig, selectedService);
  const groomersForService = new Set(
    groomers.filter((g) => !selectedService || groomerDoes(g, serviceParts.length ? serviceParts : [selectedService], customerConfig.pricing?.items)).map((g) => g.id)
  );
  const staffChoice = showGroomers && groomerId && groomersForService.has(groomerId) ? groomerId : null;

  /* Pet grooming: change the picked services / items without leaving the page. */
  const servicesHref = (services: string, items: Record<string, number>) => {
    const q = new URLSearchParams();
    if (services) q.set("service", services);
    const it = selectionParam(items);
    if (it) q.set("items", it);
    const qs = q.toString();
    const path = typeof window === "undefined" ? "/booking" : window.location.pathname;
    const page = path.endsWith("/booking") ? `${path.slice(0, -"/booking".length)}/pricing` : "/pricing";
    return `${page}${qs ? `?${qs}` : ""}`;
  };
  const keepInUrl = (services: string, items: Record<string, number>) => {
    const q = new URLSearchParams(window.location.search);
    if (services) q.set("service", services);
    else q.delete("service");
    const it = selectionParam(items);
    if (it) q.set("items", it);
    else q.delete("items");
    window.history.replaceState(null, "", `${window.location.pathname}?${q.toString()}`);
    // The Services page shows the same picks (also after the back button).
    saveSelection(services, it);
  };
  function removeService(name: string) {
    noteRemoved("services", name);
    const rest = selectedFromParam(customerConfig, selectedService).filter((s) => s !== name);
    if (!rest.length) {
      // Nothing left: stay here and offer to pick services again.
      clearedRef.current = true;
      setCleared(true);
      setSelectedService("");
      keepInUrl("", shopSel);
      return;
    }
    const next = joinCombo(rest);
    setSelectedService(next);
    keepInUrl(next, shopSel);
  }
  function removeItem(id: string) {
    noteRemoved("items", id);
    const next = { ...shopSel };
    delete next[id];
    setShopSel(next);
    keepInUrl(selectedService, next);
  }

  /*
   * What to fix before sending, in plain words (the browser's own bubbles
   * point at hidden fields, e.g. the chosen time). Each item jumps to its
   * field; the fields get a red outline (aria-invalid).
   */
  function fieldIssues(form: HTMLFormElement): FormIssue[] {
    const out: FormIssue[] = [];
    const seen = new Set<string>();
    for (const node of Array.from(form.elements)) {
      const el = node as HTMLInputElement;
      if (!el.name || !el.validity || el.validity.valid || seen.has(el.name)) continue;
      seen.add(el.name);
      const own = el.validity.customError ? el.validationMessage : "";
      const text =
        el.name === "service"
          ? bx.fixService
          : el.name === "client_location"
            ? own || bx.fixLocation
            : el.name === "preferred_date"
              ? bx.fixDate
              : el.name === "preferred_time"
                ? bx.fixTime
                : el.name === "email"
                  ? el.validity.typeMismatch
                    ? bx.fixEmailFormat
                    : bx.fixEmail
                  : el.name === "agreement"
                    ? bx.fixAgreement
                    : el.name === "customer_phone"
                    ? bx.fixPhone
                    : own || bx.fixField;
      out.push({ text, target: el.name });
    }
    // The chosen time is a read-only field, which the browser never checks.
    const date = form.elements.namedItem("preferred_date") as HTMLInputElement | null;
    const time = form.elements.namedItem("preferred_time") as HTMLInputElement | null;
    if (date?.value && !time?.value && !seen.has("preferred_time")) {
      const at = out.findIndex((i) => i.target === "preferred_date");
      out.splice(at >= 0 ? at + 1 : out.length, 0, { text: bx.fixTime, target: "preferred_time" });
    }
    return out;
  }

  function markInvalid(form: HTMLFormElement, list: FormIssue[]) {
    const names = new Set(list.map((i) => i.target));
    for (const node of Array.from(form.elements)) {
      const el = node as HTMLElement & { name?: string };
      if (!el.name) continue;
      if (names.has(el.name)) el.setAttribute("aria-invalid", "true");
      else el.removeAttribute("aria-invalid");
    }
    // The time is chosen with buttons: outline them instead of the hidden field.
    const slots = form.querySelector('[role="radiogroup"]');
    if (slots) {
      if (names.has("preferred_time")) slots.setAttribute("aria-invalid", "true");
      else slots.removeAttribute("aria-invalid");
    }
  }

  /* Scroll to a field (and focus it, when it's one the client types in). */
  function goToField(target: string | null) {
    const form = formRef.current;
    if (!form || !target) {
      issuesRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    let el: HTMLElement | null = null;
    if (target === "preferred_time") {
      el = form.querySelector<HTMLElement>('[role="radiogroup"] button:not([disabled])') ?? form.querySelector<HTMLElement>('input[name="preferred_date"]');
    } else if (target === "staff") {
      el = form.querySelector<HTMLElement>('[data-field="groomer"]');
    } else {
      const named = form.elements.namedItem(target);
      el = (named instanceof RadioNodeList ? (named[0] as HTMLElement) : (named as HTMLElement | null)) ?? null;
    }
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    if (typeof el.focus === "function" && !el.classList.contains("sr-only")) el.focus({ preventScroll: true });
  }

  function showIssues(list: FormIssue[]) {
    setIssues(list);
    if (formRef.current) markInvalid(formRef.current, list);
    goToField(list[0]?.target ?? null);
  }

  // While the list is showing, update it as the client fixes things.
  function recheck() {
    if (!issues.length || !formRef.current) return;
    const list = fieldIssues(formRef.current);
    setIssues(list);
    markInvalid(formRef.current, list);
  }

  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    if (!siteKey) {
      return;
    }

const form = e.currentTarget;

    const problems = [
      ...(selectedService ? [] : [{ text: bx.fixService, target: null }]),
      ...fieldIssues(form),
    ];
    if (problems.length) {
      showIssues(problems);
      return;
    }
    setIssues([]);
    markInvalid(form, []);

    setLoading(true);

const formData = new FormData(form);

const preferredDate =
  String(
    formData.get("preferred_date") || ""
  );

const preferredTime =
  String(
    formData.get("preferred_time") || ""
  );

const businessTimeZone = customerConfig.timeZone?.trim() ?? "";

let appointmentAt: string | undefined;

if (!businessTimeZone) {
  // Compatibility for businesses without a saved timezone.
  const appointmentDate = new Date(
    `${preferredDate}T${preferredTime}:00`
  );

  if (Number.isNaN(appointmentDate.getTime())) {
    showIssues([{ text: bx.invalidTime, target: "preferred_time" }]);
    setLoading(false);
    return;
  }

  appointmentAt = appointmentDate.toISOString();
}

// For businesses with a timezone, send the selected local date/time.
// The API calculates the absolute timestamp using the saved business config.


const payload = {
  customerKey: siteKey,

  // Home visit or at the salon (the server checks the service allows it).
  visit_mode: isMobileService(customerConfig, selectedService, visitChoice) ? "mobile" : "salon",

  service:
    selectedService,

  preferred_date:
    preferredDate,

  preferred_time:
    preferredTime,

// Only supplied for businesses without a saved timezone.
appointment_at: appointmentAt,

  customer_email:
    formData.get("email"),

  customer_name:
    formData.get("customer_name"),

  customer_message:
    formData.get("customer_message"),

  pet_name:
    formData.get("pet_name"),

  pet_type:
    formData.get("pet_type"),

  customer_phone:
    formData.get("customer_phone"),

  // "Text me a reminder" (only shown when the site sends texts).
  sms_consent: formData.get("sms_consent") === "on",

  // New pet's answers to the Service rules questions (checked again on the server).
  ...(petCheck.answers ? { pet_intake: petCheck.answers } : {}),
  // First groom for this pet: the client is asked to fill in its profile once confirmed.
  ...(petCheck.firstVisit ? { first_visit: true } : {}),

  // Team: the chosen groomer, or "any" (the server picks one who's free).
  ...(showGroomers ? { staff_id: staffChoice ?? "any" } : {}),

  // Shop items to bring to the visit (checked again on the server).
  shop_items: selectionParam(shopSel),

  // Grooming policy (when the groomer has one)
  agreement: formData.get("agreement"),
  agreement_version: formData.get("agreement_version"),

  // Mobile services only (the field isn't shown otherwise).
  client_location:
    formData.get("client_location"),

  company:
    formData.get("company"),
};

    try {
      const res = await fetch(
        "/api/send-booking-email",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify(payload),
        }
      );

      /*
       * Read the response before checking res.ok because the
       * quota response contains the public business contact.
       */
      const result = await res
        .json()
        .catch(() => null);

      /* =====================
         Email quota exhausted
      ===================== */

      if (
        result?.code ===
        "EMAIL_LIMIT_REACHED"
      ) {
        setBookingUnavailableMessage(
          serverText(result.error) ||
            bx.quotaReached
        );

        setDirectBusinessContact({
          businessName:
            result.contact?.businessName ??
            customerConfig.businessName ??
            null,

          phone:
            result.contact?.phone ??
            customerConfig.contact?.phone ??
            null,

          email:
            result.contact?.email ??
            customerConfig.contact?.email ??
            null,
        });

        return;
      }

      /* =====================
         Quota service unavailable
      ===================== */

      if (
        result?.code ===
          "EMAIL_QUOTA_UNAVAILABLE" ||
        // Pet grooming plan: trial ended without a plan.
        result?.code === "BOOKING_PAUSED" ||
        // Service rules: this service can't be booked online for this pet.
        result?.code === "SERVICE_NOT_AVAILABLE"
      ) {
        setBookingUnavailableMessage(
          serverText(result.error) ||
            (result?.code === "SERVICE_NOT_AVAILABLE" ? bx.serviceNotAvailable : bx.unavailable)
        );

        setDirectBusinessContact({
          businessName:
            result.contact?.businessName ??
            customerConfig.businessName ??
            null,

          phone:
            result.contact?.phone ??
            customerConfig.contact?.phone ??
            null,

          email:
            result.contact?.email ??
            customerConfig.contact?.email ??
            null,
        });

        return;
      }

      /* =====================
         A field the server didn't accept: say which one
      ===================== */

      if (!res.ok) {
        const byCode: Record<string, [string, string]> = {
          AGREEMENT_REQUIRED: ["agreement", bx.fixAgreement],
          LOCATION_NOT_FOUND: ["client_location", bx.fixLocation],
          OUT_OF_RANGE: ["client_location", bx.fixLocation],
          NOT_ZONE_DAY: ["preferred_date", bx.fixDate],
          OUTSIDE_SCHEDULE: ["preferred_time", bx.fixTime],
          SLOT_TAKEN: ["preferred_time", bx.fixTime],
          STAFF_SERVICE: ["staff", bx.fixGroomer],
        };
        const hit =
          (result?.code && byCode[result.code]) ||
          (/email/i.test(String(result?.error ?? "")) ? (["email", bx.fixEmailFormat] as [string, string]) : null) ||
          (/date|time/i.test(String(result?.error ?? "")) ? (["preferred_time", bx.fixTime] as [string, string]) : null);
        if (hit) {
          showIssues([{ text: serverText(result?.error) || hit[1], target: hit[0] }]);
          // The time may have just been booked: reload the open times.
          if (hit[0] === "preferred_time" || hit[0] === "preferred_date") setSlotRefresh((n) => n + 1);
          return;
        }
      }

      /* =====================
         Other API error
      ===================== */

      if (!res.ok || !result?.success) {
        throw new Error(
          serverText(result?.error) ||
            bx.notSent
        );
      }


      // A deposit (if any) is paid after the business confirms: the
      // payment link is in the client's confirmation email.
      setSubmittedEmail(String(formData.get("email") ?? ""));
      setSubmitted(true);
    } catch (error) {
      console.error(
        "Booking submission error:",
        error
      );

      showIssues([{ text: error instanceof Error && error.message ? error.message : bx.somethingWrong, target: null }]);

      // The time may have just been booked: reload the open times.
      setSlotRefresh((n) => n + 1);
    } finally {
      setLoading(false);
    }
  }

  /* =====================
     Booking submitted
  ===================== */

  if (submitted) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6">
        <div className="bg-white rounded-2xl shadow-md p-8 text-center max-w-md w-full">
          <h1 className="text-2xl font-bold">
            {bx.sentTitle}
          </h1>

<p className="mt-3 text-gray-600">
  {bx.sentText}
</p>

<div className="mt-5 rounded-xl border border-yellow-300 bg-yellow-50 px-4 py-3 text-sm text-yellow-900">
  <strong>{bx.noEmailYet}</strong>{" "}
  {bx.noEmailYetText}
</div>

{customerConfig.payments?.cardOnFile && customerConfig.entitlements?.tier === "pro" && submittedEmail && (
  <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-start text-sm text-indigo-900">
    <p className="font-semibold">{bx.holdSpot}</p>
    <p className="mt-1">
      {bx.saveCardText}
      {customerConfig.payments?.noShowFee ? bx.noShowFee(`${customerConfig.payments.noShowFee}`) : bx.noShowPolicy}
    </p>
    <button
      type="button"
      disabled={savingCard}
      onClick={async () => {
        setSavingCard(true);
        try {
          const res = await fetch("/api/pay/save-card", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ siteId: siteKey, email: submittedEmail }),
          });
          const json = await res.json().catch(() => null);
          if (!res.ok || !json?.url) throw new Error(serverText(json?.error) || bx.cardFormError);
          window.location.href = json.url;
        } catch (error) {
          alert(error instanceof Error ? error.message : bx.cardFormError);
          setSavingCard(false);
        }
      }}
      className="mt-3 w-full rounded-xl bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
    >
      {savingCard ? bx.openingForm : bx.saveCard}
    </button>
  </div>
)}

{activeDeposit(customerConfig) && (
  <p className="mt-4 text-sm text-gray-600">
    {bx.depositLink(activeDeposit(customerConfig)!.label)}
  </p>
)}
        </div>
      </main>
    );
  }

  /* =====================
     Quota reached fallback, or booking paused
     (pet grooming: trial ended without a plan)
  ===================== */

  const pausedContact: DirectBusinessContact | null =
    customerConfig.entitlements?.bookingOpen === false
      ? {
          businessName: customerConfig.businessName ?? null,
          phone: customerConfig.contact?.phone?.trim() || null,
          email: customerConfig.contact?.email?.trim() || null,
        }
      : null;
  const unavailableMessage =
    bookingUnavailableMessage ||
    bx.notAvailableNow;

  if (directBusinessContact || pausedContact) {
    const contactToShow = (directBusinessContact ?? pausedContact)!;
    const phoneHref =
      contactToShow.phone
        ?.replace(/[^\d+]/g, "") ?? "";

    return (
      <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center px-6 py-10">
        <div className="bg-white rounded-3xl shadow-xl p-8 sm:p-10 max-w-xl w-full">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h1 className="text-2xl font-bold text-gray-900">
              {bx.contactDirectly}
            </h1>

            <p className="mt-3 leading-7 text-gray-700">
              {unavailableMessage}
            </p>

            {contactToShow.businessName && (
              <p className="mt-5 text-lg font-semibold text-gray-900">
                {
                  contactToShow.businessName
                }
              </p>
            )}

            <div className="mt-5 flex flex-col gap-3">
              {contactToShow.phone && (
                <a
                  href={`tel:${phoneHref}`}
                  className="inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
                >
                  {bx.call}{" "}
                  {
                    contactToShow.phone
                  }
                </a>
              )}

              {contactToShow.email && (
                <a
                  href={`mailto:${contactToShow.email}`}
                  className="inline-flex items-center justify-center rounded-xl border border-gray-300 bg-white px-5 py-3 font-semibold text-gray-900 transition hover:bg-gray-50"
                >
                  {bx.email}{" "}
                  {
                    contactToShow.email
                  }
                </a>
              )}
            </div>

            {!contactToShow.phone &&
              !contactToShow.email && (
                <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {bx.noContact}
                </p>
              )}
          </div>
        </div>
      </main>
    );
  }

  /* =====================
     Normal booking form
  ===================== */

  return (
    <main className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center px-6 py-10">
      <div className="bg-white rounded-3xl shadow-xl p-10 max-w-xl w-full">
        <h1 className="text-3xl font-bold text-center">
          {customerConfig?.templateId === "pet" ? bx.bookNow : "Book an appointment"}
        </h1>

        <p className="mt-3 text-center text-gray-600">
          {bx.requestWith}{" "}
          {customerConfig.businessName}
        </p>

        {activeDeposit(customerConfig) && (
          <DepositNotice
            deposit={activeDeposit(customerConfig)!}
            businessName={customerConfig.businessName}
            lang={lang}
          />
        )}

        {/* The owner books appointments themselves: call / text / email instead of the form. */}
        {isPet && !onlineBooking(customerConfig) && (
          <div className="mt-8 rounded-2xl border border-indigo-200 bg-indigo-50 p-6 text-center">
            <p className="text-lg font-semibold text-indigo-900">{bx.phoneBookTitle}</p>
            <p className="mt-1 text-sm text-indigo-800">
              {customerConfig.businessName} {bx.phoneBookText}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {customerConfig.contact?.phone?.trim() && (
                <>
                  <a href={`tel:${customerConfig.contact.phone.replace(/[^\d+]/g, "")}`} className="rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700">
                    {bx.phoneBookCall}
                  </a>
                  <a href={`sms:${customerConfig.contact.phone.replace(/[^\d+]/g, "")}`} className="rounded-xl border border-indigo-300 bg-white px-5 py-2.5 font-semibold text-indigo-700 hover:bg-indigo-100">
                    {bx.phoneBookText2}
                  </a>
                </>
              )}
              {customerConfig.contact?.email?.trim() && (
                <a href={`mailto:${customerConfig.contact.email.trim()}`} className="rounded-xl border border-indigo-300 bg-white px-5 py-2.5 font-semibold text-indigo-700 hover:bg-indigo-100">
                  {bx.phoneBookEmail}
                </a>
              )}
            </div>
            {customerConfig.contact?.phone?.trim() && <p className="mt-3 text-sm font-medium text-indigo-900" dir="ltr">{customerConfig.contact.phone}</p>}
          </div>
        )}

        {(!isPet || onlineBooking(customerConfig)) && <MobileBanner customer={customerConfig} service={selectedService} />}

        {/* Pet grooming: first groom? (new pets answer the Service rules questions). */}
        {isPet && !onlineBooking(customerConfig) ? null : isPet && selectedService && !petCheck.done ? (
          <NewPetCheck
            customer={customerConfig}
            service={selectedService}
            onPass={(answers, firstVisit) => setPetCheck({ done: true, answers, firstVisit })}
          />
        ) : (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          onChange={recheck}
          onInput={recheck}
          onClick={() => issues.length && setTimeout(recheck, 0)}
          // Our own list of what to fix instead of the browser's bubbles.
          noValidate
          className="mt-8 space-y-4 [&_[aria-invalid=true]]:border-red-500 [&_[aria-invalid=true]]:ring-2 [&_[aria-invalid=true]]:ring-red-200"
        >
          {/* Honeypot */}
          <input
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
          />

          {/* Pet grooming: the services picked on the Services page */}
          {isPet ? (
            selectedService ? (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-indigo-900">{bx.yourServices}</p>
                  <a
                    href={servicesHref(selectedService, shopSel)}
                    className="rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-sm font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    {bx.addMore}
                  </a>
                </div>
                <ul className="mt-2 space-y-1.5 text-sm text-gray-800">
                  {selectedFromParam(customerConfig, selectedService).map((s) => {
                    const price = servicePrice(customerConfig, s);
                    return (
                      <li key={s} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2">
                        <span className="min-w-0 flex-1 font-medium text-gray-900">{s}</span>
                        <span className="shrink-0 text-gray-500">
                          {formatDuration(getServiceDuration(customerConfig, s), lang)}
                          {price.text ? " · " : ""}
                          {price.originalText && <s className="me-1 text-gray-400">{price.originalText}</s>}
                          {price.text && <span className={price.originalText ? "font-semibold text-rose-600" : ""}>{price.text}</span>}
                        </span>
                        <button
                            type="button"
                            onClick={() => removeService(s)}
                            aria-label={bx.removeAria(s)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 shadow-sm transition hover:border-red-400 hover:bg-red-50"
                          >
                            <span aria-hidden="true">✕</span> {bx.remove}
                          </button>
                      </li>
                    );
                  })}
                </ul>
                {(() => {
                  const lines = shopLines(customerConfig, shopSel);
                  const sym = currencySymbol(customerConfig);
                  const fmt = (n: number) => `${sym}${Number.isInteger(n) ? n : n.toFixed(2)}`;
                  const price = servicePrice(customerConfig, selectedService);
                  return (
                    <>
                      {lines.length > 0 && (
                        <ul className="mt-3 space-y-1.5 border-t border-indigo-200 pt-3 text-sm text-gray-800">
                          {lines.map((l) => (
                            <li key={l.id} className="flex items-center justify-between gap-3 rounded-xl bg-white px-3 py-2">
                              <span className="min-w-0 flex-1 text-gray-900">
                                🛍 {l.qty > 1 ? `${l.qty}× ` : ""}
                                {l.name}
                              </span>
                              <span className="shrink-0 text-gray-500">{fmt(l.total)}</span>
                              <button
                            type="button"
                            onClick={() => removeItem(l.id)}
                            aria-label={bx.removeAria(l.name)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-semibold text-red-600 shadow-sm transition hover:border-red-400 hover:bg-red-50"
                          >
                            <span aria-hidden="true">✕</span> {bx.remove}
                          </button>
                            </li>
                          ))}
                          <li className="text-xs text-indigo-700">{bx.bringItems}</li>
                        </ul>
                      )}
                      <p className="mt-3 border-t border-indigo-200 pt-2 text-sm font-semibold text-indigo-900">
                        {bx.total} {formatDuration(getServiceDuration(customerConfig, selectedService), lang)}
                        {price.amount !== null
                          ? ` · ${price.approximate ? bx.from : ""}${fmt(Math.round((price.amount + linesTotal(lines)) * 100) / 100)}`
                          : price.text
                            ? ` · ${price.text}`
                            : ""}
                      </p>
                    </>
                  );
                })()}
              </div>
            ) : cleared ? (
              <div className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 text-center">
                <p className="font-semibold text-indigo-900">{bx.noServicesTitle}</p>
                <p className="mt-1 text-sm text-indigo-800">{bx.noServicesText}</p>
                <a
                  href={servicesHref("", shopSel)}
                  className="mt-3 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700"
                >
                  {bx.chooseServices}
                </a>
              </div>
            ) : (
              <p className="text-center text-gray-500">{bx.loadingServices}</p>
            )
          ) : (
          <select
            name="service"
            required
            value={selectedService}
            onChange={(e) =>
              setSelectedService(
                e.target.value
              )
            }
            className="select-chevron w-full border rounded-xl p-3 pe-10"
          >
            <option value="">
              Select service
            </option>

            {(
              customerConfig.services || []
            ).map((service) => (
              <option
                key={service}
                value={service}
              >
                {serviceOptionLabel(customerConfig, service)}
              </option>
            ))}
          </select>
          )}
			{customerConfig.timeZone?.trim() && (
			  <p className="text-sm text-gray-600">
				{bx.timesIn}{" "}
				<strong>{customerConfig.timeZone.trim()}</strong>
				{" "}{bx.localTime}
			  </p>
			)}
          {/* Mobile service: where to go (travel fee + drive time) */}
          {/* The service can be done at home or at the salon: the client chooses. */}
          {clientChoosesVisit(customerConfig, selectedService) && (
            <fieldset className="rounded-xl border border-gray-200 p-3">
              <legend className="px-1 text-sm font-semibold text-gray-800">{bx.visitQuestion}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {(["mobile", "salon"] as const).map((v) => (
                  <label
                    key={v}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-sm ${visitChoice === v ? "border-indigo-600 bg-indigo-50 font-semibold text-indigo-900" : "border-gray-200"}`}
                  >
                    <input type="radio" name="visit_choice" checked={visitChoice === v} onChange={() => setVisitChoice(v)} />
                    {v === "mobile" ? bx.visitHome : bx.visitSalon}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          {/* Only when this visit is at the client's place (salon visits: no location). */}
          {isMobileService(customerConfig, selectedService, visitChoice) && (
            <MobileLocationField
              siteId={siteKey || null}
              customer={customerConfig}
              onDriveMinutes={setDriveMinutes}
              onLocation={setClientLocation}
            />
          )}
          {/* Groomer with a van and a salon: this booking is at the salon. */}
          {mobileEnabled(customerConfig) && selectedService && !isMobileService(customerConfig, selectedService, visitChoice) && (
            <p className="rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-700">
              📍{" "}
              {customerConfig.contact?.address?.trim() && !customerConfig.contact.hideAddress ? (
                <>
                  {bx.atSalon}{" "}
                  <strong dir="auto">
                    {[customerConfig.contact.address, customerConfig.contact.city, customerConfig.contact.province]
                      .map((p) => p?.trim())
                      .filter(Boolean)
                      .join(", ")}
                  </strong>
                </>
              ) : (
                bx.atSalonNoAddress
              )}
            </p>
          )}
          {/* Team: choose a groomer (or anyone available) */}
          {showGroomers && selectedService && (
            <div data-field="groomer">
              <GroomerPicker
                groomers={groomers}
                available={groomersForService}
                value={staffChoice}
                onChange={chooseGroomer}
                lang={lang}
              />
            </div>
          )}
          {/* Date + open times (booked times are blocked) */}
          {(!isPet || selectedService) && (
            <TimePicker
              staffId={staffChoice}
              siteId={siteKey || null}
              service={selectedService}
              refreshKey={slotRefresh}
              travelMinutes={isMobileService(customerConfig, selectedService, visitChoice) ? driveMinutes : 0}
              location={isMobileService(customerConfig, selectedService, visitChoice) ? clientLocation : null}
              lang={lang}
            />
          )}

          {/* Pro: no time that works? Join the waitlist */}
          <WaitlistForm siteId={siteKey || null} customer={customerConfig} service={selectedService} />

          {/* Customer name */}
          <input
            type="text"
            name="customer_name"
            maxLength={100}
            autoComplete="name"
            placeholder={bx.yourName}
            className="w-full border rounded-xl p-3"
          />

          {/* Pet name + dog / cat (pet grooming sites) */}
          {customerConfig.templateId === "pet" && (
            <div className="flex gap-2">
              <input
                type="text"
                name="pet_name"
                maxLength={50}
                placeholder={bx.petName}
                className="min-w-0 flex-1 border rounded-xl p-3"
              />
              {/* Dogs only / cats only (app/lib/petKinds.ts): no choice, it's filled in. */}
              {onlySpecies(customerConfig) ? (
                <input type="hidden" name="pet_type" value={onlySpecies(customerConfig)!} />
              ) : (
                <select
                  name="pet_type"
                  aria-label={bx.petType}
                  defaultValue={petCheck.answers?.species ?? "dog"}
                  className="select-chevron w-28 shrink-0 border rounded-xl p-3 pe-10"
                >
                  <option value="dog">{bx.dog}</option>
                  <option value="cat">{bx.cat}</option>
                  <option value="other">{bx.other}</option>
                </select>
              )}
            </div>
          )}

          {/* Customer email (not on text-only sites: the mobile number is enough) */}
          {!(isPet && textOnly(customerConfig)) && (
            <input
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder={bx.yourEmail}
              className="w-full border rounded-xl p-3"
            />
          )}

          {/* Mobile number (pet grooming): for text updates from the groomer */}
          {customerConfig.templateId === "pet" && (
            <input
              type="tel"
              name="customer_phone"
              autoComplete="tel"
              inputMode="tel"
              maxLength={20}
              // Text-only sites: required, it's how the client hears from the groomer.
              required={textOnly(customerConfig)}
              placeholder={textOnly(customerConfig) ? bx.mobileRequired : bx.mobile}
              className="w-full border rounded-xl p-3"
            />
          )}

          {/* Automatic text reminder (Pro sites that switched it on) */}
          {customerConfig.templateId === "pet" &&
            !textOnly(customerConfig) &&
            customerConfig.sms?.autoReminders === true &&
            customerConfig.entitlements?.autoTexts === true &&
            smsPlatformOn() && (
              <label className="-mt-1 flex items-start gap-2 text-sm text-gray-700">
                <input type="checkbox" name="sms_consent" defaultChecked className="mt-1" />
                <span>
                  {bx.textReminder}{" "}
                  <span className="text-gray-500">{bx.textReminderNote}</span>
                </span>
              </label>
            )}

          {/* Grooming policy: "I agree" (when the groomer has one) */}
          <AgreementCheckbox customer={customerConfig} />

          {/* Questions or special requests */}
          <textarea
            name="customer_message"
            maxLength={1000}
            rows={4}
            placeholder={bx.message}
            className="w-full border rounded-xl p-3 resize-y"
          />

          {issues.length > 0 && (
            <div ref={issuesRef} role="alert" className="rounded-xl border-2 border-red-300 bg-red-50 p-4 text-sm text-red-900">
              <p className="font-semibold">{bx.fixTitle}</p>
              <ul className="mt-2 space-y-1.5">
                {issues.map((issue, i) => (
                  <li key={`${issue.target}-${i}`} className="flex gap-2">
                    <span aria-hidden="true">⚠️</span>
                    {issue.target ? (
                      <button type="button" onClick={() => goToField(issue.target)} className="text-start font-medium underline decoration-red-300 underline-offset-2 hover:decoration-red-700">
                        {issue.text}
                      </button>
                    ) : (
                      <span className="font-medium">{issue.text}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 text-white py-3 rounded-xl font-semibold hover:bg-indigo-700 transition disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading
              ? bx.sending
              : bx.request}
          </button>
        </form>
        )}
      </div>
    </main>
  );
}