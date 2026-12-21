"use client";

import { useEffect, useMemo, useState } from "react";

import { CopyButton, toolCard, toolInput, toolLabel } from "./toolUi";

/*
 * Grooming consent form / policy generator: the groomer picks the clauses,
 * fills in a few details, and copies or prints the form (print = save as
 * PDF in any browser). Text only, nothing is sent anywhere.
 */

type Opts = {
  business: string;
  noticeHours: number;
  lateFee: string;
  mattingRate: string;
  mobile: boolean;
};

type Clause = { id: string; title: string; on: boolean; only?: "mobile" | "salon"; text: (o: Opts) => string };

const CLAUSES: Clause[] = [
  {
    id: "matting", title: "Matting", on: true,
    text: (o) => `Severely matted coats may need to be shaved short for your pet's comfort and safety; de-matting can be painful and stressful. Extra time for de-matting is charged${o.mattingRate ? ` at ${o.mattingRate}` : " as quoted"}. Skin irritation or redness can appear after mats are removed.`,
  },
  {
    id: "health", title: "Health, age and medical conditions", on: true,
    text: () => "Please tell us about any health problems, allergies, injuries, recent surgery, pregnancy or medication before the groom. Grooming can be stressful for senior pets and pets with health conditions. We take extra care, but you accept these risks.",
  },
  {
    id: "behaviour", title: "Behaviour", on: true,
    text: () => "Please tell us if your pet bites, is anxious or reacts to handling, dryers or other animals. For everyone's safety we may use a muzzle, or stop the groom if it isn't safe; the full price applies to work already done.",
  },
  {
    id: "fleas", title: "Fleas and ticks", on: true,
    text: () => "If we find fleas or ticks, a flea treatment will be added at the listed price, and we may need to clean and disinfect our equipment before the next pet.",
  },
  {
    id: "vaccines", title: "Vaccinations", on: true,
    text: () => "Your pet must be up to date on vaccinations required in your area (such as rabies). We may ask for proof of vaccination.",
  },
  {
    id: "emergency", title: "Emergency veterinary care", on: true,
    text: (o) => `If your pet becomes ill or injured during grooming and we can't reach you, you authorize ${o.business || "us"} to take your pet to the nearest veterinarian. You agree to pay for any veterinary costs.`,
  },
  {
    id: "cancel", title: "Cancellations and no-shows", on: true,
    text: (o) => `Please give at least ${o.noticeHours} hours' notice to cancel or reschedule. Late cancellations and no-shows${o.lateFee ? ` will be charged ${o.lateFee}` : " may be charged"}.`,
  },
  {
    id: "access", title: "Access, parking and power", on: true, only: "mobile",
    text: () => "Please make sure we can park close to your door and that your pet is ready at the appointment time. If we can't reach your pet within 15 minutes of arriving, the visit may count as a late cancellation.",
  },
  {
    id: "pickup", title: "Drop-off and pick-up", on: true, only: "salon",
    text: () => "Please pick up your pet within 30 minutes of our call that grooming is finished. Late pick-ups may be charged so we can keep our schedule for other pets.",
  },
  {
    id: "payment", title: "Payment", on: true,
    text: () => "Payment is due when grooming is finished. Final prices depend on your pet's size, coat condition and behaviour, and may differ from the estimate.",
  },
  {
    id: "results", title: "Haircut results", on: false,
    text: () => "We'll do our best to give you the style you ask for, but the result depends on your pet's coat condition, behaviour and safety. A shorter cut may be necessary.",
  },
  {
    id: "photos", title: "Photos", on: true,
    text: (o) => `${o.business || "We"} may share photos of your pet on our website and social media. Let us know if you'd rather we didn't.`,
  },
];

