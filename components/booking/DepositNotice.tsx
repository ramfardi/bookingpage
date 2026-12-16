import type { ActiveDeposit } from "@/app/lib/deposit";

/* Shown on the booking form when the business asks for a deposit. */
export default function DepositNotice({
  deposit,
  businessName,
}: {
  deposit: ActiveDeposit;
  businessName?: string;
}) {
  return (
    <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-left text-sm text-indigo-900">
      <p className="font-semibold">Deposit: {deposit.label}</p>
      <p className="mt-1">
        Nothing to pay now. Once {businessName || "the business"} confirms your appointment,
        your confirmation email will include a link to pay the deposit.
      </p>
      {deposit.policy && <p className="mt-1 text-indigo-800">{deposit.policy}</p>}
    </div>
  );
}
