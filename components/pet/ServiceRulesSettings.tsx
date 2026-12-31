"use client";
import { rich, useT } from "@/components/OwnerLanguage";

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
  const t = useT();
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
                        {t(o.label)}
          </label>
        );
      })}
    </div>
  );
}

function Allow({ label, value, onChange }: { label: string; value: boolean | undefined; onChange: (v: boolean) => void }) {
  const t = useT();
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl border bg-white px-3 py-2 text-sm">
      <span>{t(label)}</span>
      <select className="rounded-lg border px-2 py-1" value={value === false ? "no" : "yes"} onChange={(e) => onChange(e.target.value === "yes")}>
        <option value="yes">{t("Allowed")}</option>
        <option value="no">{t("Not online")}</option>
      </select>
    </label>
  );
}

/* The rule in plain words: "the pet is a cat", "weighs over 80 lb"... */
function blockedWhen(r: ServiceRule | null, t: (en: string, vars?: Record<string, string | number>) => string = (s) => s): string[] {
  if (!r) return [];
  const notIn = <T extends string>(opts: { id: T; label: string }[], allowed?: T[]) =>
    allowed?.length ? opts.filter((o) => !allowed.includes(o.id)).map((o) => t(o.label).toLowerCase()) : [];
  const out: string[] = [];
  const sp = notIn(SPECIES, r.species);
  if (sp.length) out.push(t("the pet is a {list}", { list: sp.join(` ${t("or")} `) }));
  const w = notIn(WEIGHTS, r.weights);
  if (w.length) out.push(t("it weighs {list}", { list: w.join(` ${t("or")} `) }));
  const c = notIn(COATS, r.coats);
  if (c.length) out.push(t("its coat is {list}", { list: c.join(` ${t("or")} `) }));
  if (r.breedsBlocked?.length) out.push(t("it's a {list}", { list: r.breedsBlocked.join(", ") }));
  if (r.matted === false) out.push(t("it's heavily matted or overdue"));
  if (r.young === false) out.push(t("it's a puppy or kitten"));
  if (r.senior === false) out.push(t("it's a senior"));
  if (r.aggressive === false) out.push(t("it bites or can be aggressive"));
  if (r.anxious === false) out.push(t("it has severe anxiety"));
  return out;
}

const hint = "mb-2 text-xs text-gray-500";

const limitsCount = (r: ServiceRule | null) =>
  !r ? 0 :
  [r.species?.length, r.weights?.length, r.coats?.length, r.breedsBlocked?.length, r.matted === false, r.young === false, r.senior === false, r.aggressive === false, r.anxious === false].filter(Boolean).length;

