"use client";

import { useState, type ReactNode } from "react";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import {
  AGES, COATS, MIXED, SPECIES, WEIGHTS,
  answersComplete, askedQuestions, blockedServices, breedsFor, rulesActive,
  type IntakeAnswers,
} from "@/app/lib/serviceRules";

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
        <span className="absolute left-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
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

const selectCls = "select-chevron w-full rounded-xl border bg-white p-3 pr-10";

export default function NewPetCheck({
  customer,
  service,
  onPass,
}: {
  customer: CustomerConfig;
  service: string; // the picked service(s), "A + B"
  onPass: (answers: IntakeAnswers | null, firstVisit: boolean) => void;
}) {
  const cfg = customer.serviceRules;
  const asked = new Set(askedQuestions(cfg));
  const [step, setStep] = useState<"ask" | "form" | "blocked">("ask");
  const [a, setA] = useState<IntakeAnswers>({ species: asked.has("species") ? undefined : "dog", matted: false, aggressive: false, anxious: false });
  const set = (patch: Partial<IntakeAnswers>) => setA((x) => ({ ...x, ...patch }));
  const cat = a.species === "cat";
  const complete = answersComplete(cfg, a);

  const phone = customer.contact?.phone?.trim() ?? "";
  const email = customer.contact?.email?.trim() ?? "";

  if (step === "ask") {
    return (
      <div className="mt-8 text-center">
        <p className="text-lg font-semibold text-gray-900">Is this your pet&apos;s first groom with us?</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <button type="button" onClick={() => (rulesActive(customer) ? setStep("form") : onPass(null, true))} className="rounded-2xl bg-indigo-600 px-5 py-4 text-base font-semibold text-white transition hover:bg-indigo-700">
            Yes, first time
          </button>
          <button type="button" onClick={() => onPass(null, false)} className="rounded-2xl border border-gray-300 bg-white px-5 py-4 text-base font-semibold text-gray-900 transition hover:bg-gray-50">
            No, we&apos;ve been before
          </button>
        </div>
      </div>
    );
  }

  if (step === "blocked") {
    return (
      <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
        <p className="text-lg font-semibold text-amber-900">This service isn&apos;t available to book online</p>
        <p className="mt-2 text-sm text-amber-900">
          Based on the information you gave, we can&apos;t book this service online for your pet. Please contact{" "}
          {customer.businessName?.trim() || "the groomer"} directly, and we&apos;ll find what works best.
        </p>
        {(phone || email) && (
          <div className="mt-5 flex flex-col items-center gap-2">
            {phone && (
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 sm:w-auto">
                Call {phone}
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
          Change my answers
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
        <p className="text-lg font-semibold text-gray-900">Tell us about your pet</p>
        <p className="mt-1 text-sm text-gray-500">A few quick questions so we can plan the right groom.</p>
      </div>

      {asked.has("species") && (
        <div className="grid grid-cols-2 gap-3" role="group" aria-label="Dog or cat">
          {SPECIES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => set({ species: s.id, breed: undefined })}
              className={`rounded-2xl border px-4 py-4 text-base font-semibold transition ${
                a.species === s.id ? "border-indigo-600 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-200" : "bg-white text-gray-800 hover:bg-gray-50"
              }`}
            >
              <span aria-hidden="true" className="mr-2 text-xl">{s.emoji}</span>
              {s.label}
            </button>
          ))}
        </div>
      )}

      {asked.has("weight") && (
        <Field label="Approximate weight">
          <select className={selectCls} value={a.weight ?? ""} onChange={(e) => set({ weight: (e.target.value || undefined) as IntakeAnswers["weight"] })}>
            <option value="">Choose…</option>
            {WEIGHTS.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
          </select>
        </Field>
      )}

      {asked.has("breed") && (
        <Field label={`Breed (or main mix)`}>
          <select className={selectCls} value={a.breed ?? ""} onChange={(e) => set({ breed: e.target.value || undefined })}>
            <option value="">Choose…</option>
            <option value={MIXED}>{MIXED}</option>
            {breedsFor(a.species).map((b) => <option key={b} value={b}>{b}</option>)}
          </select>
        </Field>
      )}

      {asked.has("coat") && (
        <Field label="Coat type">
          <select className={selectCls} value={a.coat ?? ""} onChange={(e) => set({ coat: (e.target.value || undefined) as IntakeAnswers["coat"] })}>
            <option value="">Choose…</option>
            {COATS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </Field>
      )}

      {asked.has("age") && (
        <Field label="Age">
          <select className={selectCls} value={a.age ?? ""} onChange={(e) => set({ age: (e.target.value || undefined) as IntakeAnswers["age"] })}>
            <option value="">Choose…</option>
            {AGES.map((x) => <option key={x.id} value={x.id}>{cat ? x.cat : x.label}</option>)}
          </select>
        </Field>
      )}

      {asked.has("matting") && (
        <Toggle label="Heavily matted or overdue?" hint="Mats close to the skin, or no groom for 3+ months" checked={Boolean(a.matted)} onChange={(v) => set({ matted: v })} />
      )}
      {asked.has("behaviour") && (
        <>
          <Toggle label="Bites or can be aggressive?" hint="With people, during handling or with other pets" checked={Boolean(a.aggressive)} onChange={(v) => set({ aggressive: v })} />
          <Toggle label="Severe anxiety?" hint="Panics, shakes or struggles hard when handled or groomed" checked={Boolean(a.anxious)} onChange={(v) => set({ anxious: v })} />
        </>
      )}

      <button
        type="button"
        onClick={next}
        disabled={!complete}
        className="w-full rounded-2xl bg-indigo-600 py-4 text-base font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {complete ? "Continue" : "Answer the questions to continue"}
      </button>
      <button type="button" onClick={() => setStep("ask")} className="block w-full text-center text-sm text-gray-500 underline">
        Back
      </button>
    </div>
  );
}
