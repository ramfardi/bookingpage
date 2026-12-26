import type { CustomerConfig } from "@/app/lib/customerConfig";
import { dateLong, langDir, timeText, type ClientLanguage } from "@/app/lib/i18n";
import { emails } from "@/app/lib/i18n/text/emails";

/*
 * Shared email layout for every SimpleBookMe email.
 *
 * Deliverability basics built in:
 * - Every email has an HTML and a plain-text part (multipart).
 * - Table layout with inline styles (renders in Gmail, Outlook, Apple Mail).
 * - Hidden preview text ("preheader") instead of the first line of HTML.
 * - Light, text-first design: no big images, only the business logo if set.
 * - Link text never shows a different URL than the link goes to.
 *
 * Usage:
 *   const e = new EmailBuilder(themeFor(customer), "Preview text");
 *   e.heading("Appointment confirmed");
 *   e.paragraph("...");
 *   e.details([["Service", "Full groom"], ...]);
 *   e.button("View booking", url);
 *   const { html, text } = e.build({ footer: [...] });
 */

export type EmailTheme = {
  brandName: string;
  accent: string; // button / top border colour
  logoUrl?: string | null;
};

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export const ACCENTS = {
  default: "#4F46E5", // indigo (SimpleBookMe)
  pet: "#0F766E", // teal (pet grooming)
};

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function safeHttpsUrl(value?: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.trim());
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function isPetSite(customer?: Pick<CustomerConfig, "templateId" | "industry"> | null) {
  return customer?.templateId === "pet" || customer?.industry === "pet-grooming";
}

/* Paw shown at the top of pet grooming emails (public/images/email/paw-96.png). */
export const PAW_EMAIL_ICON = `${(process.env.NEXT_PUBLIC_BASE_URL ?? "https://simplebookme.com").replace(/\/$/, "")}/images/email/paw-96.png`;

/* The business's own look: their name, logo and an accent colour. */
export function themeFor(customer?: CustomerConfig | null): EmailTheme {
  const pet = isPetSite(customer);
  return {
    brandName: customer?.businessName?.trim() || "SimpleBookMe",
    accent: pet ? ACCENTS.pet : ACCENTS.default,
    // Their own logo if they uploaded one; pet groomers otherwise get the paw,
    // so their emails are recognisable at a glance.
    logoUrl: safeHttpsUrl(customer?.branding?.logoUrl) ?? (pet ? PAW_EMAIL_ICON : null),
  };
}

export const SIMPLEBOOKME_THEME: EmailTheme = {
  brandName: "SimpleBookMe",
  accent: ACCENTS.default,
  logoUrl: null,
};

/* Rich text: an HTML version and a plain-text version of the same thing. */
export type Rich = string | { html: string; text: string };

const richHtml = (r: Rich) => (typeof r === "string" ? escapeHtml(r).replace(/\r?\n/g, "<br />") : r.html);
const richText = (r: Rich) => (typeof r === "string" ? r : r.text);

