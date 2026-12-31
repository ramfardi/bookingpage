"use client";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { DEFAULT_AGREEMENT_TEXT, DEFAULT_AGREEMENT_TITLE } from "@/app/lib/agreement";
import { useT } from "@/components/OwnerLanguage";

/*
 * Grooming policy (setup + editor). Clients tick "I agree" on the
 * booking form; acceptance is saved with each appointment.
 */

type Agreement = NonNullable<CustomerConfig["agreement"]>;

const input =
  "w-full rounded-lg border border-gray-300 p-2 text-sm focus:border-teal-600 focus:outline-none";

export default function AgreementSettings({
  agreement,
  onChange,
}: {
  agreement?: Agreement | null;
  onChange: (next: Agreement) => void;
}) {
  const a: Agreement = agreement ?? { enabled: false, title: DEFAULT_AGREEMENT_TITLE, text: DEFAULT_AGREEMENT_TEXT };
  const set = (patch: Partial<Agreement>) => onChange({ ...a, ...patch });
  const t = useT();

  return (
    <div className="rounded-2xl border bg-white p-4 space-y-3">
      <div>
        <h3 className="font-semibold">{t("Grooming policy (digital agreement)")}</h3>
        <p className="mt-1 text-sm text-gray-500">
          {t("Clients must tick “I agree” before booking. We save when they agreed and which version, on each visit in Clients: useful if there's ever a disagreement about matting, a shave-down or a late cancellation.")}
        </p>
      </div>

      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" checked={a.enabled} onChange={(e) => set({ enabled: e.target.checked })} />
        <span>{t("Ask clients to agree to my policy")}</span>
      </label>

      {a.enabled && (
        <div className="space-y-2">
          <input
            className={input}
            maxLength={60}
            placeholder={DEFAULT_AGREEMENT_TITLE}
            value={a.title ?? ""}
            onChange={(e) => set({ title: e.target.value })}
          />
          <textarea
            className={`${input} font-normal`}
            rows={10}
            maxLength={5000}
            value={a.text}
            onChange={(e) => set({ text: e.target.value })}
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
            <span>{t("Edit it to match how you work. Changing the text creates a new version.")}</span>
            <button
              type="button"
              className="font-semibold text-teal-700 hover:underline"
              onClick={() => set({ title: DEFAULT_AGREEMENT_TITLE, text: DEFAULT_AGREEMENT_TEXT })}
            >
              {t("Reset to our template")}
            </button>
          </div>
          <p className="text-xs text-gray-400">
            {t("This template is a starting point, not legal advice.")}
          </p>
        </div>
      )}
    </div>
  );
}
