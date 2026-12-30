"use client";

import ProPlusRequestButton from "./ProPlusRequestButton";
import OwnerVerify from "@/components/pet/OwnerVerify";
import CanadaFlag from "@/components/CanadaFlag";
import { useCallback, useEffect, useState } from "react";

import PlanCards from "./PlanCards";
import { FREE_BOOKINGS, PET_PLANS, formatPlanPrice, proPlusOffered, type Entitlements, type PetPlanKey } from "@/app/lib/petPlans";
import { STAFF_PRICE, STAFF_REPLY_PRICE, TRIAL_STAFF_SEATS, staffOffered, staffPriceText, staffReplyPriceText } from "@/app/lib/staff";

/*
 * Subscription in the website editor (pet grooming), two tabs: Plans and
 * "Change or cancel". Was called Billing: current plan / trial,
 * choose Basic or Pro (Stripe Checkout in a new tab), switch plans
 * (/api/billing/change-plan) and Manage subscription (Stripe Customer
 * Portal: cancel, card, invoices). Team seats are changed on the Team tab.
 */

const secondary =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50";

function longDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

export default function BillingPanel({
  siteId,
  editToken,
  onClose,
  inCanada = false,
  groomers = 0,
  groomerReplies = false,
  onOpenTeam,
}: {
  siteId: string;
  editToken: string;
  onClose: () => void;
  inCanada?: boolean; // Pro Plus is Canada only (app/lib/canada.ts)
  groomers?: number; // groomers on the Team tab (owner not counted)
  groomerReplies?: boolean; // Pro Plus seats at $8 (groomers can reply) instead of $5
  onOpenTeam?: () => void; // close and open the Team tab (seats are changed there)
}) {
  const [ent, setEnt] = useState<Entitlements | null>(null);
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);
  const [tab, setTab] = useState<"plans" | "manage">("plans");
  // Subscription changes need the emailed code: shown here, then the action runs again.
  const [verifyRetry, setVerifyRetry] = useState<(() => void) | null>(null);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetch(`/api/billing/status?site=${encodeURIComponent(siteId)}`, {
        headers: { "x-edit-token": editToken },
        cache: "no-store",
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || "Couldn't load billing.");
      setEnt(json as Entitlements);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load billing.");
    }
  }, [siteId, editToken]);

  useEffect(() => {
    load();
    // Pick up changes made in the Stripe tab when the owner comes back.
    const onFocus = () => load();
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [load]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function openPortal(flow?: "cancel") {
    setOpening(true);
    setError("");
    // Open the tab now (pop-up blockers), point it at Stripe once we have the link.
    const tab = window.open("", "_blank");
    try {
      const res = await fetch("/api/billing/portal", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ siteId, flow }),
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
        tab?.close();
        // Opening Stripe needs a tap (pop-up blockers): ask for one more tap after verifying.
        setVerifyRetry(() => () => setNotice("✓ Verified. Tap the button again to continue."));
        return;
      }
      if (!res.ok || !json?.url) throw new Error(json?.error || "Couldn't open billing.");
      if (tab) tab.location.href = json.url;
      else window.location.href = json.url;
    } catch (e) {
      tab?.close();
      setError(e instanceof Error ? e.message : "Couldn't open billing.");
    } finally {
      setOpening(false);
    }
  }

  const [switching, setSwitching] = useState<PetPlanKey | null>(null);
  async function switchPlan(plan: PetPlanKey, confirmed = false) {
    const seats = ent?.staffSeats ?? 0;
    const note =
      plan === "basic" && seats > 0
        ? ` Your ${seats} team seat${seats === 1 ? "" : "s"} will be removed: your groomers stay saved, but clients can only book you.`
        : "";
    if (!confirmed && !window.confirm(`Switch to ${PET_PLANS[plan].name}? The difference is prorated on your next invoice.${note}`)) return;
    setSwitching(plan);
    setError("");
    try {
      const res = await fetch("/api/billing/change-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-edit-token": editToken },
        body: JSON.stringify({ siteId, plan }),
      });
      const json = await res.json().catch(() => null);
      if (json?.code === "OWNER_VERIFICATION_REQUIRED") {
        setVerifyRetry(() => () => switchPlan(plan, true));
        return;
      }
      if (!res.ok) throw new Error(json?.error || "Couldn't switch plans.");
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't switch plans.");
    } finally {
      setSwitching(null);
    }
  }

  const subscribed = ent?.source === "subscription";
  // Groomer seat price: $8 on Pro Plus with "groomers can reply", else $5.
  const replySeats = groomerReplies && ent?.plan === "proplus";
  const seatPrice = replySeats ? STAFF_REPLY_PRICE : STAFF_PRICE;
  const seatText = replySeats ? staffReplyPriceText() : staffPriceText();
  const paysSeats = subscribed && (ent?.plan === "pro" || ent?.plan === "proplus");
  const checkoutHref = (plan: PetPlanKey) =>
    `/api/billing/checkout?site=${encodeURIComponent(siteId)}&plan=${plan}`;

  let status: { title: string; body: string; tone: string; badge?: string; progress?: number } | null = null;
  if (ent) {
    if (subscribed && ent.status === "past_due") {
      status = {
        title: `${PET_PLANS[ent.plan ?? "basic"].name} plan · payment failed`,
        body: "Stripe is retrying your card. Please update it in Manage subscription to keep your plan.",
        tone: "border-amber-300 bg-amber-50 text-amber-900",
      };
    } else if (subscribed) {
      status = {
        title: `${PET_PLANS[ent.plan ?? "basic"].name} plan`,
        body: ent.cancelAtPeriodEnd
          ? `Cancelled. Your plan stays on until ${longDate(ent.currentPeriodEnd)}, then online booking pauses.`
          : `Renews on ${longDate(ent.currentPeriodEnd)}. Cancel anytime under Change or cancel.` +
            (staffOffered() && ent.staffSeats > 0
              ? ` Team: ${ent.staffSeats} groomer${ent.staffSeats === 1 ? "" : "s"} × ${seatText}/month.`
              : ""),
        tone: ent.cancelAtPeriodEnd ? "border-amber-300 bg-amber-50 text-amber-900" : "border-emerald-300 bg-emerald-50 text-emerald-900",
      };
    } else if (ent.source === "trial") {
      const left = ent.freeBookingsLeft;
      const days = ent.trialDaysLeft ?? 0;
      status = {
        badge: ent.proPlusUntil ? "Free trial · Pro Plus" : "Free trial · Pro",
        title:
          left !== null
            ? `${left} free groom${left === 1 ? "" : "s"} left`
            : `${days} day${days === 1 ? "" : "s"} left`,
        body:
          (left !== null ? `${ent.freeBookingsUsed ?? 0} of ${FREE_BOOKINGS} used. ` : "") +
          `Your trial ends after your ${FREE_BOOKINGS}th groom or on ${longDate(ent.trialEndsAt)} (${days} day${days === 1 ? "" : "s"} left), whichever comes first. Choose a plan anytime to keep taking bookings after that.`,
        progress: left !== null ? Math.min(1, (ent.freeBookingsUsed ?? 0) / FREE_BOOKINGS) : undefined,
        tone: "border-teal-300 bg-teal-50 text-teal-900",
      };
    } else {
      status = {
        title: ent.trialEndedBy === "bookings" ? `You've used all ${FREE_BOOKINGS} free bookings` : "Your free period has ended",
        body: "Online booking is paused on your website (it's still online). Choose a plan to turn booking back on straight away. Your settings and clients are all kept.",
        tone: "border-red-300 bg-red-50 text-red-900",
      };
    }
  }

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label="Subscription">
      <header className="flex items-center justify-between border-b bg-white px-5 py-3">
        <h2 className="text-lg font-semibold">Subscription</h2>
        <button type="button" onClick={onClose} className={secondary}>
          Close
        </button>
      </header>

      {verifyRetry && (
        <div className="fixed inset-0 z-[10001] flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16">
          <div className="w-full max-w-md">
            <OwnerVerify
              siteId={siteId}
              title="Confirm it's you"
              reason="Changes to your subscription need a quick check, so no one else can cancel or change it with your edit link."
              onVerified={() => {
                const retry = verifyRetry;
                setVerifyRetry(null);
                retry();
              }}
            />
            <button type="button" onClick={() => setVerifyRetry(null)} className="mx-auto mt-3 block rounded-lg bg-white/90 px-4 py-2 text-sm font-semibold text-gray-700">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl space-y-6 p-5">
          {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          {notice && <p className="rounded-lg bg-emerald-50 p-3 text-sm font-medium text-emerald-800">{notice}</p>}
          {!ent && !error && <p className="text-sm text-gray-500">Loading…</p>}

          {status && (
            <div className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 ${status.tone}`}>
              <div className="min-w-0 flex-1">
                {status.badge && (
                  <span className="mb-1.5 inline-block rounded-full bg-teal-700 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                    {status.badge}
                  </span>
                )}
                <p className="text-lg font-semibold">{status.title}</p>
                {status.progress !== undefined && (
                  <div className="mt-2 h-2.5 w-full max-w-md overflow-hidden rounded-full bg-white/80 ring-1 ring-teal-200" aria-hidden="true">
                    <div className="h-full rounded-full bg-teal-600" style={{ width: `${Math.round(status.progress * 100)}%` }} />
                  </div>
                )}
                <p className="mt-2 text-sm">{status.body}</p>
              </div>
              {ent?.hasStripeCustomer && (
                <button
                  type="button"
                  onClick={() => openPortal()}
                  disabled={opening}
                  className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {opening ? "Opening…" : "Manage subscription"}
                </button>
              )}
            </div>
          )}

          {ent && (
            <div className="flex gap-1 rounded-xl bg-gray-200/70 p-1 text-sm font-semibold" role="tablist">
              {(
                [
                  ["plans", "Plans"],
                  ["manage", "Change or cancel"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => setTab(key)}
                  className={`flex-1 rounded-lg px-4 py-2 transition ${tab === key ? "bg-white text-gray-900 shadow-sm" : "text-gray-600 hover:text-gray-900"}`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {ent && tab === "manage" && (
            <div className="space-y-4">
              {/* Groomer seats: shown here, changed on the Team tab (add a groomer -> add a seat). */}
              {staffOffered() && (
                <section className="rounded-2xl border bg-white p-5">
                  <h3 className="font-semibold">👥 Groomer seats</h3>
                  {paysSeats ? (
                    <>
                      <p className="mt-1 text-sm text-gray-700">
                        You pay for <strong>{ent.staffSeats}</strong> groomer seat{ent.staffSeats === 1 ? "" : "s"} × {seatText}/month
                        {ent.staffSeats > 0 && (
                          <>
                            {" "}= <strong>${(ent.staffSeats * seatPrice).toFixed(2)}/month</strong>
                          </>
                        )}
                        {replySeats ? " (groomers can reply to clients' texts)" : ""}. You&apos;re not counted. {groomers} groomer
                        {groomers === 1 ? "" : "s"} on your Team tab.
                      </p>
                      {groomers > ent.staffSeats && (
                        <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
                          {groomers - ent.staffSeats} groomer{groomers - ent.staffSeats === 1 ? " has" : "s have"} no seat yet, so clients can&apos;t
                          book them. Add the seat on the Team tab.
                        </p>
                      )}
                      {groomers < ent.staffSeats && (
                        <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">
                          {ent.staffSeats - groomers} seat{ent.staffSeats - groomers === 1 ? " is" : "s are"} unused. Remove {ent.staffSeats - groomers === 1 ? "it" : "them"} on
                          the Team tab to save ${((ent.staffSeats - groomers) * seatPrice).toFixed(2)}/month.
                        </p>
                      )}
                    </>
                  ) : ent.source === "trial" ? (
                    <p className="mt-1 text-sm text-gray-700">
                      Up to {TRIAL_STAFF_SEATS} groomers are free during your free start ({groomers} added). After it, each groomer is{" "}
                      {staffPriceText()}/month on Pro and Pro Plus, added to your plan when you choose it.
                    </p>
                  ) : (
                    <p className="mt-1 text-sm text-gray-700">
                      Groomer seats come with Pro and Pro Plus ({staffPriceText()}/month each). Basic is just you.
                    </p>
                  )}
                  <p className="mt-2 text-xs text-gray-500">
                    How it works: add a groomer on the Team tab, then tap &quot;Add seat&quot;. Remove a groomer, then &quot;Remove unused seat&quot;.
                    Changes are prorated: you only pay, or get credited, for the rest of the month.
                  </p>
                  {onOpenTeam && (
                    <button type="button" onClick={onOpenTeam} className={`mt-3 ${secondary}`}>
                      Open Team tab
                    </button>
                  )}
                </section>
              )}
              {subscribed ? (
                <>
                  <section className="rounded-2xl border bg-white p-5">
                    <h3 className="font-semibold">Change your plan</h3>
                    <p className="mt-1 text-sm text-gray-600">
                      You&apos;re on {PET_PLANS[ent.plan ?? "basic"].name}. Switching is prorated: you only pay the difference for the rest of the month.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(["basic", "pro", "proplus"] as const)
                        .filter((p) => p !== ent.plan && (p !== "proplus" || (inCanada && proPlusOffered())))
                        .map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => switchPlan(p)}
                            disabled={switching !== null}
                            className="rounded-xl border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60"
                          >
                            {switching === p ? "Switching…" : `Switch to ${PET_PLANS[p].name} · ${formatPlanPrice(PET_PLANS[p])}/mo`}
                          </button>
                        ))}
                    </div>
                  </section>

                  <section className="rounded-2xl border bg-white p-5">
                    <h3 className="font-semibold">Card and invoices</h3>
                    <p className="mt-1 text-sm text-gray-600">Update your card, billing address or tax number, and download invoices (opens Stripe).</p>
                    <button type="button" onClick={() => openPortal()} disabled={opening} className={`mt-3 ${secondary}`}>
                      {opening ? "Opening…" : "Card and invoices"}
                    </button>
                  </section>

                  <section className="rounded-2xl border border-red-200 bg-white p-5">
                    <h3 className="font-semibold text-red-800">{ent.cancelAtPeriodEnd ? "Subscription cancelled" : "Cancel subscription"}</h3>
                    {ent.cancelAtPeriodEnd ? (
                      <>
                        <p className="mt-1 text-sm text-gray-600">
                          Your plan stays on until {longDate(ent.currentPeriodEnd)}, then online booking pauses. Changed your mind? You can keep it.
                        </p>
                        <button type="button" onClick={() => openPortal()} disabled={opening} className="mt-3 rounded-xl bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
                          {opening ? "Opening…" : "Keep my subscription"}
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="mt-1 text-sm text-gray-600">
                          Your plan stays on until the end of the month you paid for ({longDate(ent.currentPeriodEnd)}). After that your website stays
                          online, online booking pauses, and your settings and clients are kept. You can come back anytime.
                        </p>
                        <button
                          type="button"
                          onClick={() => openPortal("cancel")}
                          disabled={opening}
                          className="mt-3 rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
                        >
                          {opening ? "Opening…" : "Cancel subscription"}
                        </button>
                      </>
                    )}
                  </section>
                </>
              ) : (
                <section className="rounded-2xl border bg-white p-5 text-sm text-gray-700">
                  <h3 className="font-semibold text-gray-900">No paid subscription yet</h3>
                  <p className="mt-1">
                    {ent.source === "trial"
                      ? "You're on your free start, so there's nothing to cancel or pay. Choose a plan anytime to keep taking bookings after it ends."
                      : "There's nothing to cancel. Choose a plan to turn online booking back on."}
                  </p>
                  <button type="button" onClick={() => setTab("plans")} className="mt-3 rounded-xl bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800">
                    See plans
                  </button>
                </section>
              )}
            </div>
          )}

          {ent && tab === "plans" && (
            <PlanCards
              compact
              current={subscribed ? ent.plan : null}
              action={(plan) =>
                plan === "proplus" && ent.proPlusUntil ? (
                  <span className="block rounded-xl bg-emerald-50 px-5 py-3 text-center text-sm font-semibold text-emerald-800">
                    ✓ Active until {new Date(ent.proPlusUntil).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                  </span>
                ) : plan === "proplus" && inCanada && ent.plan !== "proplus" ? (
                  // Pro Plus is switched on by hand: send us a request.
                  <ProPlusRequestButton siteId={siteId} editToken={editToken} />
                ) : plan === "proplus" && !inCanada && ent.plan !== "proplus" ? (
                  <span className="block rounded-xl bg-slate-100 px-5 py-3 text-center text-sm font-semibold text-slate-500">
                    <CanadaFlag className="mr-1.5 h-2.5 w-5 rounded-[2px]" />Available in Canada only
                  </span>
                ) : subscribed ? (
                  ent.plan === plan ? (
                    <span className="block rounded-xl bg-slate-100 px-5 py-3 text-center text-sm font-semibold text-slate-600">
                      Current plan
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchPlan(plan)}
                      disabled={switching !== null}
                      className="block w-full rounded-xl border border-teal-700 px-5 py-3 text-center text-sm font-semibold text-teal-800 hover:bg-teal-50 disabled:opacity-60"
                    >
                      {switching === plan ? "Switching…" : `Switch to ${PET_PLANS[plan].name}`}
                    </button>
                  )
                ) : (
                  <a
                    href={checkoutHref(plan)}
                    target="_blank"
                    rel="noreferrer"
                    className={`block rounded-xl px-5 py-3 text-center text-sm font-semibold transition ${
                      plan === "pro"
                        ? "bg-teal-700 text-white hover:bg-teal-800"
                        : "border border-teal-700 text-teal-800 hover:bg-teal-50"
                    }`}
                  >
                    Choose {PET_PLANS[plan].name}
                  </a>
                )
              }
            />
          )}

          <p className="text-center text-xs text-gray-500">
            Secure payment by Stripe. Prices in USD or CAD, plus applicable tax (GST/HST in Canada). Cancel anytime:
            your plan stays on until the end of the month you paid for.
          </p>
        </div>
      </div>
    </div>
  );
}