/* "**bold**" inside plain strings, escaped. */
export function bold(text: string): Rich {
  return {
    html: escapeHtml(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>"),
    text: text.replace(/\*\*(.+?)\*\*/g, "$1"),
  };
}

export function link(label: string, href: string): Rich {
  return {
    // Phone numbers stay left to right in Arabic (RTL) emails.
    html: `<a href="${escapeHtml(href)}"${href.startsWith("tel:") ? ` dir="ltr"` : ""} style="color:inherit;text-decoration:underline;">${escapeHtml(label)}</a>`,
    text: `${label} (${href})`,
  };
}

/* Join rich pieces into one paragraph. */
export function join(...parts: Rich[]): Rich {
  return { html: parts.map(richHtml).join(""), text: parts.map(richText).join("") };
}

export class EmailBuilder {
  private htmlParts: string[] = [];
  private textParts: string[] = [];

  constructor(
    private theme: EmailTheme,
    private preheader: string
  ) {}

  heading(text: string) {
    this.htmlParts.push(
      `<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:700;color:#111827;">${escapeHtml(text)}</h1>`
    );
    this.textParts.push(text, "=".repeat(Math.min(text.length, 60)));
    return this;
  }

  subheading(text: string) {
    this.htmlParts.push(
      `<h2 style="margin:26px 0 10px;font-size:16px;line-height:1.4;font-weight:700;color:#111827;">${escapeHtml(text)}</h2>`
    );
    this.textParts.push("", text.toUpperCase());
    return this;
  }

  paragraph(content: Rich) {
    this.htmlParts.push(
      `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#374151;">${richHtml(content)}</p>`
    );
    this.textParts.push(richText(content));
    return this;
  }

  /* Label / value table, e.g. Service, Date, Time. Empty values are skipped. */
  details(rows: [string, string | null | undefined][]) {
    const kept = rows.filter((r): r is [string, string] => Boolean(r[1] && r[1].trim()));
    if (!kept.length) return this;
    const trs = kept
      .map(
        ([label, value], i) =>
          `<tr><td style="padding:10px 14px;${i ? "border-top:1px solid #eef0f3;" : ""}font-size:14px;color:#6b7280;width:36%;vertical-align:top;">${escapeHtml(label)}</td>` +
          `<td style="padding:10px 14px;${i ? "border-top:1px solid #eef0f3;" : ""}font-size:14px;color:#111827;font-weight:600;vertical-align:top;">${escapeHtml(value).replace(/\r?\n/g, "<br />")}</td></tr>`
      )
      .join("");
    this.htmlParts.push(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px;border:1px solid #e5e7eb;border-radius:10px;border-collapse:separate;background:#fafafb;">${trs}</table>`
    );
    this.textParts.push("", ...kept.map(([l, v]) => `${l}: ${v}`), "");
    return this;
  }

  /* One or two buttons side by side. The first is filled, the second outlined. */
  buttons(items: { label: string; href: string }[]) {
    const cells = items
      .map((item, i) => {
        const filled = i === 0;
        return (
          `<td style="padding:0 ${i < items.length - 1 ? "10px" : "0"} 0 0;">` +
          `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td style="border-radius:8px;${filled ? `background:${this.theme.accent};` : `border:1px solid #d1d5db;background:#ffffff;`}">` +
          `<a href="${escapeHtml(item.href)}" style="display:inline-block;padding:12px 22px;font-family:${FONT};font-size:15px;font-weight:600;line-height:1.2;text-decoration:none;border-radius:8px;color:${filled ? "#ffffff" : "#111827"};">${escapeHtml(item.label)}</a>` +
          `</td></tr></table></td>`
        );
      })
      .join("");
    this.htmlParts.push(
      `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 22px;"><tr>${cells}</tr></table>`
    );
    this.textParts.push("", ...items.map((i) => `${i.label}: ${i.href}`), "");
    return this;
  }

  button(label: string, href: string) {
    return this.buttons([{ label, href }]);
  }

  callout(content: Rich, tone: "info" | "success" | "warning" = "info", title?: string) {
    const colors = {
      info: ["#f3f4f6", "#374151"],
      success: ["#ecfdf5", "#065f46"],
      warning: ["#fffbeb", "#92400e"],
    }[tone];
    this.htmlParts.push(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px;"><tr><td style="padding:14px 16px;border-radius:10px;background:${colors[0]};font-size:14px;line-height:1.6;color:${colors[1]};">` +
        (title ? `<strong style="display:block;margin-bottom:4px;">${escapeHtml(title)}</strong>` : "") +
        `${richHtml(content)}</td></tr></table>`
    );
    this.textParts.push("", ...(title ? [title.toUpperCase()] : []), richText(content), "");
    return this;
  }

  /* Numbered checklist. */
  steps(items: Rich[]) {
    const lis = items
      .map(
        (item, i) =>
          `<tr><td style="width:30px;vertical-align:top;padding:0 0 12px;"><span style="display:inline-block;width:22px;height:22px;border-radius:11px;background:${this.theme.accent};color:#ffffff;font-size:12px;font-weight:700;line-height:22px;text-align:center;">${i + 1}</span></td>` +
          `<td style="vertical-align:top;padding:1px 0 12px;font-size:15px;line-height:1.55;color:#374151;">${richHtml(item)}</td></tr>`
      )
      .join("");
    this.htmlParts.push(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 10px;">${lis}</table>`
    );
    this.textParts.push(...items.map((item, i) => `${i + 1}. ${richText(item)}`), "");
    return this;
  }

  small(content: Rich) {
    this.htmlParts.push(
      `<p style="margin:0 0 10px;font-size:13px;line-height:1.6;color:#6b7280;">${richHtml(content)}</p>`
    );
    this.textParts.push(richText(content));
    return this;
  }

  /* Photos, stacked full width (works in Gmail / Outlook). https only. */
  images(urls: string[], alt: string) {
    const safe = urls.filter((u) => /^https:\/\//i.test(u));
    if (!safe.length) return this;
    this.htmlParts.push(
      safe
        .map(
          (u) =>
            `<img src="${escapeHtml(u)}" alt="${escapeHtml(alt)}" width="504" style="display:block;width:100%;max-width:504px;height:auto;margin:0 0 12px;border-radius:12px;border:0;" />`
        )
        .join("\n")
    );
    this.textParts.push("", `Photos: ${safe.join(" ")}`);
    return this;
  }

  /* A product with a small photo and a button (shop suggestions). Photo: https only. */
  product(p: { name: string; price: string; oldPrice?: string | null; description?: string | null; imageUrl?: string | null; button: { label: string; href: string } }) {
    const img =
      p.imageUrl && p.imageUrl.toLowerCase().startsWith("https://")
        ? `<td style="width:84px;padding:0 14px 0 0;vertical-align:top;"><img src="${escapeHtml(p.imageUrl)}" width="72" height="72" alt="" style="display:block;width:72px;height:72px;border-radius:10px;object-fit:cover;border:0;" /></td>`
        : "";
    const price = p.oldPrice
      ? `<span style="color:#9ca3af;text-decoration:line-through;font-weight:400;margin-right:6px;">${escapeHtml(p.oldPrice)}</span><span style="color:#e11d48;">${escapeHtml(p.price)}</span>`
      : escapeHtml(p.price);
    this.htmlParts.push(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;border:1px solid #e5e7eb;border-radius:12px;border-collapse:separate;"><tr><td style="padding:14px;">` +
        `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${img}<td style="vertical-align:top;font-family:${FONT};">` +
        `<p style="margin:0;font-size:15px;font-weight:700;color:#111827;">${escapeHtml(p.name)} <span style="font-weight:700;color:#111827;">· ${price}</span></p>` +
        (p.description ? `<p style="margin:4px 0 0;font-size:13px;line-height:1.5;color:#6b7280;">${escapeHtml(p.description)}</p>` : "") +
        `<table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:10px;"><tr><td style="border-radius:8px;background:${this.theme.accent};"><a href="${escapeHtml(p.button.href)}" style="display:inline-block;padding:8px 14px;font-family:${FONT};font-size:13px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${escapeHtml(p.button.label)}</a></td></tr></table>` +
        `</td></tr></table></td></tr></table>`
    );
    this.textParts.push(`${p.name} · ${p.price}${p.description ? ` – ${p.description}` : ""}`, `${p.button.label}: ${p.button.href}`, "");
    return this;
  }

  divider() {
    this.htmlParts.push(`<hr style="border:0;border-top:1px solid #e5e7eb;margin:22px 0;" />`);
    this.textParts.push("", "---", "");
    return this;
  }

  /* lang: the <html lang> of a client email in another language (pet grooming sites). */
  build({ footer = [], lang = "en" }: { footer?: Rich[]; lang?: ClientLanguage } = {}) {
    const { brandName, accent, logoUrl } = this.theme;
    // Right-to-left client emails (Arabic): mirror the few one-sided gaps.
    const dir = langDir(lang);
    const body = this.htmlParts.join("\n");
    const parts =
      dir === "rtl"
        ? body
            .replace(/padding:0 10px 0 0;/g, "padding:0 0 0 10px;")
            .replace(/padding:0 14px 0 0;/g, "padding:0 0 0 14px;")
            .replace(/margin-right:6px;/g, "margin-left:6px;")
        : body;
    const logo = logoUrl
      ? `<img src="${escapeHtml(logoUrl)}" width="36" height="36" alt="" style="display:inline-block;width:36px;height:36px;border-radius:8px;vertical-align:middle;margin-${dir === "rtl" ? "left" : "right"}:10px;border:0;object-fit:cover;" />`
      : "";

    const html = `<!DOCTYPE html>
<html lang="${lang}"${dir === "rtl" ? ` dir="rtl"` : ""}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<meta name="supported-color-schemes" content="light" />
<title>${escapeHtml(brandName)}</title>
</head>
<body style="margin:0;padding:0;background:#f4f5f7;-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(this.preheader)}${"&#8203;&nbsp;".repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;">
<tr><td align="center" style="padding:28px 12px;font-family:${FONT};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;"${dir === "rtl" ? ` dir="rtl"` : ""}>
<tr><td style="padding:0 6px 14px;font-family:${FONT};font-size:16px;font-weight:700;color:#111827;">${logo}<span style="vertical-align:middle;">${escapeHtml(brandName)}</span></td></tr>
<tr><td style="background:#ffffff;border:1px solid #e5e7eb;border-top:4px solid ${accent};border-radius:14px;padding:30px 28px 18px;font-family:${FONT};">
${parts}
</td></tr>
<tr><td style="padding:18px 10px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:#9ca3af;text-align:center;">
${footer.map((f) => `<p style="margin:0 0 6px;">${richHtml(f)}</p>`).join("")}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

    const text = [...this.textParts, "", "--", ...footer.map(richText)]
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();

    return { html, text };
  }
}

/* ---------------- formatting ---------------- */

/* "2026-12-15" -> "Tuesday, December 15, 2026" (calendar date, no shift). */
export function formatDate(date: string, lang: ClientLanguage = "en"): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return date;
  if (lang !== "en") return dateLong(date, lang); // client emails in another language
  const d = new Date(`${date}T12:00:00Z`);
  return Number.isNaN(d.getTime())
    ? date
    : d.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/* "14:00" -> "2:00 PM" */
export function formatTime(time: string, lang: ClientLanguage = "en"): string {
  const m = /^(\d{1,2}):(\d{2})/.exec(time);
  if (!m) return time;
  if (lang !== "en") return timeText(time, lang); // "14:00" in other client languages
  const h = Number(m[1]);
  return `${((h + 11) % 12) + 1}:${m[2]} ${h >= 12 ? "PM" : "AM"}`;
}

/* Footer line with the business's public contact details. */
export function businessContactLine(customer?: CustomerConfig | null): Rich | null {
  const name = customer?.businessName?.trim();
  const phone = customer?.contact?.phone?.trim();
  const email = customer?.contact?.email?.trim();
  const parts = [name, phone, email].filter(Boolean) as string[];
  return parts.length ? parts.join(" · ") : null;
}

/* "Booking by SimpleBookMe" in a client email's language. */
export const poweredBy = (lang: ClientLanguage = "en"): Rich =>
  lang === "en" ? POWERED_BY : { html: emails[lang].poweredByHtml, text: emails[lang].poweredByText };

export const POWERED_BY: Rich = {
  html: `Booking by <a href="https://simplebookme.com" style="color:#9ca3af;text-decoration:underline;">SimpleBookMe</a>`,
  text: "Booking by SimpleBookMe (https://simplebookme.com)",
};
