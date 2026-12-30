export const runtime = "nodejs";

import { after, NextResponse } from "next/server";

import { EDIT_TOKEN_HEADER, getSiteForEditing } from "@/app/lib/siteAccess";
import { ownerCanAccess } from "@/app/lib/ownerSession";
import { withEntitlements } from "@/app/lib/plan";
import { cancelAppointment } from "@/app/lib/cancellation";
import { findConflict } from "@/app/lib/bookingConflicts";
import { getServiceDuration } from "@/app/lib/bookingSlots";
import { getSupabase } from "@/app/lib/supabase";
import { staffColumn } from "@/app/lib/staff";
import { loadGroomers } from "@/app/lib/staffServer";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { createOwnerBooking, OwnerBookingError, updateOwnerAppointment, type OwnerBookingInput, type OwnerUpdateInput } from "@/app/lib/ownerBooking";

/*
 * POST /api/site/{siteId}/appointments
 *   { action: "cancel", eventUID, notify: boolean, message? }
 *   { action: "create", appointment: OwnerBookingInput }  the owner adds an
 *     appointment (app/lib/ownerBooking.ts); 409 TIME_TAKEN unless force
 *   { action: "update", eventUID, changes: OwnerUpdateInput }  change an
 *     appointment; everything scheduled moves with it (app/lib/ownerBooking.ts)
 *   { action: "assign", eventUID, staffId, force? }  team: give the visit to
 *     another groomer (checks they're free; force=true books anyway)
 *
 * The groomer removes an appointment from Upcoming, Route or Clients.
 * Everything else follows (app/lib/cancellation.ts). Edit token + owner
 * session (emailed code), like the other client-data tools.
 */

const noStore = { "Cache-Control": "no-store" };

export async function POST(request: Request, { params }: { params: Promise<{ siteId: string }> }) {
  const { siteId } = await params;

  const site = await getSiteForEditing(siteId, request.headers.get(EDIT_TOKEN_HEADER));
  if (!site) return NextResponse.json({ error: "Not allowed." }, { status: 401, headers: noStore });

  let verified = false;
  try {
    verified = await ownerCanAccess(siteId);
  } catch (error) {
    console.error("Owner session check failed:", error);
  }
  if (!verified) {
    return NextResponse.json(
      { error: "Please verify it's you.", code: "OWNER_VERIFICATION_REQUIRED" },
      { status: 401, headers: noStore }
    );
  }

  const body = await request.json().catch(() => null);
  const eventUID = String(body?.eventUID ?? "").trim();
  if (body?.action === "create" && body.appointment && typeof body.appointment === "object") {
    try {
      const customer = await withEntitlements(siteId, site.data);
      const { background, ...result } = await createOwnerBooking(siteId, customer, body.appointment as OwnerBookingInput);
      // Reminders, texts and the confirmation go out after answering (faster for the groomer).
      after(background);
      return NextResponse.json({ ok: true, ...result }, { headers: noStore });
    } catch (error) {
      if (error instanceof OwnerBookingError) {
        return NextResponse.json({ error: error.message, code: error.code }, { status: error.status, headers: noStore });
      }
      console.error("Owner booking failed:", error);
      return NextResponse.json({ error: "Couldn't save the appointment. Please try again." }, { status: 500, headers: noStore });
    }
  }
  if (body?.action === "update" && eventUID && body.changes && typeof body.changes === "object") {
    try {
      const customer = await withEntitlements(siteId, site.data);
      const { background, ...result } = await updateOwnerAppointment(siteId, customer, eventUID, body.changes as OwnerUpdateInput);
      after(background);
      return NextResponse.json({ ok: true, ...result }, { headers: noStore });
    } catch (error) {
      if (error instanceof OwnerBookingError) {
        return NextResponse.json({ error: error.message, code: error.code }, { status: error.status, headers: noStore });
      }
      console.error("Appointment update failed:", error);
      return NextResponse.json({ error: "Couldn't save the change. Please try again." }, { status: 500, headers: noStore });
    }
  }
  if (body?.action === "assign" && eventUID) return assign(siteId, site.data, eventUID, String(body.staffId ?? ""), body.force === true);
  if (body?.action !== "cancel" || !eventUID) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: noStore });
  }

  try {
    const result = await cancelAppointment(siteId, eventUID, {
      by: body.byClient === true ? "client" : "owner",
      notifyClient: body.notify !== false,
      message: String(body.message ?? "").trim().slice(0, 1000) || null,
      customer: await withEntitlements(siteId, site.data),
    });
    if (result.status === "not_found") {
      return NextResponse.json({ ok: true, alreadyGone: true }, { headers: noStore });
    }
    return NextResponse.json(
      { ok: true, clientEmailed: result.clientEmailed, waitlistNotified: result.waitlistNotified },
      { headers: noStore }
    );
  } catch (error) {
    console.error("Cancel appointment failed:", error);
    return NextResponse.json({ error: "Couldn't cancel it. Please try again." }, { status: 500, headers: noStore });
  }
}

/* Team (app/lib/staff.ts): move an appointment to another groomer. */
async function assign(siteId: string, customer: CustomerConfig, eventUID: string, staffId: string, force: boolean) {
  const groomers = await loadGroomers(siteId, customer);
  const groomer = groomers.find((g) => g.id === staffId);
  if (!groomer) return NextResponse.json({ error: "Choose a groomer from your team." }, { status: 400, headers: noStore });

  const db = getSupabase();
  const { data: row, error } = await db
    .from("booking_appointments")
    .select("event_uid, service, appointment_at, travel_minutes")
    .eq("site_id", siteId)
    .eq("event_uid", eventUID)
    .maybeSingle();
  if (error || !row) return NextResponse.json({ error: "That appointment is gone." }, { status: 404, headers: noStore });

  if (!force) {
    const clash = await findConflict(
      siteId,
      customer,
      new Date(String(row.appointment_at)).getTime(),
      getServiceDuration(customer, String(row.service ?? "")),
      eventUID,
      Number(row.travel_minutes) || 0,
      { groomers, staffId: groomer.id }
    );
    if (clash) {
      return NextResponse.json(
        { error: `${groomer.name} already has an appointment then.`, code: "GROOMER_BUSY" },
        { status: 409, headers: noStore }
      );
    }
  }

  const { error: saveError } = await db
    .from("booking_appointments")
    .update({ staff_id: staffColumn(groomer.id) })
    .eq("site_id", siteId)
    .eq("event_uid", eventUID);
  if (saveError) {
    console.error("Assigning a groomer failed:", saveError.message);
    return NextResponse.json({ error: "Couldn't change the groomer. Please try again." }, { status: 500, headers: noStore });
  }
  return NextResponse.json({ ok: true, staffId: groomer.id }, { headers: noStore });
}
