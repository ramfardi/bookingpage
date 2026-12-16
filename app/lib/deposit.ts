import type { CustomerConfig } from "./customerConfig";

/*
 * Appointment deposits (option 1: the business's own payment link).
 *
 * The owner pastes a payment link from Stripe, Square, PayPal etc. The
 * client gets it in their confirmation email, so they only pay after
 * the business has accepted the time. SimpleBookMe never handles the
 * money and can't see payments: the owner marks each visit's deposit as
 * paid in the Clients tab.
 */

export type ActiveDeposit = {
  label: string; // "$20 deposit, taken off your groom price"
  url: string; // https payment link
  policy: string | null;
};

export function isHttpsUrl(value?: string | null): boolean {
  if (!value) return false;
  try {
    return new URL(value.trim()).protocol === "https:";
  } catch {
    return false;
  }
}

/* The site's deposit if it's switched on and complete, otherwise null. */
export function activeDeposit(
  config?: Pick<CustomerConfig, "deposit"> | null
): ActiveDeposit | null {
  const d = config?.deposit;
  if (!d?.enabled) return null;
  const label = d.amountLabel?.trim();
  const url = d.stripePaymentLink?.trim();
  if (!label || !url || !isHttpsUrl(url)) return null;
  return { label, url, policy: d.policy?.trim() || null };
}
