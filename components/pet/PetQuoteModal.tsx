"use client";

import { useEffect, useMemo, useState } from "react";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import {
  calculatePetEstimate,
  formatMoney,
  type PetQuoteConfig,
} from "@/app/lib/petGrooming";

/*
 * Grooming price estimate on a pet grooming booking website.
 * Adapted from the cleaning quote generator (CleaningGetQuotePage):
 * pick options -> see the estimate -> send the request. The request
 * goes through /api/instant-quote, so it's emailed to the groomer and
 * counted in the site's email quota like other quote requests.
 */

type DirectContact = {
  businessName: string | null;
  phone: string | null;
  email: string | null;
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100";
const primaryButton =
  "rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50";

function OptionButton({
  selected,
  onClick,
  title,
  detail,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  detail?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left text-sm transition ${
        selected
          ? "border-indigo-500 bg-indigo-50 font-semibold text-indigo-900"
          : "border-slate-200 hover:border-slate-300"
      }`}
    >
      <span>{title}</span>
      {detail && <span className="shrink-0 text-slate-500">{detail}</span>}
    </button>
  );
}

export default function PetQuoteModal({
  customer,
  quote,
  onClose,
  onBook,
}: {
  customer: CustomerConfig;
  quote: PetQuoteConfig;
  onClose: () => void;
  onBook: () => void;
}) {
  const currency = quote.currency || "USD";
  const money = (n: number) => formatMoney(n, currency);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [sizeId, setSizeId] = useState(quote.sizes[0]?.id ?? "");
  const [serviceId, setServiceId] = useState(quote.services[0]?.id ?? "");
  const [coatId, setCoatId] = useState(quote.coats[0]?.id ?? "");
  const [addonIds, setAddonIds] = useState<string[]>([]);

  const [petName, setPetName] = useState("");
  const [breed, setBreed] = useState("");
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const [directContact, setDirectContact] = useState<DirectContact | null>(null);
  const [unavailableMessage, setUnavailableMessage] = useState("");
  const [requestId] = useState(() => window.crypto.randomUUID());

  const estimate = useMemo(
    () => calculatePetEstimate(quote, { sizeId, serviceId, coatId, addonIds }),
    [quote, sizeId, serviceId, coatId, addonIds]
  );

  function toggleAddon(id: string) {
    setAddonIds((old) =>
      old.includes(id) ? old.filter((x) => x !== id) : [...old, id]
    );
  }

  const summary = [
    `Grooming estimate request`,
    "",
    `Estimate: ${money(estimate.total)} (to be confirmed by the groomer)`,
    `Pet: ${petName.trim() || "Not given"}${breed.trim() ? ` (${breed.trim()})` : ""}`,
    `Size: ${estimate.size?.label ?? "-"}`,
    `Service: ${estimate.service?.name ?? "-"}`,
    `Coat: ${estimate.coat?.label ?? "-"}`,
    `Add-ons: ${estimate.addons.length ? estimate.addons.map((a) => a.label).join(", ") : "None"}`,
    `Notes: ${notes.trim() || "None"}`,
  ].join("\n");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!name.trim() || !contact.trim()) {
      setError("Please enter your name and a phone number or email.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch("/api/instant-quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId,
          businessName: customer.businessName,
          siteId: customer.siteId,
          subdomain: customer.subdomain,
          customerName: name.trim(),
          customerContact: contact.trim(),
          message: summary,
          pageUrl: window.location.href,
        }),
      });

      const data = await response.json().catch(() => null);

      if (
        data?.code === "EMAIL_LIMIT_REACHED" ||
        data?.code === "EMAIL_QUOTA_UNAVAILABLE"
      ) {
        setUnavailableMessage(
          data.error ||
            "Online requests are temporarily unavailable. Please contact the groomer directly."
        );
        setDirectContact({
          businessName: data.contact?.businessName ?? customer.businessName ?? null,
          phone: data.contact?.phone ?? customer.contact?.phone ?? null,
          email: data.contact?.email ?? customer.contact?.email ?? null,
        });
        return;
      }

      if (!response.ok || !data?.ok) {
        throw new Error(data?.error || "Unable to send your request.");
      }

      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send your request.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    // Above the site's fixed navbar (z-[9999]); on phones a sheet from the
    // bottom that fits the screen, with the title and close button pinned.
    <div
      className="fixed inset-0 z-[10000] flex items-end justify-center bg-black/60 sm:items-center sm:px-4 sm:py-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pet-quote-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <EscapeToClose onClose={onClose} />
      <div className="max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-white px-5 pb-6 shadow-2xl sm:max-h-full sm:rounded-3xl sm:px-6">
        <div className="sticky top-0 z-10 -mx-5 flex items-start justify-between gap-4 border-b border-slate-100 bg-white px-5 pb-3 pt-5 sm:-mx-6 sm:px-6 sm:pt-6">
          <div>
            <h2 id="pet-quote-title" className="text-2xl font-bold text-slate-900">
              Grooming price estimate
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {customer.businessName} · Step {step} of 3
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-2xl leading-none text-slate-700 hover:bg-slate-200"
            aria-label="Close price estimate"
          >
            ×
          </button>
        </div>

        {directContact ? (
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm">
            <p className="font-semibold text-amber-900">Contact the groomer directly</p>
            <p className="mt-2 text-amber-800">{unavailableMessage}</p>
            <p className="mt-3 text-amber-900">
              Your estimate: <strong>{money(estimate.total)}</strong>
            </p>
            <div className="mt-4 flex flex-col gap-3">
              {directContact.phone && (
                <a
                  href={`tel:${directContact.phone.replace(/[^\d+]/g, "")}`}
                  className="rounded-xl bg-amber-600 px-5 py-3 text-center font-semibold text-white hover:bg-amber-700"
                >
                  Call {directContact.phone}
                </a>
              )}
              {directContact.email && (
                <a
                  href={`mailto:${directContact.email}`}
                  className="rounded-xl border border-amber-300 bg-white px-5 py-3 text-center font-semibold text-slate-900 hover:bg-amber-100"
                >
                  Email {directContact.email}
                </a>
              )}
            </div>
          </div>
        ) : sent ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl bg-emerald-50 p-5 text-emerald-800">
              <p className="font-semibold">Your request was sent.</p>
              <p className="mt-1 text-sm">
                {customer.businessName || "The groomer"} will confirm the final
                price with you soon.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <button type="button" onClick={onBook} className={`${primaryButton} flex-1`}>
                Book Now
              </button>
              <button type="button" onClick={onClose} className={`${secondaryButton} flex-1`}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <>
            {step === 1 && (
              <div className="mt-6 space-y-5">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-800">Your dog&apos;s size</h3>
                  {quote.sizes.map((size) => (
                    <OptionButton
                      key={size.id}
                      selected={size.id === sizeId}
                      onClick={() => setSizeId(size.id)}
                      title={size.label}
                    />
                  ))}
                </div>
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-800">Service</h3>
                  {quote.services.map((service) => (
                    <OptionButton
                      key={service.id}
                      selected={service.id === serviceId}
                      onClick={() => setServiceId(service.id)}
                      title={service.name}
                    />
                  ))}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="mt-6 space-y-5">
                <div className="space-y-2">
                  <h3 className="text-sm font-semibold text-slate-800">Coat condition</h3>
                  {quote.coats.map((coat) => (
                    <OptionButton
                      key={coat.id}
                      selected={coat.id === coatId}
                      onClick={() => setCoatId(coat.id)}
                      title={coat.label}
                      detail={coat.surcharge > 0 ? `+${money(coat.surcharge)}` : undefined}
                    />
                  ))}
                </div>
                {quote.addons.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-sm font-semibold text-slate-800">
                      Add-ons <span className="font-normal text-slate-400">(optional)</span>
                    </h3>
                    {quote.addons.map((addon) => (
                      <OptionButton
                        key={addon.id}
                        selected={addonIds.includes(addon.id)}
                        onClick={() => toggleAddon(addon.id)}
                        title={addon.label}
                        detail={`+${money(addon.price)}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {step !== 3 && (
              <div className="mt-6 flex items-center justify-between rounded-2xl bg-indigo-50 px-4 py-3">
                <span className="text-sm text-indigo-800">Estimated price</span>
                <strong className="text-xl text-indigo-900">{money(estimate.total)}</strong>
              </div>
            )}

            {step === 3 && (
              <form onSubmit={submit} className="mt-6 space-y-4">
                <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-indigo-700 p-5 text-center text-white">
                  <p className="text-sm text-indigo-100">Estimated grooming price</p>
                  <p className="mt-1 text-4xl font-bold tracking-tight">{money(estimate.total)}</p>
                  <p className="mt-1 text-xs text-indigo-100">
                    Estimate only · the groomer confirms the final price
                  </p>
                </div>
                <div className="space-y-1 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                  <div className="flex justify-between gap-3">
                    <span>{estimate.service?.name} · {estimate.size?.label}</span>
                    <span>{money(estimate.base)}</span>
                  </div>
                  {estimate.coatSurcharge > 0 && (
                    <div className="flex justify-between gap-3">
                      <span>Coat: {estimate.coat?.label}</span>
                      <span>+{money(estimate.coatSurcharge)}</span>
                    </div>
                  )}
                  {estimate.addons.map((addon) => (
                    <div key={addon.id} className="flex justify-between gap-3">
                      <span>{addon.label}</span>
                      <span>+{money(addon.price)}</span>
                    </div>
                  ))}
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <input className={inputClass} placeholder="Pet's name" value={petName} maxLength={50} onChange={(e) => setPetName(e.target.value)} />
                  <input className={inputClass} placeholder="Breed (optional)" value={breed} maxLength={60} onChange={(e) => setBreed(e.target.value)} />
                </div>
                <input className={inputClass} placeholder="Your name *" autoComplete="name" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} />
                <input className={inputClass} placeholder="Phone or email *" value={contact} maxLength={200} onChange={(e) => setContact(e.target.value)} />
                <textarea className={inputClass} rows={3} placeholder="Anything the groomer should know? (optional)" value={notes} maxLength={800} onChange={(e) => setNotes(e.target.value)} />

                {error && (
                  <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
                    {error}
                  </p>
                )}

                <button type="submit" disabled={submitting} className={`${primaryButton} w-full`}>
                  {submitting ? "Sending..." : "Send my request"}
                </button>
                <button type="button" onClick={onBook} className="block w-full text-center text-sm font-semibold text-indigo-700 underline underline-offset-2">
                  Or book now
                </button>
              </form>
            )}

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2) : s))}
                className={`${secondaryButton} ${step === 1 ? "invisible" : ""}`}
              >
                ← Back
              </button>
              {step < 3 && (
                <button
                  type="button"
                  onClick={() => setStep((s) => (s + 1) as 2 | 3)}
                  className={primaryButton}
                >
                  {step === 2 ? "See my estimate →" : "Continue →"}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* Escape closes the window. */
function EscapeToClose({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return null;
}
