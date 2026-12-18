export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { checkoutForPayment } from "@/app/lib/payments";

/*
 * POST /api/pay/checkout { token, tipCents } -> { url }
 * Pay page: Stripe Checkout on the groomer's own account (service + tip).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  try {
    const url = await checkoutForPayment(String(body?.token ?? ""), Number(body?.tipCents) || 0);
    return NextResponse.json({ url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Couldn't start the payment.";
    console.error("Pay checkout failed:", message);
    const friendly = /invalid|already been paid|isn't available/.test(message);
    return NextResponse.json(
      { error: friendly ? message : "Couldn't start the payment. Please try again." },
      { status: friendly ? 400 : 500 }
    );
  }
}
