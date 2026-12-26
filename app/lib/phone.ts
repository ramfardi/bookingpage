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
  // North American numbers get +1 so links work from any phone. Only real
  // ones: the area code and exchange never start with 0 or 1, so local
  // numbers from elsewhere (e.g. South Africa's 082 123 4567) stay as typed.
  const nanp = /^[2-9]\d{2}[2-9]\d{6}$/;
  if (!plus && nanp.test(digits)) return `+1${digits}`;
  if (!plus && digits.length === 11 && digits.startsWith("1") && nanp.test(digits.slice(1))) return `+${digits}`;
  return plus ? `+${digits}` : digits;
}

/* "+16045550142" -> "(604) 555-0142" for North American numbers. */
export function formatPhone(phone: string): string {
  const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(phone);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : phone;
}

/*
 * Country calling code from the site's time zone, for numbers typed the
 * local way ("050 123 4567" in Dubai). Arab countries, where most clients
 * message on WhatsApp; elsewhere numbers stay as typed.
 */
const TZ_CALLING_CODE: Record<string, string> = {
  "Asia/Dubai": "971", "Asia/Riyadh": "966", "Asia/Qatar": "974", "Asia/Muscat": "968", "Asia/Bahrain": "973",
  "Asia/Kuwait": "965", "Asia/Amman": "962", "Asia/Beirut": "961", "Africa/Cairo": "20", "Africa/Casablanca": "212",
  "Africa/Tunis": "216", "Africa/Algiers": "213", "Asia/Baghdad": "964", "Asia/Gaza": "970", "Asia/Hebron": "970",
  "Asia/Aden": "967", "Africa/Tripoli": "218", "Africa/Khartoum": "249", "Asia/Damascus": "963",
};
const EIGHT_DIGIT = new Set(["968", "974", "973", "965"]);
export const callingCodeFor =(timeZone?: string | null): string | undefined => (timeZone ? TZ_CALLING_CODE[timeZone] : undefined);

/*
 * The number in international digits for links: "00971..." and, with the
 * site's calling code, a local "050 123 4567" -> "971501234567".
 */
export function internationalDigits(phone: string, callingCode?: string): string {
  const clean = cleanPhone(phone) ?? phone;
  const digits = clean.replace(/[^0-9]/g, "");
  if (clean.startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  if (callingCode && digits.startsWith("0")) return callingCode + digits.slice(1);
  // Oman, Qatar, Bahrain and Kuwait: 8-digit local numbers with no leading 0.
  if (callingCode && EIGHT_DIGIT.has(callingCode) && digits.length === 8) return callingCode + digits;
  return digits;
}

/*
 * WhatsApp chat link (wa.me) with the message filled in. WhatsApp needs the
 * full international number: "+34 612 345 678" works, a local "612 345 678"
 * doesn't (North American numbers get +1 from cleanPhone; local numbers in
 * Arab countries get the code from callingCode).
 */
export function whatsappLink(phone: string, body = "", callingCode?: string): string {
  const digits = internationalDigits(phone, callingCode);
  return `https://wa.me/${digits}${body ? `?text=${encodeURIComponent(body)}` : ""}`;
}

/* A message link: WhatsApp when the site uses it, else the phone's texting app. */
export function messageLink(phone: string, body: string, ios: boolean, whatsapp?: boolean, callingCode?: string): string {
  return whatsapp ? whatsappLink(phone, body, callingCode) : smsLink(phone, body, ios);
}

/*
 * sms: link with the message filled in. iPhones want "&body=",
 * Android "?body=".
 */
export function smsLink(phone: string, body: string, ios: boolean): string {
  return `sms:${phone}${ios ? "&" : "?"}body=${encodeURIComponent(body)}`;
}
