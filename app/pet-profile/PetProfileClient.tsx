"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import OwnerVerify from "@/components/pet/OwnerVerify";
import { AGES, breedsFor } from "@/app/lib/serviceRules";
import { CAT_VACCINES, DOG_VACCINES, vaccineState } from "@/app/lib/vaccines";
import { COAT_OPTIONS, SIZE_OPTIONS, type GroomerPet, type OwnerInfo, type ProfileVisit, type SharedPet } from "@/app/lib/petProfile";
import { COATS, WEIGHTS } from "@/app/lib/serviceRules";
import { intlLocale, isClientLanguage, langDir, pick, type ClientLanguage } from "@/app/lib/i18n";
import { profile } from "@/app/lib/i18n/text/profile";
import { booking } from "@/app/lib/i18n/text/booking";

/*
 * Shared pet profile page. The pet's owner and the groomer open the same
 * profile from their booking emails; the groomer also sees (and edits)
 * private fields that are never sent to the owner. Saving as the owner
 * emails the groomer what changed.
 */

type Profile = {
  role: "owner" | "groomer";
  needsVerify: boolean;
  siteId: string;
  business: { name: string; logoUrl: string | null; phone: string | null; language?: string; onlySpecies?: "dog" | "cat" | null };
  clientEmail?: string | null;
  pet?: SharedPet;
  groomer?: GroomerPet | null;
  ownerUpdatedAt?: string | null;
  visits?: ProfileVisit[];
};

const input = "w-full rounded-xl border border-gray-300 bg-white p-3 text-base focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100";

function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="rounded-3xl border bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      {note && <p className="mt-1 text-sm text-gray-500">{note}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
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

function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border p-4">
      <span>
        <span className="block font-medium text-gray-900">{label}</span>
        {hint && <span className="mt-0.5 block text-sm text-gray-500">{hint}</span>}
      </span>
      <span className="relative inline-flex shrink-0 items-center">
        <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="h-7 w-12 rounded-full bg-gray-300 transition peer-checked:bg-indigo-600" />
        <span className="absolute start-1 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5 rtl:peer-checked:-translate-x-5" />
      </span>
    </label>
  );
}

