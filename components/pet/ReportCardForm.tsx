"use client";
import { useOwnerLanguage, useT } from "@/components/OwnerLanguage";
import { ownerLocale } from "@/app/lib/i18n/owner";

import { useState } from "react";

import { supabaseBrowser } from "@/app/lib/supabase-browser";
import { resizePhoto } from "@/app/lib/photoResize";

/*
 * Clients tab, past visit: send the owner a grooming report card
 * (photos + notes + next groom), POST /api/site/{siteId}/report-card.
 */

const input =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-teal-600 focus:outline-none";
const WEEKS = [3, 4, 5, 6, 8, 10, 12];

export default function ReportCardForm({
  siteId,
  editToken,
  eventUID,
  petName,
  sentAt,
  defaultWeeks = 6,
}: {
  siteId: string;
  editToken: string;
  eventUID: string;
  petName?: string | null;
  sentAt?: string | null;
  defaultWeeks?: number;
}) {
  const t = useT();
  const lang = useOwnerLanguage();
  const [open, setOpen] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [coat, setCoat] = useState("");
  const [behaviour, setBehaviour] = useState("");
  const [notes, setNotes] = useState("");
  const [weeks, setWeeks] = useState<number>(defaultWeeks);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState<string | null>(sentAt ?? null);

  async function addPhotos(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setError("");
    try {
      const next = [...photos];
      for (const file of Array.from(files).slice(0, 3 - photos.length)) {
        const { blob, ext } = await resizePhoto(file);
        const path = `report-cards/${crypto.randomUUID()}.${ext}`;
        const { error: upErr } = await supabaseBrowser.storage
          .from("gallery")
          .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
        if (upErr) throw new Error("Photo upload failed. Please try again.");
        next.push(supabaseBrowser.storage.from("gallery").getPublicUrl(path).data.publicUrl);
      }
      setPhotos(next);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Photo upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function send() {
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/site/${encodeURIComponent(siteId)}/report-card`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ eventUID, photos, coat, behaviour, notes, nextWeeks: weeks }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't send the report card.");
      setSent(json.sentAt);
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send the report card.");
    } finally {
      setSending(false);
    }
  }

  if (!open) {
    return (
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg border border-teal-600 px-3 py-1.5 text-sm font-semibold text-teal-800 hover:bg-teal-50"
        >
          📸 {sent ? t("Send another report card") : t("Send report card")}
        </button>
        {sent && (
          <span className="text-xs text-emerald-700">
            ✓ {t("Report card sent {date}", { date: new Date(sent).toLocaleDateString(ownerLocale(lang), { month: "short", day: "numeric" }) })}
          </span>
        )}
      </div>
    );
  }

  return (
    <div className="mt-3 space-y-3 rounded-xl border-2 border-teal-600 bg-white p-4">
      <p className="text-sm font-semibold text-gray-900">
        {petName ? t("Grooming report card for {pet}", { pet: petName }) : t("Grooming report card")}
      </p>

      <div>
        <div className="flex flex-wrap gap-2">
          {photos.map((url) => (
            <div key={url} className="flex flex-col items-center gap-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="h-20 w-20 rounded-lg object-cover" />
              <button
                type="button"
                aria-label={t("Remove photo")}
                onClick={() => setPhotos(photos.filter((p) => p !== url))}
                className="rounded-lg border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
              >
                {t("Remove")}
              </button>
            </div>
          ))}
          {photos.length < 3 && (
            <label className="flex h-20 w-20 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-xs text-gray-500 hover:border-teal-500">
              {uploading ? t("Uploading…") : t("+ Photo")}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                className="hidden"
                disabled={uploading}
                onChange={(e) => {
                  addPhotos(e.target.files);
                  e.target.value = "";
                }}
              />
            </label>
          )}
        </div>
        <p className="mt-1 text-xs text-gray-500">{t("Up to 3 photos, shrunk automatically before upload.")}</p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        <input className={input} placeholder={t("Coat, e.g. some tangles behind the ears")} maxLength={200} value={coat} onChange={(e) => setCoat(e.target.value)} />
        <input className={input} placeholder={t("Behaviour, e.g. calm, a bit nervous with the dryer")} maxLength={200} value={behaviour} onChange={(e) => setBehaviour(e.target.value)} />
      </div>
      <textarea
        className={input}
        rows={3}
        maxLength={1500}
        placeholder={t("Notes and tips for home, e.g. brush behind the ears twice a week")}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
      />
      <label className="flex flex-wrap items-center gap-2 text-sm text-gray-700">
        {t("Recommend the next groom in")}
        <select className="rounded-md border border-gray-300 px-2 py-1" value={weeks} onChange={(e) => setWeeks(Number(e.target.value))}>
          {WEEKS.map((w) => (
            <option key={w} value={w}>
              {t("{n} weeks", { n: w })}
            </option>
          ))}
        </select>
      </label>

      {error && <p className="text-sm text-red-600">{t(error)}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={send}
          disabled={sending || uploading}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {sending ? t("Sending…") : t("Email to client")}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-sm font-semibold text-gray-700">
          {t("Cancel")}
        </button>
      </div>
      <p className="text-xs text-gray-500">{t("The email includes a “Book the next groom” button and your review link.")}</p>
    </div>
  );
}
