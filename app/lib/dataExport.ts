import "server-only";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getSupabase } from "@/app/lib/supabase";

/*
 * "Download my data" (pet grooming, editor → Account & data): one zip with
 * a CSV per kind of record (clients, pets, appointments, invoices,
 * payments...) and the website's settings as JSON. Internal ids for
 * emails, texts and Stripe are left out; everything the owner entered or
 * their clients sent is in.
 */

const FILES: { table: string; file: string; order: string }[] = [
  { table: "client_profiles", file: "clients.csv", order: "client_email" },
  { table: "client_pets", file: "pets.csv", order: "client_email" },
  { table: "booking_appointments", file: "appointments.csv", order: "appointment_at" },
  { table: "cancelled_appointments", file: "cancelled_appointments.csv", order: "appointment_at" },
  { table: "invoices", file: "invoices.csv", order: "created_at" },
  { table: "appointment_payments", file: "payments.csv", order: "created_at" },
  { table: "waitlist", file: "waitlist.csv", order: "created_at" },
  { table: "appointment_series", file: "repeat_appointments.csv", order: "created_at" },
];

/* Our own bookkeeping, not the owner's data. */
const INTERNAL = /(resend_id|_sid$|quota|token|hash|^stripe_|payment_intent|checkout_session|_counted$|^site_id$)/;

async function allRows(table: string, siteId: string, order: string): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  for (let from = 0; from < 50_000; from += 1000) {
    let { data, error } = await getSupabase().from(table).select("*").eq("site_id", siteId).order(order).range(from, from + 999);
    // Ordering column missing in an older table: unordered is fine.
    if (error) ({ data, error } = await getSupabase().from(table).select("*").eq("site_id", siteId).range(from, from + 999));
    if (error) return out; // table not created on this database
    out.push(...((data ?? []) as Record<string, unknown>[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  const cols: string[] = [];
  for (const r of rows) for (const k of Object.keys(r)) if (!INTERNAL.test(k) && !cols.includes(k)) cols.push(k);
  const cell = (v: unknown) => {
    if (v === null || v === undefined) return "";
    const s = typeof v === "object" ? JSON.stringify(v) : String(v);
    // Excel: values starting with = + - @ could run as formulas.
    const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  return "﻿" + [cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n") + "\r\n";
}

export async function buildExport(siteId: string, customer: CustomerConfig): Promise<Uint8Array> {
  const files: { name: string; content: string }[] = [];
  const counts: string[] = [];
  for (const f of FILES) {
    const rows = await allRows(f.table, siteId, f.order);
    files.push({ name: f.file, content: toCsv(rows) });
    counts.push(`${f.file}: ${rows.length} row${rows.length === 1 ? "" : "s"}`);
  }
  const settings = { ...customer } as Record<string, unknown>;
  delete settings.entitlements;
  delete settings.editToken;
  files.push({ name: "website_settings.json", content: JSON.stringify(settings, null, 2) });
  files.push({
    name: "README.txt",
    content: [
      `Your SimpleBookMe data: ${customer.businessName || siteId}`,
      `Exported ${new Date().toISOString()}`,
      "",
      ...counts,
      "website_settings.json: your website, services, prices, hours, team and settings",
      "",
      "CSV files open in Excel, Google Sheets or Numbers. Dates are in UTC.",
      "Photos you uploaded are linked by their web address in these files.",
    ].join("\r\n"),
  });
  return zip(files);
}

/* ---------- a small zip writer (stored, no compression) ---------- */

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function zip(files: { name: string; content: string }[]): Uint8Array {
  const enc = new TextEncoder();
  const now = new Date();
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;

  for (const f of files) {
    const name = enc.encode(f.name);
    const data = enc.encode(f.content);
    const crc = crc32(data);

    const local = new Uint8Array(30 + name.length + data.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 names
    lv.setUint16(8, 0, true); // stored
    lv.setUint16(10, time, true);
    lv.setUint16(12, date, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true);
    local.set(name, 30);
    local.set(data, 30 + name.length);
    locals.push(local);

    const central = new Uint8Array(46 + name.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // made by
    cv.setUint16(6, 20, true); // needed
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, time, true);
    cv.setUint16(14, date, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true);
    central.set(name, 46);
    centrals.push(central);

    offset += local.length;
  }

  const centralSize = centrals.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, files.length, true);
  ev.setUint16(10, files.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  const out = new Uint8Array(offset + centralSize + end.length);
  let p = 0;
  for (const part of [...locals, ...centrals, end]) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}
