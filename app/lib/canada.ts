/*
 * Pro Plus (automatic text reminders) is Canada only: texting Canadian
 * mobile numbers from our Canadian number needs no carrier registration
 * and costs cents. Elsewhere it's either not allowed without registration
 * (US) or expensive (overseas). These checks keep it that way:
 *
 * - businessInCanada: who may buy Pro Plus and whose texts are sent.
 * - isCanadianMobile: the only numbers a text is ever sent to.
 *
 * Pure, safe in the browser.
 */

import type { CustomerConfig } from "./customerConfig";
import { cleanPhone } from "./phone";

/* Canadian area codes (NANP), geographic only. Add new ones as they're introduced. */
const CA_AREA_CODES = new Set([
  "204", "226", "236", "249", "250", "257", "263", "289", "306", "343", "354", "365", "367", "368", "382", "387",
  "403", "416", "418", "428", "431", "437", "438", "450", "460", "468", "474", "506", "514", "519", "537", "548",
  "579", "581", "584", "587", "604", "613", "639", "647", "672", "683", "705", "709", "742", "753", "778", "780",
  "782", "807", "819", "825", "867", "873", "879", "902", "905", "942",
]);

const CA_TIME_ZONES = new Set([
  "America/St_Johns", "America/Halifax", "America/Glace_Bay", "America/Moncton", "America/Goose_Bay",
  "America/Toronto", "America/Montreal", "America/Nipigon", "America/Thunder_Bay", "America/Iqaluit", "America/Pangnirtung",
  "America/Atikokan", "America/Blanc-Sablon", "America/Winnipeg", "America/Rainy_River", "America/Rankin_Inlet",
  "America/Resolute", "America/Regina", "America/Swift_Current", "America/Edmonton", "America/Cambridge_Bay",
  "America/Yellowknife", "America/Inuvik", "America/Creston", "America/Dawson_Creek", "America/Fort_Nelson",
  "America/Vancouver", "America/Whitehorse", "America/Dawson",
  "Canada/Newfoundland", "Canada/Atlantic", "Canada/Eastern", "Canada/Central", "Canada/Saskatchewan",
  "Canada/Mountain", "Canada/Pacific", "Canada/Yukon",
]);

const PROVINCES = new Set([
  "ab", "bc", "mb", "nb", "nl", "ns", "nt", "nu", "on", "pe", "qc", "sk", "yt",
  "alberta", "british columbia", "manitoba", "new brunswick", "newfoundland and labrador", "newfoundland",
  "nova scotia", "northwest territories", "nunavut", "ontario", "prince edward island", "quebec", "québec",
  "saskatchewan", "yukon",
]);

/*
 * The business is in Canada: its country says so; else its province; else
 * its time zone. A country or province set to anything else means no.
 */
export function businessInCanada(c: Pick<CustomerConfig, "contact" | "timeZone"> | null | undefined): boolean {
  const country = c?.contact?.country?.trim().toLowerCase();
  if (country) return country === "canada" || country === "ca";
  const province = c?.contact?.province?.trim().toLowerCase();
  if (province) return PROVINCES.has(province);
  return CA_TIME_ZONES.has(c?.timeZone?.trim() ?? "");
}

/* A Canadian number (+1 and a Canadian area code). */
export function isCanadianMobile(phone: unknown): boolean {
  const p = cleanPhone(phone);
  const m = p ? /^\+1([2-9]\d{2})[2-9]\d{6}$/.exec(p) : null;
  return Boolean(m && CA_AREA_CODES.has(m[1]));
}
