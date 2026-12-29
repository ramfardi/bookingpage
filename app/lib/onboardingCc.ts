import type { CustomerConfig } from "./customerConfig";

/*
 * The optional CC address from setup (customer.email.onboardingCc): it also
 * gets the website links (welcome email, edit link). null when it isn't set,
 * isn't a valid address, or is the same as the main one.
 */
export function onboardingCc(customer: Pick<CustomerConfig, "email"> | null | undefined, to: string): string | null {
  const cc = customer?.email?.onboardingCc?.trim().toLowerCase() ?? "";
  if (!cc || cc === to.trim().toLowerCase()) return null;
  return cc.includes("@") && cc.includes(".") && !/\s/.test(cc) ? cc : null;
}
