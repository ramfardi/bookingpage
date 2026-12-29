import "server-only";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { getEntitlements } from "@/app/lib/plan";
import { bookableGroomers, staffOffered, visibleMembers, type Groomer } from "@/app/lib/staff";

/*
 * Who can be booked on a site right now (app/lib/staff.ts): the owner,
 * plus the groomers its plan has seats for. Skips the plan lookup when
 * there's no team.
 */
// entitlements: pass them when the caller already has them (saves two queries).
export async function loadGroomers(siteId: string, customer: CustomerConfig, entitlements?: { staffSeats: number }): Promise<Groomer[]> {
  if (!staffOffered() || customer.templateId !== "pet" || !visibleMembers(customer).length) {
    return bookableGroomers(customer, 0);
  }
  return bookableGroomers(customer, (entitlements ?? (await getEntitlements(siteId, customer))).staffSeats);
}
