"use client";

import { useState } from "react";
import { trackEsInterestConversion } from "@/components/GoogleAdsTag";

/*
 * "Avísame cuando esté en español": email (and city) for the Spanish pet
 * grooming pages. Posts to /api/es-interest, which emails the admin.
 * Counts as a Google Ads conversion once NEXT_PUBLIC_GOOGLE_ADS_ES_INTEREST_LABEL is set.
 */
export default function EsInterestForm({ page, dark = false }: { page: string; dark?: boolean }) {
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/es-interest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, city, page, website }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "No se pudo enviar.");
      setState("sent");
      trackEsInterestConversion();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar.");
      setState("idle");
    }
  }

  if (state === "sent") {
    return (
      <p className={`rounded-2xl p-4 font-medium ${dark ? "bg-white/10 text-white" : "bg-emerald-50 text-emerald-900"}`}>
        ✓ ¡Gracias! Te escribiremos en cuanto esté en español. Mientras tanto, puedes crear tu página gratis.
      </p>
    );
  }

  const input = `w-full rounded-xl border px-4 py-3 text-base ${dark ? "border-white/20 bg-white/10 text-white placeholder:text-white/60" : "border-slate-300 bg-white text-slate-900"}`;
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-[1.4fr_1fr]">
        <label className="block">
          <span className="sr-only">Correo electrónico</span>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" autoComplete="email" className={input} />
        </label>
        <label className="block">
          <span className="sr-only">Ciudad (opcional)</span>
          <input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Ciudad (opcional)" autoComplete="address-level2" className={input} />
        </label>
      </div>
      {/* Hidden from people; bots fill it in. */}
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
        name="website"
      />
      <button
        type="submit"
        disabled={state === "sending"}
        className={`rounded-xl px-6 py-3 font-semibold transition disabled:opacity-60 ${dark ? "bg-white text-slate-900 hover:bg-slate-100" : "bg-teal-700 text-white hover:bg-teal-800"}`}
      >
        {state === "sending" ? "Enviando…" : "Avísame cuando esté en español"}
      </button>
      {error && <p className={`text-sm ${dark ? "text-red-200" : "text-red-600"}`}>{error}</p>}
      <p className={`text-xs ${dark ? "text-white/60" : "text-slate-500"}`}>Solo te escribiremos sobre la versión en español. Nada de spam.</p>
    </form>
  );
}
