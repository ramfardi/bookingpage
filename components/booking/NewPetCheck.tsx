"use client";

import { onlySpecies } from "@/app/lib/petKinds";

import { useState, type ReactNode } from "react";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import {
  AGES, COATS, MIXED, SPECIES, WEIGHTS,
  answersComplete, askedQuestions, blockedServices, breedsFor, rulesActive,
  type IntakeAnswers,
} from "@/app/lib/serviceRules";
import { pick } from "@/app/lib/i18n";
import { booking } from "@/app/lib/i18n/text/booking";

/*
 * Booking page, every pet grooming site: "Is this your pet's first groom
 * with us?" Returning pets go straight to the form. New pets get a
 * "fill in the pet profile" email once the booking is confirmed; with
 * Service rules on, they first answer a few questions, and if a picked
 * service isn't allowed for them, online booking stops and the client is
 * asked to contact the groomer.
 * onPass(answers, firstVisit): answers only for new pets with rules on.
 */

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border bg-white p-4">
      <span>
        <span className="block font-medium text-gray-900">{label}</span>
        {hint && <span className="mt-0.5 block text-sm text-gray-500">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-7 w-12 rounded-full bg-gray-300 transition peer-checked:bg-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-400" />
        <span className="absolute start-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5" />
      </span>
    </label>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold text-gray-700">{label}</span>
      {children}
    </label>
  );
}

const selectCls = "select-chevron w-full rounded-xl border bg-white p-3 pe-10";

