"use client";
import { useT } from "@/components/OwnerLanguage";

import { useMemo, useState } from "react";
import {
  IMPORT_FIELDS,
  guessMapping,
  hasRealEmail,
  parseCsv,
  toClients,
  type ImportField,
  type Mapping,
} from "@/app/lib/csvImport";

/*
 * Clients tab -> "Import from CSV". Works with an export from MoeGo,
 * Gingr, Square, or any spreadsheet saved as CSV. The file is read in the
 * browser; we guess the columns, the groomer checks them, then clients
 * are sent in batches and merged (nothing already saved is overwritten).
 */

const BATCH = 200;

type Api = (method: "GET" | "POST", params?: string, body?: unknown) => Promise<any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export default function ImportClients({ api, onDone, onCancel }: { api: Api; onDone: () => void; onCancel: () => void }) {
  const t = useT();
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Mapping>({});
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ clients: number; newClients: number; pets: number } | null>(null);

  const headers = rows[0] ?? [];
  const body = rows.slice(1);
  const { clients, skipped } = useMemo(() => toClients(body, mapping), [body, mapping]);
  const petCount = clients.reduce((s, c) => s + c.pets.length, 0);
  const noEmail = clients.filter((c) => !hasRealEmail(c.email)).length;

  async function readFile(file: File) {
    setError("");
    setResult(null);
    if (file.size > 5 * 1024 * 1024) {
      setError(t("That file is over 5 MB. Please split it into smaller files."));
      return;
    }
    const parsed = parseCsv(await file.text());
    if (parsed.length < 2) {
      setError(t("We couldn't find any rows in that file. Save it as CSV (comma separated) and try again."));
      return;
    }
    setFileName(file.name);
    setRows(parsed);
    setMapping(guessMapping(parsed[0]));
  }

  async function importAll() {
    setBusy(true);
    setError("");
    const total = { clients: 0, newClients: 0, pets: 0 };
    try {
      for (let i = 0; i < clients.length; i += BATCH) {
        setProgress(t("Importing {n} of {total}…", { n: Math.min(i + BATCH, clients.length), total: clients.length }));
        const r = await api("POST", "", { action: "importClients", clients: clients.slice(i, i + BATCH) });
        total.clients += r.clients ?? 0;
        total.newClients += r.newClients ?? 0;
        total.pets += r.pets ?? 0;
      }
      setResult(total);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed. Please try again.");
    } finally {
      setBusy(false);
      setProgress("");
    }
  }

  if (result) {
    return (
      <div className="rounded-2xl border bg-white p-5">
        <p className="text-lg font-semibold text-emerald-700">{t("✓ Import finished")}</p>
        <p className="mt-2 text-sm text-gray-700">
          {t("{new} new, {updated} updated, {pets} pets added.", { new: result.newClients, updated: result.clients - result.newClients, pets: result.pets })}
        </p>
        <button type="button" onClick={onDone} className="mt-4 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800">
          {t("See my clients")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-2xl border bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold text-gray-900">{t("Import clients from a CSV file")}</p>
          <p className="mt-1 text-sm text-gray-600">
            {t("Export your clients from MoeGo, Gingr, Square or a spreadsheet as CSV. We'll add clients, phone numbers, notes, pets and vaccination dates. Nothing you've already saved is overwritten.")}
          </p>
        </div>
        <button type="button" onClick={onCancel} className="text-sm text-gray-500 hover:text-gray-800">
          {t("Cancel")}
        </button>
      </div>

      <label className="flex cursor-pointer items-center justify-center rounded-xl border-2 border-dashed border-teal-300 bg-teal-50/50 p-5 text-sm font-semibold text-teal-800 hover:bg-teal-50">
        {fileName ? `📄 ${fileName} · ${t("choose another file")}` : t("📄 Choose a CSV file")}
        <input
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) readFile(f);
          }}
        />
      </label>

      {headers.length > 0 && (
        <>
          <div>
            <p className="text-sm font-semibold text-gray-900">{t("Check the columns")}</p>
            <p className="text-xs text-gray-500">{t("We guessed these from your file. Each client needs an email or a phone number.")}</p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {IMPORT_FIELDS.map(([field, title]) => (
                <label key={field} className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-gray-700">{t(title)}</span>
                  <select
                    className="w-44 rounded-lg border border-gray-300 px-2 py-1 text-sm"
                    value={mapping[field] ?? ""}
                    onChange={(e) => {
                      const next = { ...mapping };
                      if (e.target.value === "") delete next[field as ImportField];
                      else next[field as ImportField] = Number(e.target.value);
                      setMapping(next);
                    }}
                  >
                    <option value="">{t("Not in file")}</option>
                    {headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h || t("Column {n}", { n: i + 1 })}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm font-semibold text-gray-900">{t("Preview")}</p>
            <ul className="mt-2 divide-y rounded-xl border text-sm">
              {clients.slice(0, 5).map((c) => (
                <li key={c.email} className="px-3 py-2">
                  <span className="font-medium text-gray-900">{c.name || t("(no name)")}</span>
                  <span className="text-gray-500">
                    {" · "}
                    {hasRealEmail(c.email) ? c.email : t("no email")}
                    {c.phone ? ` · ${c.phone}` : ""}
                  </span>
                  {c.pets.length > 0 && (
                    <span className="block text-xs text-gray-600">
                      🐾 {c.pets.map((p) => `${p.name}${p.breed ? ` (${p.breed})` : ""}${p.vaccines.length ? " 💉" : ""}`).join(", ")}
                    </span>
                  )}
                </li>
              ))}
              {clients.length === 0 && <li className="px-3 py-2 text-gray-500">{t("No clients found. Check the Email and Phone columns.")}</li>}
            </ul>
            <p className="mt-2 text-xs text-gray-500">
              {t("{clients} clients, {pets} pets", { clients: clients.length, pets: petCount })}
              {noEmail ? ` · ${t("{n} without email (kept by phone; merged when they book)", { n: noEmail })}` : ""}
              {skipped ? ` · ${t("{n} rows skipped (no email or phone)", { n: skipped })}` : ""}
            </p>
          </div>

          {error && <p className="text-sm text-red-600">{t(error)}</p>}
          <button
            type="button"
            disabled={busy || clients.length === 0}
            onClick={importAll}
            className="w-full rounded-xl bg-teal-700 px-5 py-3 font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {busy ? progress || t("Importing…") : t(clients.length === 1 ? "Import 1 client" : "Import {n} clients", { n: clients.length })}
          </button>
        </>
      )}
      {!headers.length && error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
