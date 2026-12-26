import type { ActiveDeposit } from "@/app/lib/deposit";
import { pick, type ClientLanguage } from "@/app/lib/i18n";
import { booking } from "@/app/lib/i18n/text/booking";

/* Shown on the booking form when the business asks for a deposit. */
export default function DepositNotice({
  deposit,
  businessName,
  lang = "en",
}: {
  deposit: ActiveDeposit;
  businessName?: string;
  lang?: ClientLanguage;
}) {
  const tx = pick(booking, lang);
  return (
    <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-start text-sm text-indigo-900">
      <p className="font-semibold">{tx.deposit(deposit.label)}</p>
      <p className="mt-1">
        {tx.depositText(businessName || tx.theBusiness)}
      </p>
      {deposit.policy && <p className="mt-1 text-indigo-800">{deposit.policy}</p>}
    </div>
  );
}
