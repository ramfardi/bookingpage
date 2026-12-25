import type { Metadata } from "next";
import Link from "next/link";

/*
 * Where people land after Stripe Checkout / the Customer Portal, or when
 * a plan link can't be used. /api/billing/checkout redirects here.
 */

export const metadata: Metadata = {
  title: "Billing | SimpleBookMe",
  robots: { index: false, follow: false },
};

const MESSAGES: Record<string, { title: string; body: string; tone: "ok" | "info" | "warn" }> = {
  success: {
    title: "You're subscribed. Thank you!",
    body: "Your plan is active and online booking is on. It can take up to a minute to show in your editor. A receipt is on its way to your email. You can close this tab.",
    tone: "ok",
  },
  portal: {
    title: "All done",
    body: "Any changes to your plan are saved. You can close this tab and go back to your editor.",
    tone: "ok",
  },
  already: {
    title: "You're already on this plan",
    body: "Nothing to do. To change or cancel your plan, open your editor and click Billing → Manage subscription.",
    tone: "info",
  },
  switch: {
    title: "You already have a plan",
    body: "To switch between Basic and Pro, open your editor, click Billing, then the Switch button on the plan you want. Your change applies straight away, with the price difference prorated.",
    tone: "info",
  },
  connected: {
    title: "Stripe is connected",
    body: "You can now take card payments and tips. Go back to your editor tab: under Pet grooming tools → Card payments it shows \"Stripe connected\" (it may take a minute). You can close this tab.",
    tone: "ok",
  },
  "connect-expired": {
    title: "That Stripe link expired",
    body: "No problem. Go back to your editor and click Connect Stripe (or Finish Stripe setup) under Pet grooming tools → Card payments to continue.",
    tone: "info",
  },
  cancelled: {
    title: "No charge was made",
    body: "You left checkout before subscribing. You can choose a plan any time from your editor's Billing button or your trial emails.",
    tone: "info",
  },
  "canada-only": {
    title: "Pro Plus is available in Canada only",
    body: "Automatic text reminders are only for grooming businesses in Canada for now. If your business is in Canada, set your country or province (Contact tab) or your Canadian time zone (Schedule tab) in your editor, save, and try again. Pro includes everything else, with one-tap texts from your own phone.",
    tone: "info",
  },
  invalid: {
    title: "This link isn't valid",
    body: "Plans are available for SimpleBookMe pet grooming websites. Open your editor and click Billing to choose a plan.",
    tone: "warn",
  },
  error: {
    title: "Something went wrong",
    body: "We couldn't start checkout. Please try again in a few minutes, or reply to any SimpleBookMe email and we'll help.",
    tone: "warn",
  },
};

export default async function BillingDonePage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const m = MESSAGES[status ?? ""] ?? MESSAGES.error;
  const color =
    m.tone === "ok"
      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
      : m.tone === "info"
        ? "border-sky-200 bg-sky-50 text-sky-900"
        : "border-amber-200 bg-amber-50 text-amber-900";

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-6 py-16">
      <div className={`w-full max-w-lg rounded-3xl border p-8 shadow-sm ${color}`}>
        <h1 className="text-2xl font-bold">{m.title}</h1>
        <p className="mt-3 leading-relaxed">{m.body}</p>
        <Link href="/pet-grooming/pricing" className="mt-6 inline-block text-sm font-semibold underline">
          See plans and pricing
        </Link>
      </div>
    </main>
  );
}
