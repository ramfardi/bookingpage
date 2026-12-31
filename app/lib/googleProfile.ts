import type { CustomerConfig, ScheduleDay } from "./customerConfig";
import { mobileEnabled } from "./mobileService";
import { petsGroomed } from "./petKinds";
import { clientLanguage, timeText, type ClientLanguage } from "./i18n";
import { googleProfileText } from "./i18n/text/googleProfileText";

/*
 * Marketing → Google profile (pet grooming, Pro): ready-to-paste text for
 * each part of a Google Business Profile, worked out from the site.
 * Pure, safe in the browser.
 *
 * Google's rules followed:
 * - Business name: the real name only. Keywords in the name can get a
 *   profile suspended, so we never suggest any.
 * - Description: up to 750 characters, no links or phone numbers.
 * - Services: description up to 300 characters. Posts: up to 1,500.
 */

export const DESCRIPTION_MAX = 750;
export const SERVICE_DESCRIPTION_MAX = 300;
export const POST_MAX = 1500;

const DAYS: { key: ScheduleDay; name: string }[] = [
  { key: "Mon", name: "Monday" },
  { key: "Tue", name: "Tuesday" },
  { key: "Wed", name: "Wednesday" },
  { key: "Thu", name: "Thursday" },
  { key: "Fri", name: "Friday" },
  { key: "Sat", name: "Saturday" },
  { key: "Sun", name: "Sunday" },
];

const clean = (s?: string | null) => (s ?? "").replace(/\s+/g, " ").trim();

/* Cut at a sentence (else a word) so it fits `max`. Line breaks are kept (posts). */
export function fitText(text: string, max: number): string {
  const t = text
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const sentence = cut.lastIndexOf(". ");
  if (sentence > max * 0.6) return cut.slice(0, sentence + 1);
  return `${cut.slice(0, max - 1).replace(/\s+\S*$/, "")}…`;
}

