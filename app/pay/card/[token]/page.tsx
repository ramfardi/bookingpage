import type { Metadata } from "next";

import { completeSaveCard } from "@/app/lib/payments";

/* Back from Stripe after saving a card for no-show protection. */

export const metadata: Metadata = { title: "Card saved", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function CardSavedPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ session?: string; cancelled?: string }>;
}) {
  const { token } = await params;
  const { session, cancelled } = await searchParams;
  const card = session && !cancelled ? await completeSaveCard(decodeURIComponent(token), session).catch(() => null) : null;

  return (
    <main className="flex min-h-[70vh] items-center justify-center bg-gray-50 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border bg-white p-7 text-center shadow-sm">
        {card ? (
          <>
            <p className="text-4xl">✓</p>
            <h1 className="mt-2 text-2xl font-bold text-gray-900">Card saved</h1>
            <p className="mt-2 text-gray-600">
              {card.brand ? `${card.brand[0].toUpperCase()}${card.brand.slice(1)}` : "Card"} ending {card.last4} is saved securely
              with Stripe. It&apos;s only charged under the business&apos;s no-show policy. You can close this page.
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-gray-900">No card saved</h1>
            <p className="mt-2 text-gray-600">
              Your booking request was still sent. You can close this page.
            </p>
          </>
        )}
      </div>
    </main>
  );
}