function buildForm(o: Opts, on: Record<string, boolean>): string {
  const visible = CLAUSES.filter((c) => !c.only || (c.only === "mobile") === o.mobile);
  const parts = visible
    .filter((c) => on[c.id])
    .map((c, i) => `${i + 1}. ${c.title}\n${c.text(o)}`);
  return [
    `${o.business || "Our business"}: Grooming Policy and Consent Form`,
    "",
    ...parts.flatMap((p) => [p, ""]),
    "By signing below, I confirm that I am the owner (or authorized agent) of the pet named below, that the information I gave is correct, and that I have read and agree to this grooming policy.",
    "",
    "Owner name: ______________________________   Phone: ____________________",
    "Pet name: ________________________________   Breed: ____________________",
    "Signature: _______________________________   Date: _____________________",
  ].join("\n");
}

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export default function ConsentFormGenerator() {
  const [opts, setOpts] = useState<Opts>({
    business: "",
    noticeHours: 24,
    lateFee: "50% of the groom price",
    mattingRate: "$15 per 15 minutes",
    mobile: true,
  });
  const [on, setOn] = useState<Record<string, boolean>>(Object.fromEntries(CLAUSES.map((c) => [c.id, c.on])));
  const generated = useMemo(() => buildForm(opts, on), [opts, on]);
  const [text, setText] = useState(generated);
  // Options changed: rebuild the form (edits made in the box are replaced).
  useEffect(() => setText(generated), [generated]);

  const set = (patch: Partial<Opts>) => setOpts((o) => ({ ...o, ...patch }));

  function printForm() {
    const w = window.open("", "_blank", "width=800,height=900");
    if (!w) return;
    const [title, ...rest] = text.split("\n");
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>body{font-family:Georgia,serif;max-width:720px;margin:40px auto;padding:0 24px;line-height:1.5;color:#111}
h1{font-size:22px;margin-bottom:20px}p{margin:0 0 6px;white-space:pre-wrap}.gap{height:10px}</style></head><body>
<h1>${escapeHtml(title)}</h1>${rest.map((l) => (l.trim() ? `<p>${escapeHtml(l)}</p>` : '<div class="gap"></div>')).join("")}
<script>window.onload=function(){window.print()}</script></body></html>`);
    w.document.close();
  }

  const visible = CLAUSES.filter((c) => !c.only || (c.only === "mobile") === opts.mobile);

  return (
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
      <div className={toolCard}>
        <h2 className="text-xl font-bold">Your details</h2>
        <div className="mt-5 space-y-4">
          <label className="block">
            <span className={toolLabel}>Business name</span>
            <input className={toolInput} placeholder="e.g. Happy Paws Mobile Grooming" value={opts.business} onChange={(e) => set({ business: e.target.value })} />
          </label>
          <div className="flex gap-2 rounded-xl border border-slate-300 p-1 text-sm" role="group" aria-label="Type of business">
            {[true, false].map((m) => (
              <button
                key={String(m)}
                type="button"
                onClick={() => set({ mobile: m })}
                className={`flex-1 rounded-lg px-3 py-2 font-semibold ${opts.mobile === m ? "bg-teal-700 text-white" : "text-slate-600"}`}
              >
                {m ? "🚐 Mobile groomer" : "🏠 Salon / home-based"}
              </button>
            ))}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={toolLabel}>Cancellation notice</span>
              <select className={toolInput} value={opts.noticeHours} onChange={(e) => set({ noticeHours: Number(e.target.value) })}>
                {[12, 24, 48, 72].map((h) => (
                  <option key={h} value={h}>
                    {h} hours
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={toolLabel}>Late cancellation fee</span>
              <input className={toolInput} placeholder="e.g. $40" value={opts.lateFee} onChange={(e) => set({ lateFee: e.target.value })} />
            </label>
          </div>
          <label className="block">
            <span className={toolLabel}>De-matting charge</span>
            <input className={toolInput} placeholder="e.g. $15 per 15 minutes" value={opts.mattingRate} onChange={(e) => set({ mattingRate: e.target.value })} />
          </label>
        </div>

        <h3 className="mt-6 font-semibold">Include these sections</h3>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {visible.map((c) => (
            <label key={c.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={Boolean(on[c.id])} onChange={(e) => setOn({ ...on, [c.id]: e.target.checked })} />
              <span>{c.title}</span>
            </label>
          ))}
        </div>
      </div>

      <div className={`${toolCard} border-teal-200`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-bold">Your consent form</h2>
          <div className="flex gap-2">
            <CopyButton text={text} />
            <button
              type="button"
              onClick={printForm}
              className="rounded-xl border border-slate-300 px-5 py-2.5 font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              Print / save PDF
            </button>
          </div>
        </div>
        <textarea
          className={`${toolInput} mt-4 h-[34rem] font-mono text-sm leading-relaxed`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          aria-label="Consent form text"
        />
        <p className="mt-3 text-xs text-slate-500">
          You can edit the text above; changing an option on the left rebuilds it. This is a template, not legal advice:
          check it fits the rules where you work.
        </p>
      </div>
    </div>
  );
}
