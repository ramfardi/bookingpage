/*
 * Client tags (Clients tab + "new booking request" email). Pure, safe in
 * the browser.
 *
 * - New client: no past visit yet.
 * - Regular: 5 or more visits.
 * - Long-time client: first visit a year ago or more.
 * - Top spender: in the top 10% of this business's clients by money spent
 *   (needs at least 5 paying clients, so it means something).
 * - No-shows: missed at least one appointment.
 *
 * Spent = for each past visit (not no-shows): the invoice total when an
 * invoice was sent, otherwise the listed service price + travel fee.
 */

export type ClientStats = {
  visits: number; // past visits, not no-shows
  noShows: number;
  cancellations: number;
  firstVisit: string | null; // ISO
  lastVisit: string | null;
  nextVisit: string | null;
  spent: number;
};

export type ClientTag = "new" | "regular" | "long_time" | "top_spender" | "no_shows";

export const TAG_INFO: Record<ClientTag, { label: string; emoji: string; cls: string; help: string }> = {
  new: { label: "New client", emoji: "🆕", cls: "bg-sky-100 text-sky-800", help: "No past visit yet" },
  regular: { label: "Regular", emoji: "🔁", cls: "bg-teal-100 text-teal-800", help: "5 or more visits" },
  long_time: { label: "Long-time client", emoji: "🏅", cls: "bg-violet-100 text-violet-800", help: "Client for a year or more" },
  top_spender: { label: "Top spender", emoji: "⭐", cls: "bg-amber-100 text-amber-800", help: "Top 10% of your clients by spend" },
  no_shows: { label: "No-shows", emoji: "⚠️", cls: "bg-red-100 text-red-700", help: "Missed an appointment before" },
};

export const TAG_ORDER: ClientTag[] = ["top_spender", "long_time", "regular", "new", "no_shows"];

const YEAR_MS = 365 * 86_400_000;
export const REGULAR_VISITS = 5;
const MIN_PAYING_CLIENTS = 5;

/* Spend a client needs to be a top spender (top 10%), or null if too few clients. */
export function topSpendCutoff(spends: number[]): number | null {
  const paying = spends.filter((s) => s > 0).sort((a, b) => b - a);
  if (paying.length < MIN_PAYING_CLIENTS) return null;
  const top = Math.max(1, Math.floor(paying.length * 0.1));
  return paying[top - 1];
}

export function clientTags(stats: ClientStats, cutoff: number | null, now = Date.now()): ClientTag[] {
  const tags: ClientTag[] = [];
  if (cutoff !== null && stats.spent > 0 && stats.spent >= cutoff) tags.push("top_spender");
  if (stats.firstVisit && now - new Date(stats.firstVisit).getTime() >= YEAR_MS) tags.push("long_time");
  if (stats.visits >= REGULAR_VISITS) tags.push("regular");
  if (stats.visits === 0) tags.push("new");
  if (stats.noShows > 0) tags.push("no_shows");
  return tags;
}

/* "Mar 2025" */
export function monthYear(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

/* "2 years", "8 months", "3 weeks" */
export function clientFor(firstVisit: string | null, now = Date.now()): string {
  if (!firstVisit) return "";
  const days = Math.floor((now - new Date(firstVisit).getTime()) / 86_400_000);
  if (days >= 730) return `${Math.floor(days / 365)} years`;
  if (days >= 365) return "1 year";
  if (days >= 60) return `${Math.floor(days / 30)} months`;
  if (days >= 14) return `${Math.floor(days / 7)} weeks`;
  return days <= 1 ? "1 day" : `${days} days`;
}
