import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Checks X-Twilio-Signature on a webhook: base64 HMAC-SHA1 (key = auth
 * token) of the URL Twilio called + every POST field, sorted by name, as
 * name+value. Anyone can POST to the URL, so this is what proves it's Twilio.
 */
export function twilioSignatureFor(authToken: string, url: string, params: Record<string, string>): string {
  const data = Object.keys(params)
    .sort()
    .reduce((acc, key) => acc + key + params[key], url);
  return createHmac("sha1", authToken).update(Buffer.from(data, "utf-8")).digest("base64");
}

export function validTwilioSignature(
  authToken: string,
  signature: string | null,
  urls: string[],
  params: Record<string, string>
): boolean {
  if (!authToken || !signature) return false;
  const given = Buffer.from(signature);
  return urls.some((url) => {
    const expected = Buffer.from(twilioSignatureFor(authToken, url, params));
    return expected.length === given.length && timingSafeEqual(expected, given);
  });
}
