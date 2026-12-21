"use client";

import { useState } from "react";

/* Shared bits for the interactive pet grooming tools. */

export const toolInput =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100";
export const toolLabel = "mb-1 block text-sm font-medium text-slate-700";
export const toolCard = "rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-8";

/* A number field that allows typing freely ("", "1.", ...) and reports a clean number. */
export function NumberField({
  label,
  value,
  onChange,
  prefix,
  suffix,
  step = "any",
  hint,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  prefix?: string;
  suffix?: string;
  step?: string;
  hint?: string;
}) {
  const [text, setText] = useState(String(value));
  return (
    <label className="block">
      <span className={toolLabel}>{label}</span>
      <span className="flex items-center gap-2">
        {prefix && <span className="text-slate-500">{prefix}</span>}
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step={step}
          className={toolInput}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value);
            onChange(Number.isFinite(n) && n >= 0 ? n : 0);
          }}
        />
        {suffix && <span className="shrink-0 text-sm text-slate-500">{suffix}</span>}
      </span>
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1800);
        } catch {
          // Clipboard blocked: the text stays selectable on the page.
        }
      }}
      className="rounded-xl bg-teal-700 px-5 py-2.5 font-semibold text-white transition hover:bg-teal-800"
    >
      {done ? "Copied ✓" : label}
    </button>
  );
}

export const money = (n: number, symbol = "$") =>
  `${symbol}${Number.isInteger(n) ? n.toLocaleString("en-US") : n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
