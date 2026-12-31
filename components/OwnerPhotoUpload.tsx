"use client";

import { useState } from "react";

import { supabaseBrowser } from "@/app/lib/supabase-browser";
import { prepareOwnerPhoto } from "@/app/lib/ownerPhoto";
import { useT } from "@/components/OwnerLanguage";

/*
 * Optional "photo of you" for the About page (setup + editor).
 * Cropped square, resized and compressed in the browser before upload
 * (app/lib/ownerPhoto.ts), stored in the public "gallery" bucket.
 */
export default function OwnerPhotoUpload({
  photoUrl,
  ownerName,
  onChange,
}: {
  photoUrl?: string;
  ownerName?: string;
  onChange: (next: { ownerPhoto?: string; ownerName?: string }) => void;
}) {
  const [busy, setBusy] = useState(false);
  const t = useT();
  const [error, setError] = useState("");
  const [savedKb, setSavedKb] = useState<number | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError("");
    setSavedKb(null);
    try {
      const { blob, ext } = await prepareOwnerPhoto(file);
      const path = `owners/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabaseBrowser.storage
        .from("gallery")
        .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
      if (uploadError) throw new Error("Upload failed. Please try again.");
      const { data } = supabaseBrowser.storage.from("gallery").getPublicUrl(path);
      setSavedKb(Math.max(1, Math.round(blob.size / 1024)));
      onChange({ ownerPhoto: data.publicUrl, ownerName });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-xl border bg-gray-50 p-4">
      <p className="text-sm font-medium text-gray-800">
        {t("Photo of you")} <span className="font-normal text-gray-500">{t("(optional)")}</span>
      </p>
      <p className="mt-1 text-xs text-gray-500">
        {t("Shown at the top of your About page. Clients book more readily when they can see who they'll meet. A clear, smiling head-and-shoulders photo works best.")}
      </p>

      <div className="mt-3 flex items-center gap-4">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt="Your photo"
            width={80}
            height={80}
            className="h-20 w-20 shrink-0 rounded-full border-2 border-white object-cover shadow"
          />
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-gray-200 text-2xl text-gray-400">
            👤
          </div>
        )}

        <div className="min-w-0 flex-1 space-y-2">
          <label className="inline-flex cursor-pointer items-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            {busy ? t("Optimizing…") : photoUrl ? t("Change photo") : t("Upload photo")}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) upload(file);
              }}
            />
          </label>
          {photoUrl && (
            <button
              type="button"
              className="ml-3 text-sm text-red-600 hover:underline"
              onClick={() => onChange({ ownerPhoto: "", ownerName })}
            >
              {t("Remove")}
            </button>
          )}
          {savedKb !== null && <p className="text-xs text-emerald-700">{t("Optimized to {n} KB.", { n: savedKb })}</p>}
          {error && <p className="text-xs text-red-600">{t(error)}</p>}
        </div>
      </div>

      <input
        className="mt-3 w-full rounded-md border p-2 text-sm"
        placeholder={t("Caption, e.g. Sarah, owner & lead groomer")}
        maxLength={80}
        value={ownerName ?? ""}
        onChange={(e) => onChange({ ownerPhoto: photoUrl, ownerName: e.target.value })}
      />
    </div>
  );
}
