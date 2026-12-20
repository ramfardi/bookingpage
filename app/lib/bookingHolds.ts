import "server-only";

import { getSupabase } from "@/app/lib/supabase";

/*
 * A requested time is held while the groomer decides (booking_holds,
 * supabase/booking_holds.sql). Booking pages and conflict checks treat a
 * hold like a booking (app/lib/bookingConflicts.ts). The hold goes away when
 * the groomer confirms (it becomes a real appointment) or suggests another
 * time, and otherwise expires after HOLD_HOURS.
 */

export const HOLD_HOURS = 48;

export async function holdSlot(input: {
  siteId: string;
  eventUID: string;
  startMs: number;
  durationMinutes: number;
  travelMinutes?: number | null;
  lat?: number | null;
  lon?: number | null;
}) {
  // Never past the appointment itself.
  const expires = Math.min(Date.now() + HOLD_HOURS * 3_600_000, input.startMs + input.durationMinutes * 60_000);
  const { error } = await getSupabase()
    .from("booking_holds")
    .upsert(
      {
        event_uid: input.eventUID,
        site_id: input.siteId,
        appointment_at: new Date(input.startMs).toISOString(),
        duration_minutes: Math.max(5, Math.round(input.durationMinutes)),
        travel_minutes: input.travelMinutes ? Math.round(input.travelMinutes) : null,
        client_lat: input.lat ?? null,
        client_lon: input.lon ?? null,
        expires_at: new Date(expires).toISOString(),
      },
      { onConflict: "event_uid" }
    );
  // Table not created yet: booking still works, just without the hold.
  if (error) console.warn("Booking hold not saved:", error.message);
}

export async function releaseHold(eventUID: string) {
  if (!eventUID) return;
  const { error } = await getSupabase().from("booking_holds").delete().eq("event_uid", eventUID);
  if (error) console.warn("Booking hold not released:", error.message);
}