export default function NewPetCheck({
  customer,
  service,
  onPass,
}: {
  customer: CustomerConfig;
  service: string; // the picked service(s), "A + B"
  onPass: (answers: IntakeAnswers | null, firstVisit: boolean) => void;
}) {
  const tx = pick(booking, customer);
  // Option labels in the site's language (English: the lists in serviceRules.ts).
  const label = (map: Record<string, string>, id: string, fallback: string) => map[id] ?? fallback;
  const cfg = customer.serviceRules;
  const asked = new Set(askedQuestions(cfg));
  // Dogs only / cats only (app/lib/petKinds.ts): never ask, it's known.
  const only = onlySpecies(customer);
  if (only) asked.delete("species");
  const [step, setStep] = useState<"ask" | "form" | "blocked">("ask");
  const [a, setA] = useState<IntakeAnswers>({ species: only ?? (asked.has("species") ? undefined : "dog"), matted: false, aggressive: false, anxious: false });
  const set = (patch: Partial<IntakeAnswers>) => setA((x) => ({ ...x, ...patch }));
  const cat = a.species === "cat";
  const complete = answersComplete(cfg, a);

  const phone = customer.contact?.phone?.trim() ?? "";
  const email = customer.contact?.email?.trim() ?? "";

  if (step === "ask") {
    return (
      <div className="mt-8 text-center">
        <p className="text-lg font-semibold text-gray-900">{tx.firstGroom}</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => (rulesActive(customer) ? setStep("form") : onPass(null, true))} className="rounded-2xl bg-indigo-600 px-5 py-4 text-base font-semibold text-white transition hover:bg-indigo-700">
            {tx.yesFirst}
          </button>
          <button type="button" onClick={() => onPass(null, false)} className="rounded-2xl border border-gray-300 bg-white px-5 py-4 text-base font-semibold text-gray-900 transition hover:bg-gray-50">
            {tx.beenBefore}
          </button>
        </div>
      </div>
    );
  }

  if (step === "blocked") {
    return (
      <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
        <p className="text-lg font-semibold text-amber-900">{tx.blockedTitle}</p>
        <p className="mt-2 text-sm text-amber-900">
          {tx.blockedText(customer.businessName?.trim() || tx.theGroomer)}
        </p>
        {(phone || email) && (
          <div className="mt-5 flex flex-col items-center gap-2">
            {phone && (
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 sm:w-auto">
                {tx.callPhone(phone)}
              </a>
            )}
            {email && (
              <a href={`mailto:${email}`} className="font-semibold text-indigo-700 hover:underline">
                {email}
              </a>
            )}
          </div>
        )}
        <button type="button" onClick={() => setStep("form")} className="mt-5 text-sm font-medium text-gray-600 underline">
          {tx.changeAnswers}
        </button>
      </div>
    );
  }

  function next() {
    if (!complete) return;
    if (blockedServices(customer, service, a).length) setStep("blocked");
    else onPass(a, true);
  }

  return (
    <div className="mt-8 space-y-4">
      <div>
        <p className="text-lg font-semibold text-gray-900">{tx.aboutPet}</p>
        <p className="mt-1 text-sm text-gray-500">{tx.aboutPetHint}</p>
      </div>

      {asked.has("species") && (
        <div className="grid grid-cols-2 gap-3" role="group" aria-label={tx.dogOrCat}>
          {SPECIES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => set({ species: s.id, breed: undefined })}
              className={`rounded-2xl border px-4 py-4 text-base font-semibold transition ${
                a.species === s.id ? "border-indigo-600 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-200" : "bg-white text-gray-800 hover:bg-gray-50"
              }`}
            >
              <span aria-hidden="true" className="me-2 text-xl">{s.emoji}</span>
              {s.id === "cat" ? tx.cat : s.id === "dog" ? tx.dog : s.label}
            </button>
          ))}
        </div>
      )}

      {asked.has("weight") && (
        <Field label={tx.weight}>
          <select className={selectCls} value={a.weight ?? ""} onChange={(e) => set({ weight: (e.target.value || undefined) as IntakeAnswers["weight"] })}>
            <option value="">{tx.choose}</option>
            {WEIGHTS.map((w) => <option key={w.id} value={w.id}>{label(tx.weights, w.id, w.label)}</option>)}
          </select>
        </Field>
      )}

      {asked.has("breed") && (
        <Field label={tx.breed}>
          <select className={selectCls} value={a.breed ?? ""} onChange={(e) => set({ breed: e.target.value || undefined })}>
            <option value="">{tx.choose}</option>
            <option value={MIXED}>{tx.mixed}</option>
            {breedsFor(a.species).map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </Field>
      )}

      {asked.has("coat") && (
        <Field label={tx.coat}>
          <select className={selectCls} value={a.coat ?? ""} onChange={(e) => set({ coat: (e.target.value || undefined) as IntakeAnswers["coat"] })}>
            <option value="">{tx.choose}</option>
            {COATS.map((c) => <option key={c.id} value={c.id}>{label(tx.coats, c.id, c.label)}</option>)}
          </select>
        </Field>
      )}

      {asked.has("age") && (
        <Field label={tx.age}>
          <select className={selectCls} value={a.age ?? ""} onChange={(e) => set({ age: (e.target.value || undefined) as IntakeAnswers["age"] })}>
            <option value="">{tx.choose}</option>
            {AGES.map((x) => <option key={x.id} value={x.id}>{cat ? label(tx.agesCat, x.id, x.cat) : label(tx.ages, x.id, x.label)}</option>)}
          </select>
        </Field>
      )}

      {asked.has("matting") && (
        <Toggle label={tx.matted} hint={tx.mattedHint} checked={Boolean(a.matted)} onChange={(v) => set({ matted: v })} />
      )}
      {asked.has("behaviour") && (
        <>
          <Toggle label={tx.aggressive} hint={tx.aggressiveHint} checked={Boolean(a.aggressive)} onChange={(v) => set({ aggressive: v })} />
          <Toggle label={tx.anxious} hint={tx.anxiousHint} checked={Boolean(a.anxious)} onChange={(v) => set({ anxious: v })} />
        </>
      )}

      <button
        type="button"
        onClick={next}
        disabled={!complete}
        className="w-full rounded-2xl bg-indigo-600 py-4 text-base font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {complete ? tx.continue : tx.answerToContinue}
      </button>
      <button type="button" onClick={() => setStep("ask")} className="block w-full text-center text-sm text-gray-500 underline">
        {tx.back}
      </button>
    </div>
  );
}
