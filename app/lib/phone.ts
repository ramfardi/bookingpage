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
 * WhatsApp chat link (wa.me) with the message filled in. WhatsApp needs the
 * full international number: "+34 612 345 678" works, a local "612 345 678"
 * doesn't (North American numbers get +1 from cleanPhone).
 */
export function whatsappLink(phone: string, body = ""): string {
  const digits = (cleanPhone(phone) ?? phone).replace(/[^0-9]/g, "");
  return `https://wa.me/${digits}${body ? `?text=${encodeURIComponent(body)}` : ""}`;
}

/* A message link: WhatsApp when the site uses it, else the phone's texting app. */
export function messageLink(phone: string, body: string, ios: boolean, whatsapp?: boolean): string {
  return whatsapp ? whatsappLink(phone, body) : smsLink(phone, body, ios);
}

/*
 * sms: link with the message filled in. iPhones want "&body=",
 * Android "?body=".
 */
export function smsLink(phone: string, body: string, ios: boolean): string {
  return `sms:${phone}${ios ? "&" : "?"}body=${encodeURIComponent(body)}`;
}
