"use client";

import type { PetsGroomed } from "@/app/lib/petKinds";
import { useT } from "@/components/OwnerLanguage";

/*
 * Setup + editor: "Which pets do you groom?" With one kind, every dog / cat
 * choice disappears for clients and in the editor (app/lib/petKinds.ts).
 */
export default function PetsGroomedSetting({ value, onChange }: { value?: PetsGroomed; onChange: (next: PetsGroomed) => void }) {
  const v = value ?? "both";
  const t = useT();
  return (
    <fieldset className="space-y-2 rounded-2xl border bg-white p-4">
      <legend className="px-1 font-semibold">{t("Which pets do you groom?")}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {(
          [
            ["dogs", "🐶 Dogs only"],
            ["cats", "🐱 Cats only"],
            ["both", "🐶🐱 Dogs and cats"],
          ] as [PetsGroomed, string][]
        ).map(([key, title]) => (
          <label
            key={key}
            className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${v === key ? "border-teal-600 bg-teal-50 font-semibold" : "border-gray-200"}`}
          >
            <input type="radio" name="pets-groomed" checked={v === key} onChange={() => onChange(key)} />
            {t(title)}
          </label>
        ))}
      </div>
      <p className="text-xs text-gray-500">
        {t("With one kind, clients never see a dog / cat choice, and your Google title says {title}. You can change this any time.", { title: v === "cats" ? t("“Cat Grooming”") : t("“Dog Grooming”") })}
      </p>
    </fieldset>
  );
}
