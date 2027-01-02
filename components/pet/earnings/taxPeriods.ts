/* Filing periods for the sales tax reports: months grouped by month, quarter or year. */

export type Freq = "month" | "quarter" | "year";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function groupKey(month: string, freq: Freq) {
  const [y, m] = month.split("-").map(Number);
  if (freq === "year") return { key: String(y), label: String(y) };
  if (freq === "quarter") {
    const q = Math.floor((m - 1) / 3);
    return { key: `${y}-Q${q + 1}`, label: `${MONTHS[q * 3]}–${MONTHS[q * 3 + 2]} ${y}` };
  }
  return { key: month, label: `${MONTHS[m - 1]} ${y}` };
}
