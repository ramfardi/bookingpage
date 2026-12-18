import type { CustomerConfig } from "./customerConfig";

/*
 * Digital agreement (grooming policy). The groomer writes their policy;
 * clients tick "I agree" on the booking form. The acceptance time and a
 * short fingerprint of the exact text are saved with the appointment
 * (supabase/phase3.sql), so the groomer can show what was agreed.
 * Pure, safe in the browser.
 */

export const DEFAULT_AGREEMENT_TITLE = "Grooming policy";

export const DEFAULT_AGREEMENT_TEXT = `Matting: Severely matted coats may need to be shaved short for your pet's comfort and safety. Extra time for de-matting is charged as quoted.

Health and age: Please tell us about any health problems, injuries or recent surgery. Grooming can be stressful for senior pets and pets with health conditions; we take extra care, but you accept these risks.

Behaviour: Please tell us if your pet bites or is anxious. We may stop a groom if it isn't safe for your pet or the groomer; the full price applies to work already done.

Fleas and ticks: If we find fleas or ticks, a flea treatment will be added at the listed price.

Vaccinations: Your pet should be up to date on vaccinations required in your area.

Cancellations: Please give at least 24 hours' notice to cancel or reschedule. Late cancellations and no-shows may be charged.

Photos: We may share photos of your pet on our website and social media. Let us know if you'd rather we didn't.`;

export type ActiveAgreement = { title: string; text: string; version: string };

/* Short fingerprint of the text (FNV-1a), so we know which version was agreed. */
export function agreementVersion(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function activeAgreement(config?: Pick<CustomerConfig, "agreement"> | null): ActiveAgreement | null {
  const a = config?.agreement;
  if (!a?.enabled) return null;
  const text = (a.text ?? "").trim();
  if (!text) return null;
  return { title: a.title?.trim() || DEFAULT_AGREEMENT_TITLE, text, version: agreementVersion(text) };
}
