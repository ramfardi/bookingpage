/*
 * Client mobile numbers (optional, asked on pet grooming booking forms)
 * and "Text client" links that open the groomer's own messaging app.
 * Pure, safe in the browser.
 */

/* Keep digits and one leading "+"; 7-15 digits, else null. */
export function cleanPhone(value: unknown): string | null {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  const plus = raw.startsWith("+");
  const digits = raw.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  // 10-digit North American numbers get +1 so links work from any phone.
  if (!plus && digits.length === 10) return `+1${digits}`;
  if (!plus && digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return plus ? `+${digits}` : digits;
}

/* "+16045550142" -> "(604) 555-0142" for North American numbers. */
export function formatPhone(phone: string): string {
  const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(phone);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : phone;
}

/*
 * sms: link with the message filled in. iPhones want "&body=",
 * Android "?body=".
 */
export function smsLink(phone: string, body: string, ios: boolean): string {
  return `sms:${phone}${ios ? "&" : "?"}body=${encodeURIComponent(body)}`;
}
