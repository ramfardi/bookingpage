"use client";

import type { CustomerConfig } from "@/app/lib/customerConfig";
import { activeAgreement, DEFAULT_AGREEMENT_TITLE } from "@/app/lib/agreement";
import { pick } from "@/app/lib/i18n";
import { booking } from "@/app/lib/i18n/text/booking";

/*
 * Booking form: "I agree to the grooming policy" (when the groomer has
 * one). Submitted as agreement=on plus the policy version.
 */
export default function AgreementCheckbox({ customer }: { customer: CustomerConfig }) {
  const agreement = activeAgreement(customer);
  if (!agreement) return null;
  const tx = pick(booking, customer);
  // The built-in title is shown in the site's language; the groomer's own title as typed.
  const title = agreement.title === DEFAULT_AGREEMENT_TITLE ? tx.defaultPolicyTitle : agreement.title;

  return (
    <div className="rounded-xl border bg-gray-50 p-3 text-sm">
      <details>
        <summary className="cursor-pointer font-semibold text-gray-900">{tx.readOur(title)}</summary>
        <div className="mt-2 max-h-56 overflow-y-auto whitespace-pre-line rounded-lg bg-white p-3 text-gray-700 ring-1 ring-gray-200">
          {agreement.text}
        </div>
      </details>
      <label className="mt-2 flex items-start gap-2 text-gray-800">
        <input type="checkbox" name="agreement" required className="mt-0.5" />
        <span>
          {tx.iAgree(title)}
        </span>
      </label>
      <input type="hidden" name="agreement_version" value={agreement.version} />
    </div>
  );
}
