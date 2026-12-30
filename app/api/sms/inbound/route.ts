export const runtime = "nodejs";

import { validTwilioSignature } from "@/app/lib/twilioSignature";
import { ownerReply, recordIncoming, siteForIncoming } from "@/app/lib/smsInbox";
import { cleanPhone } from "@/app/lib/phone";

/*
 * POST /api/sms/inbound: Twilio calls this when a client texts our number
 * (Twilio Console -> Messaging Service -> Integration -> "Send a webhook",
 * Request URL https://simplebookme.com/api/sms/inbound, HTTP POST).
 *
 * Only requests signed with TWILIO_AUTH_TOKEN are accepted. STOP / START /
 * HELP are answered by Twilio itself (Advanced Opt-Out); we never auto-reply,
 * so an incoming text never costs an outgoing one.
 */

const EMPTY = '<?xml version="1.0" encoding="UTF-8"?><Response></Response>';
const twiml = (status = 200) => new Response(EMPTY, { status, headers: { "Content-Type": "text/xml" } });

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) return twiml(400);
  const params: Record<string, string> = {};
  form.forEach((value, key) => {
    if (typeof value === "string") params[key] = value;
  });

  // The URL Twilio signed: the one set in the Twilio Console (SMS_INBOUND_URL),
  // or this request's own public URL.
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const urls = [process.env.SMS_INBOUND_URL?.trim(), `https://${host}${url.pathname}`, `https://${host}${url.pathname}${url.search}`].filter(
    (u): u is string => Boolean(u)
  );
  if (!validTwilioSignature(process.env.TWILIO_AUTH_TOKEN ?? "", request.headers.get("x-twilio-signature"), urls, params)) {
    console.warn("Incoming text rejected: bad Twilio signature.");
    return twiml(403);
  }
  if (params.AccountSid && params.AccountSid !== process.env.TWILIO_ACCOUNT_SID) return twiml(403);

  const from = cleanPhone(params.From) ?? "";
  const body = String(params.Body ?? "").trim();
  const messageSid = String(params.MessageSid ?? params.SmsSid ?? "");
  if (!from || !messageSid) return twiml();
  const extra = Number(params.NumMedia) > 0 ? " [the client also sent a photo, which can't be shown here]" : "";

  try {
    // The owner answering a forwarded text from their private cell: pass it on to the client.
    if (await ownerReply(from, (body + extra).trim())) {
      console.log("Owner's reply passed on to the client.");
      return twiml();
    }
    const siteId = await siteForIncoming(from, params.MessagingServiceSid || null);
    if (!siteId) {
      console.warn(`Incoming text from ${from.slice(0, -4)}**** ignored: no site has texted this number or has an appointment with it.`);
      return twiml();
    }
    console.log(`Incoming text for site ${siteId}`);
    await recordIncoming({ siteId, from, to: cleanPhone(params.To) ?? String(params.To ?? ""), body: (body + extra).trim() || "(empty message)", messageSid });
  } catch (error) {
    // Still 200: a retry storm from Twilio wouldn't help.
    console.error("Incoming text failed:", error);
  }
  return twiml();
}
