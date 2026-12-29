import { Resend } from "resend";

import { isPhoneEmail } from "./clientIdentity";

/*
 * Resend, but never to a phone-only client's placeholder address
 * (app/lib/clientIdentity.ts, "phone-…@no-email.invalid"). Those recipients are
 * dropped; when nobody real is left, nothing is sent and the call returns
 * as if sent, with an id starting "skipped-", so callers carry on (the
 * client hears from the groomer by text instead).
 *
 * Every module imports this as `Resend`, so one place guards them all.
 */

type SendArgs = Parameters<Resend["emails"]["send"]>;

const keep = (to: unknown): string[] =>
  (Array.isArray(to) ? to : [to]).filter((r): r is string => typeof r === "string" && !isPhoneEmail(r));

export class SafeResend extends Resend {
  constructor(key?: string) {
    super(key);
    const send = this.emails.send.bind(this.emails);
    this.emails.send = (async (payload: SendArgs[0], options?: SendArgs[1]) => {
      const p = payload as unknown as { to: unknown; cc?: unknown; bcc?: unknown };
      const to = keep(p.to);
      if (!to.length) {
        return { data: { id: `skipped-${Date.now().toString(36)}` }, error: null, headers: null };
      }
      const cc = p.cc === undefined ? undefined : keep(p.cc);
      const bcc = p.bcc === undefined ? undefined : keep(p.bcc);
      return send({ ...(payload as object), to, ...(cc ? { cc } : {}), ...(bcc ? { bcc } : {}) } as SendArgs[0], options);
    }) as Resend["emails"]["send"];
  }
}