export default function ServiceRulesSettings({ rules, services, onChange, petsGroomed }: Props & { petsGroomed?: PetsGroomed }) {
  const t = useT();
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
      <h3 className="font-medium">{t("Service rules")}</h3>
      <p className="mt-1 text-sm text-gray-500">
        {t("Ask clients a few questions when they book a new pet, and choose which pets can book each service online. If a pet doesn't fit, the client is asked to contact you instead.")}
      </p>

      <label className="mt-4 flex items-center gap-2 text-sm font-medium text-gray-800">
        <input type="checkbox" checked={cfg.enabled} onChange={(e) => onChange({ ...cfg, enabled: e.target.checked })} />
        {t("Ask about new pets before they book")}
      </label>

      {cfg.enabled && (
        <>
          <div className="mt-4 rounded-xl bg-indigo-50 p-4 text-sm text-indigo-950">
            <p className="font-semibold">{t("How it works")}</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>{t("Choose the questions new clients answer about their pet.")}</li>
              <li>
                {rich(t("Open a service below. Everything is allowed to start with: **untick or set to “Not online”** anything that service can't take online."))}
              </li>
              <li>
                {t("When a new client books, their answers are checked against each service they picked. If one doesn't fit, they can't book it online and are asked to call or email you.")}
              </li>
            </ol>
            <p className="mt-2 text-xs text-indigo-900">
              {t("Example: your Full Groom can't take dogs over 80 lb or dogs that bite. Open Full Groom, untick “Over 80 lb” and set “Bites / aggressive” to “Not online”. A Nail Trim with no limits can still be booked by anyone.")}
            </p>
          </div>
          <h4 className="mt-5 text-xs font-semibold uppercase tracking-wide text-gray-400">{t("Questions to ask (all required)")}</h4>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {QUESTIONS.map((q) => (
              <label key={q.id} className="flex items-center gap-2 text-sm text-gray-700">
                <input type="checkbox" checked={asked.has(q.id)} onChange={(e) => setAsk(q.id, e.target.checked)} />
                                {t(q.label)}
              </label>
            ))}
          </div>

          <h4 className="mt-6 text-xs font-semibold uppercase tracking-wide text-gray-400">{t("Who can book each service online")}</h4>
          <p className="mt-1 text-xs text-gray-500">{t("Tap a service to set its limits. Returning pets aren't asked and can always book.")}</p>
          {!services.length && <p className="mt-2 text-sm text-gray-500">{t("Add services first (Services & prices tab).")}</p>}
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
                      {n ? t(n === 1 ? "1 limit" : "{n} limits", { n }) : t("All pets")}
                    </span>
                  </summary>
                  <div className="mt-3 space-y-4">
                    {asked.has("species") && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">{t("Pets")}</p>
                        <p className={hint}>{t("Ticked can book online. Untick the one this service isn't for.")}</p>
                        <Chips options={SPECIES} allowed={r?.species} onChange={(v) => setRule(s, { species: v })} />
                      </div>
                    )}
                    {asked.has("weight") && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">{t("Weights")}</p>
                        <p className={hint}>{t("Untick the sizes you don't take for this service.")}</p>
                        <Chips options={WEIGHTS} allowed={r?.weights} onChange={(v) => setRule(s, { weights: v })} />
                      </div>
                    )}
                    {asked.has("coat") && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">{t("Coats")}</p>
                        <p className={hint}>{t("Untick coats that need a different service or a chat first.")}</p>
                        <Chips options={COATS} allowed={r?.coats} onChange={(v) => setRule(s, { coats: v })} />
                      </div>
                    )}
                    {asked.has("breed") && (
                      <div>
                        <p className="text-sm font-medium text-gray-700">{t("Breeds not booked online")}</p>
                        <p className={hint}>{t("Add breeds that should call you first for this service. Leave empty for all breeds.")}</p>
                        {blocked.length > 0 && (
                          <div className="mb-2 flex flex-wrap gap-2">
                            {blocked.map((b) => (
                              <span key={b} className="flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-sm text-red-800">
                                {b}
                                <button type="button" aria-label={t("Remove {name}", { name: b })} className="font-bold" onClick={() => setRule(s, { breedsBlocked: blocked.filter((x) => x !== b) })}>
                                  ×
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-2">
                          <select className="min-w-0 flex-1 rounded-lg border bg-white px-2 py-1.5 text-sm" value={breedPick[s] ?? ""} onChange={(e) => setBreedPick({ ...breedPick, [s]: e.target.value })}>
                            <option value="">{t("Choose a breed…")}</option>
                            <optgroup label={t("Dogs")}>
                              {DOG_BREEDS.filter((b) => !blocked.includes(b)).map((b) => <option key={b} value={b}>{b}</option>)}
                            </optgroup>
                            <optgroup label={t("Cats")}>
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
                            {t("Add")}
                          </button>
                        </div>
                      </div>
                    )}
                    {(asked.has("matting") || asked.has("age") || asked.has("behaviour")) && (
                      <p className="text-sm font-medium text-gray-700">
                        {t("When the client says yes to…")}
                        <span className="block text-xs font-normal text-gray-500">{t("“Not online” means they must contact you to book this service.")}</span>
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
                          <strong>{t("Can't be booked online if")}</strong> {blockedWhen(r, t).join(`; ${t("or")} `)}.
                        </>
                      ) : (
                        <>{t("Every new pet can book {service} online.", { service: s })}</>
                      )}
                    </div>

                    {services.length > 1 && (
                      <button
                        type="button"
                        className="text-sm font-medium text-indigo-700 hover:underline"
                        onClick={() => {
                          if (!window.confirm(t("Use the {service} limits for all {n} services? Their own limits will be replaced.", { service: s, n: services.length }))) return;
                          const all: Record<string, ServiceRule> = {};
                          if (r && n) services.forEach((x) => (all[x] = { ...r, breedsBlocked: r.breedsBlocked ? [...r.breedsBlocked] : undefined }));
                          onChange({ ...cfg, rules: all });
                        }}
                      >
                        {t("Copy these limits to all services")}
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
