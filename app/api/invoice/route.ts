export const runtime = "nodejs";

import { NextResponse } from "next/server";

import { markInvoicePaid, saveInvoice } from "@/app/lib/invoices";

/*
 * POST /api/invoice { token, action: "save" | "send" | "paid", items, note }
 * The owner's invoice page (/invoice/{token}, private signed link).
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const token = String(body?.token ?? "");
  try {
    if (body?.action === "paid") {
      await markInvoicePaid(token);
      return NextResponse.json({ ok: true, status: "paid" });
    }
    const r = await saveInvoice(token, { items: body?.items, note: body?.note, send: body?.action === "send" });
    return NextResponse.json({ ok: true, ...r });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Something went wrong.";
    const internal = /^invoices:|appointment_payments:/.test(message);
    console.error("Invoice action failed:", message);
    return NextResponse.json(
      {
        error: internal
          ? /does not exist|schema cache/i.test(message)
            ? "Invoices aren't set up yet (run supabase/phase5.sql)."
            : "Something went wrong. Please try again."
          : message,
      },
      { status: internal ? 500 : 400 }
    );
  }
}
