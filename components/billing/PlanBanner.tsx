"use client";
import { useT } from "@/components/OwnerLanguage";

import { useEffect, useState } from "react";

import { FREE_BOOKINGS, type Entitlements } from "@/app/lib/petPlans";

/*
 * Editor banner (pet grooming): trial days left, trial ended (booking
 * paused), cancelled plan or failed payment. Opens the Billing panel.
 */
export default function PlanBanner({
  siteId,
  editToken,
  onOpenBilling,
  refreshKey = 0,
}: {
  siteId: string;
  editToken: string;
  onOpenBilling: () => void;
  refreshKey?: number;
}) {
  const t = useT();
  const [ent, setEnt] = useState<Entitlements | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/billing/status?site=${encodeURIComponent(siteId)}`, {
      headers: { "x-edit-token": editToken },
      cache: "no-store",
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => !cancelled && setEnt(json))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [siteId, editToken, refreshKey]);

  if (!ent || ent.source === "not-pet") return null;

  let tone = "";
  // English text (translated with t below) and the numbers that go in it.
  let text = "";
  const vars = { max: FREE_BOOKINGS, used: ent.freeBookingsUsed ?? 0, days: ent.trialDaysLeft ?? 0 };
  let cta = "Choose a plan";

  if (ent.source === "expired") {
    tone = "border-red-300 bg-red-50 text-red-900";
    text =
      ent.trialEndedBy === "bookings"
        ? "You've used all {max} free bookings, so online booking is paused. Your website is still online."
        : "Your free period has ended, so online booking is paused. Your website is still online.";
  } else if (ent.source === "trial") {
    tone = "border-teal-300 bg-teal-50 text-teal-900";
    const oneDay = ent.trialDaysLeft === 1;
    text =
      ent.freeBookingsLeft !== null
        ? oneDay
          ? "Free Pro: {used} of {max} free bookings used (up to 1 more day)."
          : "Free Pro: {used} of {max} free bookings used (up to {days} more days)."
        : oneDay
          ? "Free Pro: 1 day left."
          : "Free Pro: {days} days left.";
  } else if (ent.status === "past_due") {
    tone = "border-amber-300 bg-amber-50 text-amber-900";
    text = "Your last payment failed. Update your card to keep your plan.";
    cta = "Fix billing";
  } else if (ent.cancelAtPeriodEnd) {
    tone = "border-amber-300 bg-amber-50 text-amber-900";
    text = "Your plan is cancelled and ends at the end of this billing month.";
    cta = "Subscription";
  } else {
    return null; // active plan: nothing to say
  }

  return (
    <div className={`mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${tone}`}>
      <span className="font-medium">{t(text, vars)}</span>
      <button
        type="button"
        onClick={onOpenBilling}
        className="rounded-lg bg-white/80 px-3 py-1.5 text-sm font-semibold shadow-sm ring-1 ring-black/10 hover:bg-white"
      >
        {t(cta)}
      </button>
    </div>
  );
}