const time12 = (m: number, lang: ClientLanguage = "en") => {
  const h = Math.floor(m / 60) % 24;
  if (lang !== "en") return timeText(`${String(h).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, lang);
  return `${((h + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/* "9:00 AM – 12:00 PM, 1:00 PM – 5:00 PM", or null when closed. Open blocks next to each other are joined. */
function dayHours(blocks: string[] | undefined, step: number, lang: ClientLanguage = "en"): string | null {
  const starts = [...new Set((blocks ?? []).filter((b) => /^\d{2}:\d{2}$/.test(b)).map(toMin))].sort((a, b) => a - b);
  if (!starts.length) return null;
  const ranges: [number, number][] = [];
  for (const s of starts) {
    const last = ranges[ranges.length - 1];
    if (last && s <= last[1]) last[1] = Math.max(last[1], s + step);
    else ranges.push([s, s + step]);
  }
  return ranges.map(([a, b]) => `${time12(a, lang)} – ${time12(Math.min(b, 24 * 60 - 1), lang)}`).join(", ");
}

export type ProfileService = { name: string; price: string; description: string };
export type ProfilePost = { title: string; text: string; button: string; link: string };

export type GoogleProfileKit = {
  name: string;
  website: string | null;
  bookingUrl: string | null;
  phone: string;
  email: string;
  mobile: boolean;
  address: string; // "" when hidden or not set
  serviceAreas: string[];
  categories: { primary: string; extra: string[] };
  description: string;
  hours: { day: string; text: string }[]; // empty when there's no weekly schedule
  services: ProfileService[];
  products: ProfileService[];
  attributes: string[];
  posts: ProfilePost[];
};

export function buildGoogleProfileKit(customer: CustomerConfig): GoogleProfileKit {
  // The profile is read by the groomer's clients: in the site's client language.
  const lang = clientLanguage(customer);
  const g = googleProfileText[lang];
  const name = clean(customer.businessName) || "Your business";
  const website = customer.subdomain ? `https://${customer.subdomain}.simplebookme.com` : null;
  const bookingUrl = website ? `${website}/booking` : null;
  const contact = customer.contact ?? {};
  const city = clean(contact.city);
  const province = clean(contact.province);
  const where = [city, province].filter(Boolean).join(", ");
  const mobile = mobileEnabled(customer);
  const zones = mobile ? (customer.mobile?.zones ?? []).map((z) => clean(z.name)).filter(Boolean) : [];
  const serviceAreas = [...new Set([...zones, clean(customer.branding?.servingCity), city].filter(Boolean))];

  const items = (customer.pricing?.items ?? []).filter((i) => clean(i.label));
  const services: ProfileService[] = items.map((i) => ({
    name: clean(i.label),
    price: clean(i.price),
    description: fitText(i.description ?? "", SERVICE_DESCRIPTION_MAX),
  }));
  const products: ProfileService[] = customer.shop?.enabled
    ? (customer.shop.items ?? [])
        .filter((p) => clean(p.name))
        .map((p) => ({ name: clean(p.name), price: clean(p.price), description: fitText(p.description ?? "", 1000) }))
    : [];

  const names = services.map((s) => s.name);
  // Dogs only / cats only / both (app/lib/petKinds.ts); "both" without a cat service reads "dog grooming".
  const kinds = petsGroomed(customer);
  const cats = kinds === "cats" || (kinds === "both" && names.some((n) => /\bcats?\b/i.test(n)));
  const dogs = kinds !== "cats";
  const what = g.what(dogs, cats);

  // Description: who, where, how, what, why. No links (Google removes them).
  const about = clean(customer.about?.description);
  const listed = names.slice(0, 5);
  const parts = [
    g.offers(name, what, where),
    mobile ? g.mobileVisit(serviceAreas.length ? listSentence(serviceAreas.slice(0, 6), g.and) : "") : g.salonVisit(city),
    listed.length ? g.servicesInclude(listSentence(listed, g.and)) : "",
    about && about.length < 400 ? about : "",
    g.bookAnyTime,
  ].filter(Boolean);
  const description = fitText(parts.join(" "), DESCRIPTION_MAX);

  const s = customer.schedule;
  const step = s?.intervalMinutes && s.intervalMinutes > 0 ? s.intervalMinutes : 30;
  const hours =
    s?.enabled && s.days
      ? DAYS.map((d) => ({ day: g.days[d.key], text: dayHours(s.days[d.key], step, lang) ?? g.closed }))
      : [];

  const attributes = [g.attributes.online, g.attributes.required, ...(mobile ? [g.attributes.onsite] : [])];

  const posts: ProfilePost[] = [];
  if (bookingUrl) {
    posts.push({
      title: g.post.bookTitle,
      text: fitText(g.post.bookText(where), POST_MAX),
      button: g.post.button,
      link: bookingUrl,
    });
    const priced = services.filter((x) => x.price).slice(0, 4);
    if (priced.length) {
      posts.push({
        title: g.post.pricesTitle,
        text: fitText(g.post.pricesText(priced.map((x) => `• ${x.name}: ${x.price}`).join("\n")), POST_MAX),
        button: g.post.button,
        link: bookingUrl,
      });
    }
    const zoneDays = mobile ? (customer.mobile?.zones ?? []).filter((z) => clean(z.name) && z.days?.length) : [];
    posts.push(
      zoneDays.length
        ? {
            title: g.post.zonesTitle,
            text: fitText(
              g.post.zonesText(
                zoneDays
                  .slice(0, 8)
                  .map((z) => `• ${clean(z.name)}: ${z.days.map((d) => g.days[d] ?? d).join(", ")}`)
                  .join("\n")
              ),
              POST_MAX
            ),
            button: g.post.button,
            link: bookingUrl,
          }
        : {
            title: g.post.newTitle,
            text: fitText(g.post.newText(name), POST_MAX),
            button: g.post.button,
            link: bookingUrl,
          }
    );
  }

  return {
    name,
    website,
    bookingUrl,
    phone: clean(contact.phone),
    email: clean(contact.email),
    mobile,
    address: contact.hideAddress ? "" : [clean(contact.address), city, province, clean(contact.country)].filter(Boolean).join(", "),
    serviceAreas,
    categories: {
      primary: g.categories.primary,
      extra: [
        ...(dogs ? [g.categories.dog] : []),
        ...(cats ? [g.categories.cat] : []),
        ...(mobile ? [g.categories.mobile] : []),
        ...(products.length ? [g.categories.supply] : []),
      ],
    },
    description,
    hours,
    services,
    products,
    attributes,
    posts,
  };
}

function listSentence(items: string[], and = "and") {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;
}

/* Ready-made review requests (text / WhatsApp and email). */
export function reviewMessages(name: string, link: string, lang: ClientLanguage = "en") {
  const r = googleProfileText[lang].review;
  return { text: r.text(name, link), emailSubject: r.subject, emailBody: r.body(name, link) };
}

/* A link that looks like a Google review link (g.page/r/..., search.google.com/local/writereview, maps.app.goo.gl ...). */
export function looksLikeReviewLink(url: string): boolean {
  return /^https:\/\/(g\.page\/r\/|search\.google\.com\/local\/writereview|www\.google\.com\/|maps\.app\.goo\.gl\/|goo\.gl\/maps\/|g\.co\/kgs\/)/i.test(url.trim());
}
