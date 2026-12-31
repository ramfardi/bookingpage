import { useT } from "@/components/OwnerLanguage";
import { linesTotal, type ShopLine } from "@/app/lib/shop";

/* "🛍 Bring: 2× Oatmeal shampoo, Bandana · $48" on an appointment. */
export default function BringItems({ items, currency = "$" }: { items?: ShopLine[] | null; currency?: string }) {
  const t = useT();
  if (!items?.length) return null;
  const total = linesTotal(items);
  return (
    <p className="mt-1.5 inline-flex flex-wrap items-center gap-1 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-900 ring-1 ring-indigo-200">
      <span aria-hidden="true">🛍</span>
      <span className="font-semibold">{t("Bring:")}</span>
      {items.map((l) => `${l.qty > 1 ? `${l.qty}× ` : ""}${l.name}`).join(", ")}
      <span className="text-indigo-700">· {currency}{Number.isInteger(total) ? total : total.toFixed(2)}</span>
    </p>
  );
}