const niceDate = (d: string, lang: ClientLanguage = "en") => {
  const x = new Date(`${d}T12:00:00Z`);
  return Number.isNaN(x.getTime()) ? d : x.toLocaleDateString(intlLocale(lang), { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
};

const STATUS: Record<ProfileVisit["status"], { label: string; cls: string }> = {
  upcoming: { label: "Upcoming", cls: "bg-indigo-50 text-indigo-700" },
  confirmed: { label: "Visit", cls: "bg-gray-100 text-gray-700" },
  done: { label: "Done", cls: "bg-emerald-50 text-emerald-700" },
  no_show: { label: "Missed", cls: "bg-amber-50 text-amber-700" },
};

export default function PetProfileClient() {
  const token = useSearchParams().get("t") ?? "";
  const [data, setData] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [pet, setPet] = useState<SharedPet | null>(null);
  const [groomer, setGroomer] = useState<GroomerPet | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState("");
  const [ok, setOk] = useState(false);

  const load = useCallback(() => {
    setError("");
    fetch(`/api/pet-profile?t=${encodeURIComponent(token)}`, { cache: "no-store" })
      .then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error || pick(profile, "en").openFailed);
        return j as Profile;
      })
      .then((j) => {
        setData(j);
        if (j.pet) setPet(j.pet);
        setGroomer(j.groomer ?? null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : "This profile couldn't be opened."));
  }, [token]);

  useEffect(load, [load]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-6">
        <p className="max-w-md rounded-2xl border bg-white p-6 text-center text-gray-700">{error}</p>
      </main>
    );
  }
  if (!data) return <main className="min-h-screen bg-gray-50 pt-16 text-center text-gray-500">Loading…</main>;

  if (data.needsVerify) {
    return (
      <main className="min-h-screen bg-gray-50 px-5 pb-12 pt-12">
        <div className="mx-auto max-w-md">
          <OwnerVerify siteId={data.siteId} onVerified={load} />
        </div>
      </main>
    );
  }
  if (!pet) return null;

  const isGroomer = data.role === "groomer";
  // The owner sees the site's client language; the groomer's view stays English.
  const lang: ClientLanguage = !isGroomer && isClientLanguage(data.business.language) ? data.business.language : "en";
  const tx = pick(profile, lang);
  const bx = pick(booking, lang);
  // Stored values stay the English labels; shown in the owner's language.
  const sizeLabel = (o: string) => bx.weights[WEIGHTS.find((w) => w.label === o)?.id ?? ""] ?? o;
  const coatLabel = (o: string) => bx.coats[COATS.find((c) => c.label === o)?.id ?? ""] ?? o;
  const set = (patch: Partial<SharedPet>) => {
    setSaved("");
    setPet((p) => (p ? { ...p, ...patch } : p));
  };
  const setOwner = (patch: Partial<OwnerInfo>) => set({ owner: { ...pet.owner, ...patch } });
  const setG = (patch: Partial<GroomerPet>) => {
    setSaved("");
    setGroomer((g) => (g ? { ...g, ...patch } : g));
  };
  // Dogs only / cats only: the business's species (no choice shown).
  const species = data.business.onlySpecies ?? (pet.species === "cat" ? "cat" : "dog");
  const vaccineNames = species === "cat" ? CAT_VACCINES : DOG_VACCINES;
  const title = pet.name.trim() || tx.yourPet;

  async function save() {
    setOk(false);
    if (!pet?.name.trim()) {
      setSaved(tx.needName);
      return;
    }
    if (pet.vaccines.some((v) => !v.name.trim() || !v.expires)) {
      setSaved(tx.needVaccine);
      return;
    }
    setSaving(true);
    setSaved("");
    try {
      const res = await fetch("/api/pet-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ t: token, pet, ...(isGroomer ? { groomer } : {}) }),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok) throw new Error((lang === "en" && j?.error) || tx.saveFailed);
      setSaved(isGroomer ? tx.saved : tx.savedOwner(data!.business.name));
      setOk(true);
    } catch (e) {
      setOk(false);
      setSaved(e instanceof Error ? e.message : tx.saveFailed);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main dir={langDir(lang)} className="min-h-screen bg-gradient-to-b from-indigo-50 to-gray-50 px-4 pb-32 pt-10 sm:px-6">
      <div className="mx-auto max-w-2xl space-y-5">
        <header className="text-center">
          {data.business.logoUrl && <img src={data.business.logoUrl} alt="" className="mx-auto mb-3 h-14 w-14 rounded-2xl object-contain" />}
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">{data.business.name}</p>
          <h1 className="mt-1 text-3xl font-extrabold text-gray-900">{pet.name.trim() ? tx.titleNamed(title) : tx.titleUnnamed}</h1>
          <p className="mt-2 text-sm text-gray-600">
            {isGroomer
              ? `Shared with ${data.clientEmail ?? "the client"}. The grey "Only you" box is never shown to them.`
              : tx.sharedNote(data.business.name)}
          </p>
          {isGroomer && data.ownerUpdatedAt && (
            <p className="mt-2 inline-block rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              Updated by the owner on {new Date(data.ownerUpdatedAt).toLocaleDateString()}
            </p>
          )}
        </header>

        <Card title={tx.about}>
          <Field label={tx.name}>
            <input className={input} value={pet.name} maxLength={60} onChange={(e) => set({ name: e.target.value })} placeholder={tx.namePlaceholder} />
          </Field>
          {!data.business.onlySpecies && (
          <div className="grid grid-cols-3 gap-2" role="group" aria-label={tx.petType}>
            {(["dog", "cat", "other"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => set({ species: s })}
                className={`rounded-2xl border py-3 font-semibold ${pet.species === s ? "border-indigo-600 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-200" : "bg-white text-gray-700"}`}
              >
                {s === "dog" ? tx.dog : s === "cat" ? tx.cat : tx.other}
              </button>
            ))}
          </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tx.breed}>
              <input className={input} list="pp-breeds" value={pet.breed} maxLength={80} onChange={(e) => set({ breed: e.target.value })} placeholder={tx.breedPlaceholder} />
              <datalist id="pp-breeds">{breedsFor(species).map((b) => <option key={b} value={b} />)}</datalist>
            </Field>
            <Field label={tx.size}>
              <select className={`select-chevron ${input} pe-10`} value={pet.size} onChange={(e) => set({ size: e.target.value })}>
                <option value="">{tx.choose}</option>
                {pet.size && !SIZE_OPTIONS.includes(pet.size) && <option value={pet.size}>{pet.size}</option>}
                {SIZE_OPTIONS.map((o) => <option key={o} value={o}>{sizeLabel(o)}</option>)}
              </select>
            </Field>
            <Field label={tx.coat}>
              <select className={`select-chevron ${input} pe-10`} value={pet.coat} onChange={(e) => set({ coat: e.target.value })}>
                <option value="">{tx.choose}</option>
                {pet.coat && !COAT_OPTIONS.includes(pet.coat) && <option value={pet.coat}>{pet.coat}</option>}
                {COAT_OPTIONS.map((o) => <option key={o} value={o}>{coatLabel(o)}</option>)}
              </select>
            </Field>
            <Field label={tx.birthday}>
              <input type="date" className={input} value={pet.owner.birthday ?? ""} onChange={(e) => setOwner({ birthday: e.target.value || undefined })} />
            </Field>
            {!pet.owner.birthday && (
              <Field label={tx.age}>
                <select className={`select-chevron ${input} pe-10`} value={pet.owner.ageGroup ?? ""} onChange={(e) => setOwner({ ageGroup: (e.target.value || undefined) as OwnerInfo["ageGroup"] })}>
                  <option value="">{tx.choose}</option>
                  {AGES.map((a) => <option key={a.id} value={a.id}>{species === "cat" ? bx.agesCat[a.id] ?? a.cat : bx.ages[a.id] ?? a.label}</option>)}
                </select>
              </Field>
            )}
            <Field label={tx.sex}>
              <select className={`select-chevron ${input} pe-10`} value={pet.owner.sex ?? ""} onChange={(e) => setOwner({ sex: (e.target.value || undefined) as OwnerInfo["sex"] })}>
                <option value="">{tx.choose}</option>
                <option value="female">{tx.female}</option>
                <option value="male">{tx.male}</option>
              </select>
            </Field>
          </div>
          <Switch label={tx.fixed} checked={pet.owner.fixed === true} onChange={(v) => setOwner({ fixed: v })} />
        </Card>

        <Card title={tx.vaccinations} note={tx.vaccinationsNote}>
          {pet.vaccines.map((v, i) => {
            const state = v.expires ? vaccineState(v.expires) : "ok";
            return (
              <div key={i} className="grid grid-cols-[1fr_auto] gap-2 rounded-2xl border p-3 sm:grid-cols-[1fr_11rem_auto]">
                <input
                  className={input}
                  list="pp-vaccines"
                  value={v.name}
                  placeholder={tx.vaccine}
                  onChange={(e) => set({ vaccines: pet.vaccines.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
                />
                <button type="button" aria-label={tx.removeVaccine} className="row-span-1 rounded-xl px-3 text-xl text-gray-400 hover:text-red-600 sm:order-3" onClick={() => set({ vaccines: pet.vaccines.filter((_, j) => j !== i) })}>
                  ×
                </button>
                <div className="col-span-2 sm:order-2 sm:col-span-1">
                  <input
                    type="date"
                    aria-label={tx.expires}
                    className={`${input} ${state === "expired" ? "border-red-400" : state === "soon" ? "border-amber-400" : ""}`}
                    value={v.expires}
                    onChange={(e) => set({ vaccines: pet.vaccines.map((x, j) => (j === i ? { ...x, expires: e.target.value } : x)) })}
                  />
                  {state !== "ok" && <p className={`mt-1 text-xs font-semibold ${state === "expired" ? "text-red-600" : "text-amber-700"}`}>{state === "expired" ? tx.expired : tx.expiresSoon}</p>}
                </div>
              </div>
            );
          })}
          <datalist id="pp-vaccines">{vaccineNames.map((n) => <option key={n} value={n} />)}</datalist>
          <button
            type="button"
            className="w-full rounded-2xl border-2 border-dashed border-indigo-200 py-3 font-semibold text-indigo-700 hover:bg-indigo-50"
            onClick={() => set({ vaccines: [...pet.vaccines, { name: vaccineNames[pet.vaccines.length] ?? "", expires: "" }] })}
          >
            {tx.addVaccine}
          </button>
        </Card>

        <Card title={tx.health}>
          <Field label={tx.allergies}>
            <input className={input} value={pet.allergies} maxLength={300} onChange={(e) => set({ allergies: e.target.value })} placeholder={tx.allergiesPlaceholder} />
          </Field>
          <Field label={tx.conditions}>
            <textarea className={input} rows={3} value={pet.owner.medical ?? ""} maxLength={1000} onChange={(e) => setOwner({ medical: e.target.value })} />
          </Field>
          <Field label={tx.medications}>
            <input className={input} value={pet.owner.medications ?? ""} maxLength={600} onChange={(e) => setOwner({ medications: e.target.value })} />
          </Field>
          <Switch label={tx.matted} hint={tx.mattedHint} checked={pet.owner.matted === true} onChange={(v) => setOwner({ matted: v })} />
          <Switch label={tx.aggressive} checked={pet.owner.aggressive === true} onChange={(v) => setOwner({ aggressive: v })} />
          <Switch label={tx.anxious} checked={pet.owner.anxious === true} onChange={(v) => setOwner({ anxious: v })} />
        </Card>

        <Card title={tx.vet}>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={tx.vetClinic}>
              <input className={input} value={pet.owner.vetName ?? ""} maxLength={100} onChange={(e) => setOwner({ vetName: e.target.value })} />
            </Field>
            <Field label={tx.vetPhone}>
              <input className={input} type="tel" value={pet.owner.vetPhone ?? ""} maxLength={40} onChange={(e) => setOwner({ vetPhone: e.target.value })} />
            </Field>
          </div>
          <Field label={tx.emergency}>
            <input className={input} value={pet.owner.emergencyContact ?? ""} maxLength={160} onChange={(e) => setOwner({ emergencyContact: e.target.value })} />
          </Field>
        </Card>

        <Card title={tx.grooming}>
          <Field label={tx.cut}>
            <input className={input} value={pet.preferred_cut} maxLength={300} onChange={(e) => set({ preferred_cut: e.target.value })} placeholder={tx.cutPlaceholder} />
          </Field>
          <Field label={tx.notes}>
            <textarea className={input} rows={3} value={pet.owner.ownerNotes ?? ""} maxLength={2000} onChange={(e) => setOwner({ ownerNotes: e.target.value })} placeholder={tx.notesPlaceholder} />
          </Field>
        </Card>

        {isGroomer && groomer && (
          <section className="rounded-3xl border-2 border-dashed border-gray-300 bg-gray-100 p-5 sm:p-6">
            <h2 className="text-lg font-bold text-gray-900">🔒 Only you</h2>
            <p className="mt-1 text-sm text-gray-500">Never shown to the client.</p>
            <div className="mt-4 space-y-4">
              <div>
                <p className="mb-1.5 text-sm font-semibold text-gray-700">Groom difficulty</p>
                <div className="grid grid-cols-4 gap-2">
                  {([null, "easy", "medium", "hard"] as const).map((d) => (
                    <button
                      key={String(d)}
                      type="button"
                      onClick={() => setG({ difficulty: d })}
                      className={`rounded-xl border py-2 text-sm font-semibold ${groomer.difficulty === d ? "border-indigo-600 bg-white text-indigo-800 ring-2 ring-indigo-200" : "bg-white text-gray-600"}`}
                    >
                      {d === null ? "Not set" : d[0].toUpperCase() + d.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Groom time (minutes)">
                  <input type="number" min={5} max={720} className={input} value={groomer.groom_minutes ?? ""} onChange={(e) => setG({ groom_minutes: e.target.value === "" ? null : Number(e.target.value) })} />
                </Field>
                <Field label="Temperament">
                  <input className={input} value={groomer.temperament} maxLength={200} onChange={(e) => setG({ temperament: e.target.value })} />
                </Field>
              </div>
              <Switch label="Known health issues" checked={groomer.health_issues} onChange={(v) => setG({ health_issues: v })} />
              {groomer.health_issues && (
                <Field label="Health notes">
                  <textarea className={input} rows={2} value={groomer.health_notes} maxLength={2000} onChange={(e) => setG({ health_notes: e.target.value })} />
                </Field>
              )}
              <Field label="Private notes">
                <textarea className={input} rows={3} value={groomer.notes} maxLength={4000} onChange={(e) => setG({ notes: e.target.value })} />
              </Field>
            </div>
          </section>
        )}

        <Card title={tx.history}>
          {data.visits?.length ? (
            <ul className="divide-y">
              {data.visits.map((v, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-3">
                  <span>
                    <span className="block font-medium text-gray-900">{v.service}</span>
                    <span className="text-sm text-gray-500">{niceDate(v.date, lang)}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${STATUS[v.status].cls}`}>{tx.status[v.status] ?? STATUS[v.status].label}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">{tx.noVisits}</p>
          )}
        </Card>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-3">
          <p className={`min-w-0 flex-1 text-sm ${ok ? "text-emerald-700" : "text-red-600"}`}>{saved}</p>
          <button type="button" onClick={save} disabled={saving} className="shrink-0 rounded-2xl bg-indigo-600 px-8 py-3.5 text-base font-bold text-white hover:bg-indigo-700 disabled:opacity-60">
            {saving ? tx.saving : tx.save}
          </button>
        </div>
      </div>
    </main>
  );
}
