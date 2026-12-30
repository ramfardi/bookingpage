"use client";

import type { PetsGroomed } from "@/app/lib/petKinds";

import { useState } from "react";
import {
  CAT_BREEDS, COATS, DOG_BREEDS, QUESTIONS, SPECIES, WEIGHTS,
  askedQuestions, ruleFor,
  type QuestionId, type ServiceRule, type ServiceRulesConfig,
} from "@/app/lib/serviceRules";

/*
 * Editor, "Service rules" tab (pet grooming): switch the new-pet questions
 * on, choose which to ask, and for each service choose which pets can book
 * it online. Empty lists and unset switches allow everything.
 */

type Props = {
  rules: ServiceRulesConfig | undefined;
  services: string[];
  onChange: (next: ServiceRulesConfig) => void;
};

function Chips<T extends string>({
  options, allowed, onChange,
}: { options: { id: T; label: string }[]; allowed: T[] | undefined; onChange: (next: T[] | undefined) => void }) {
  const on = (id: T) => !allowed?.length || allowed.includes(id);
  const count = options.filter((o) => on(o.id)).length;
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const checked = on(o.id);
        return (
          <label
            key={o.id}
            className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-sm ${checked ? "border-indigo-300 bg-indigo-50 text-indigo-900" : "bg-white text-gray-500 line-through"}`}
          >
            <input
              type="checkbox"
              checked={checked}
              disabled={checked && count === 1}
              onChange={(e) => {
                const now = options.map((x) => x.id).filter((id) => (id === o.id ? e.target.checked : on(id)));
                onChange(now.length === options.length ? undefined : now);
              }}
            />
            {o.label}
          </label>
        );
      })}
    </div>
  );
}

function Allow({ label, value, onChange }: { label: string; value: boolean | undefined; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border bg-white px-3 py-2 text-sm">
      <span>{label}</span>
      <select className="rounded-lg border px-2 py-1" value={value === false ? "no" : "yes"} onChange={(e) => onChange(e.target.value === "yes")}>
        <option value="yes">Allowed</option>
        <option value="no">Not online</option>
      </select>
    </label>
  );
}

/* The rule in plain words: "the pet is a cat", "weighs over 80 lb"... */
function blockedWhen(r: ServiceRule | null): string[] {
  if (!r) return [];
  const notIn = <T extends string>(opts: { id: T; label: string }[], allowed?: T[]) =>
    allowed?.length ? opts.filter((o) => !allowed.includes(o.id)).map((o) => o.label.toLowerCase()) : [];
  const out: string[] = [];
  const sp = notIn(SPECIES, r.species);
  if (sp.length) out.push(`the pet is a ${sp.join(" or ")}`);
  const w = notIn(WEIGHTS, r.weights);
  if (w.length) out.push(`it weighs ${w.join(" or ")}`);
  const c = notIn(COATS, r.coats);
  if (c.length) out.push(`its coat is ${c.join(" or ")}`);
  if (r.breedsBlocked?.length) out.push(`it's a ${r.breedsBlocked.join(", ")}`);
  if (r.matted === false) out.push("it's heavily matted or overdue");
  if (r.young === false) out.push("it's a puppy or kitten");
  if (r.senior === false) out.push("it's a senior");
  if (r.aggressive === false) out.push("it bites or can be aggressive");
  if (r.anxious === false) out.push("it has severe anxiety");
  return out;
}

const hint = "mb-2 text-xs text-gray-500";

const limitsCount = (r: ServiceRule | null) =>
  !r ? 0 :
  [r.species?.length, r.weights?.length, r.coats?.length, r.breedsBlocked?.length, r.matted === false, r.young === false, r.senior === false, r.aggressive === false, r.anxious === false].filter(Boolean).length;

export default function ServiceRulesSettings({ rules, services, onChange, petsGroomed }: Props & { petsGroomed?: PetsGroomed }) {
  const cfg: ServiceRulesConfig = rules ?? { enabled: false };
  const asked = new Set(askedQuestions(cfg));
  // Dogs only / cats only: no dog / cat rule (app/lib/petKinds.ts).
  if (petsGroomed === "dogs" || petsGroomed === "cats") asked.delete("species");
  const [breedPick, setBreedPick] = useState<Record<string, string>>({});

  const setRule = (service: string, patch: Partial<ServiceRule>) => {
    const all = { ...(cfg.rules ?? {}) };
    const key = Object.keys(all).find((k) => k.trim().toLowerCase() === service.trim().toLowerCase()) ?? service;
    const next: ServiceRule = { ...(all[key] ?? {}), ...patch };
    // Drop settings that allow everything, so the saved rule stays small.
    (Object.keys(next) as (keyof ServiceRule)[]).forEach((k) => {
      const v = next[k];
      if (v === undefined || v === true || (Array.isArray(v) && v.length === 0)) delete next[k];
    });
    if (Object.keys(next).length) all[key] = next;
    else delete all[key];
    onChange({ ...cfg, rules: all });
  };

  const setAsk = (id: QuestionId, v: boolean) => onChange({ ...cfg, ask: { ...(cfg.ask ?? {}), [id]: v } });

  return (
    <section className="mb-8 rounded-2xl border bg-white p-4">
      <h3 className="font-medium">Service rules</h3>
      <p className="mt-1 text-sm text-gray-500">
        Ask clients a few questions when they book a new pet, and choose which pets can book each service online. If a
        pet doesn&apos;t fit, the client is asked to contact you instead.
      </p>

      <label className="mt-4 flex items-center gap-2 text-sm font-medium text-gray-800">
        <input type="checkbox" checked={cfg.enabled} onChange={(e) => onChange({ ...cfg, enabled: e.target.checked })} />
        Ask about new pets before they book
      </label>

      {cfg.enabled && (
        <>
          <div className="mt-4 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-950">
            <p className="font-semibold">How it works</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Choose the questions new clients answer about their pet.</li>
              <li>
                Open a service below. Everything is allowed to start with: <strong>untick or set to &ldquo;Not online&rdquo;</strong>{" "}
                anything that service can&apos;t take online.
              </li>
              <li>
                When a new client books, their answers are checked against each service they picked. If one doesn&apos;t fit,
                they can&apos;t book it online and are asked to call or email you.
              </li>
            </ol>
            <p className="mt-2 text-xs text-indigo-900">
              Example: your Full Groom can&apos;t take dogs over 80 lb or dogs that bite. Open Full Groom, untick
              &ldquo;Over 80 lb&rdquo; and set &ldquo;Bites / aggressive&rdquo; to &ldquo;Not online&rdquo;. A Nail Trim with no limits can still
              be booked by anyone.
            </p>
          </div>
          <h4 className="mt-5 text-xs font-semibold uppercase tracking-wide text-gray-400">Questions to ask (all required)</h4>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {QUESTIONS.map((q) => (
              <label key={q.id} className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={asked.has(q.id)} onChange={(e) => setAsk(q.id, e.target.checked)} />
                {q.label}
              </label>
            ))}
          </div>

          <h4 className="mt-6 text-xs font-semibold uppercase tracking-wide text-gray-400">Who can book each service online</h4>
          <p className="mt-1 text-xs text-gray-500">Tap a service to set its limits. Returning pets aren&apos;t asked and can always book.</p>
          {!services.length && <p className="mt-2 text-sm text-gray-500">Add services first (Services &amp; prices tab).</p>}
          <div className="mt-2 space-y-3">
            {services.map((s) => {
              const r = ruleFor(cfg, s);
              const n = limitsCount(r);
              const blocked = r?.breedsBlocked ?? [];
              return (
                <details key={s} className="rounded-xl border bg-gray-50 p-3">
                  <summary className="flex cursor-pointer items-center justify-between gap-3 font-medium text-gray-900">
                    <span>{s}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${n ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
                      {n ? `${n} limit${n === 1 ? "" : "s"}` : "All pets"}
                    </span>
                  </summary>
                  <div className="mt-3 space-y-4">
                    {asked.has("species") && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">Pets</p>
                        <p className={hint}>Ticked can book online. Untick the one this service isn&apos;t for.</p>
                        <Chips options={SPECIES} allowed={r?.species} onChange={(v) => setRule(s, { species: v })} />
                      </div>
                    )}
                    {asked.has("weight") && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">Weights</p>
                        <p className={hint}>Untick the sizes you don&apos;t take for this service.</p>
                        <Chips options={WEIGHTS} allowed={r?.weights} onChange={(v) => setRule(s, { weights: v })} />
                      </div>
                    )}
                    {asked.has("coat") && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">Coats</p>
                        <p className={hint}>Untick coats that need a different service or a chat first.</p>
                        <Chips options={COATS} allowed={r?.coats} onChange={(v) => setRule(s, { coats: v })} />
                      </div>
                    )}
                    {asked.has("breed") && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">Breeds not booked online</p>
                        <p className={hint}>Add breeds that should call you first for this service. Leave empty for all breeds.</p>
                        {blocked.length > 0 && (
                          <div className="mb-2 flex flex-wrap gap-2">
                            {blocked.map((b) => (
                              <span key={b} className="flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-sm text-red-800">
                                {b}
                                <button type="button" aria-label={`Remove ${b}`} className="font-bold" onClick={() => setRule(s, { breedsBlocked: blocked.filter((x) => x !== b) })}>
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <select className="min-w-0 flex-1 rounded-lg border bg-white px-2 py-1.5 text-sm" value={breedPick[s] ?? ""} onChange={(e) => setBreedPick({ ...breedPick, [s]: e.target.value })}>
                            <option value="">Choose a breed…</option>
                            <optgroup label="Dogs">
                              {DOG_BREEDS.filter((b) => !blocked.includes(b)).map((b) => <option key={b} value={b}>{b}</option>)}
                            </optgroup>
                            <optgroup label="Cats">
                              {CAT_BREEDS.filter((b) => !blocked.includes(b)).map((b) => <option key={b} value={b}>{b}</option>)}
                            </optgroup>
                          </select>
                          <button
                            type="button"
                            disabled={!breedPick[s]}
                            className="rounded-lg border bg-white px-3 py-1.5 text-sm font-medium text-indigo-700 disabled:opacity-40"
                            onClick={() => {
                              setRule(s, { breedsBlocked: [...blocked, breedPick[s]] });
                              setBreedPick({ ...breedPick, [s]: "" });
                            }}
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    )}
                    {(asked.has("matting") || asked.has("age") || asked.has("behaviour")) && (
                      <p className="text-sm font-medium text-gray-700">
                        When the client says yes to…
                        <span className="block text-xs font-normal text-gray-500">&ldquo;Not online&rdquo; means they must contact you to book this service.</span>
                      </p>
                    )}
                    <div className="grid gap-2 sm:grid-cols-2">
                      {asked.has("matting") && <Allow label="Heavily matted / overdue" value={r?.matted} onChange={(v) => setRule(s, { matted: v })} />}
                      {asked.has("age") && <Allow label="Puppies & kittens" value={r?.young} onChange={(v) => setRule(s, { young: v })} />}
                      {asked.has("age") && <Allow label="Seniors (10+ years)" value={r?.senior} onChange={(v) => setRule(s, { senior: v })} />}
                      {asked.has("behaviour") && <Allow label="Bites / aggressive" value={r?.aggressive} onChange={(v) => setRule(s, { aggressive: v })} />}
                      {asked.has("behaviour") && <Allow label="Severe anxiety" value={r?.anxious} onChange={(v) => setRule(s, { anxious: v })} />}
                    </div>

                    <div className={`rounded-xl p-3 text-sm ${n ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900"}`}>
                      {n ? (
                        <>
                          <strong>Can&apos;t be booked online if</strong> {blockedWhen(r).join("; or ")}.
                        </>
                      ) : (
                        <>Every new pet can book {s} online.</>
                      )}
                    </div>

                    {services.length > 1 && (
                      <button
                        type="button"
                        className="text-sm font-medium text-indigo-700 hover:underline"
                        onClick={() => {
                          if (!window.confirm(`Use the ${s} limits for all ${services.length} services? Their own limits will be replaced.`)) return;
                          const all: Record<string, ServiceRule> = {};
                          if (r && n) services.forEach((x) => (all[x] = { ...r, breedsBlocked: r.breedsBlocked ? [...r.breedsBlocked] : undefined }));
                          onChange({ ...cfg, rules: all });
                        }}
                      >
                        Copy these limits to all services
                      </button>
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
