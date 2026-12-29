import "server-only";

import { SafeResend as Resend } from "@/app/lib/safeResend";

const resendApiKey = process.env.RESEND_API_KEY;

if (!resendApiKey) {
  throw new Error("Missing RESEND_API_KEY environment variable");
}

export const resend = new Resend(resendApiKey);