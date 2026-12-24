/*
 * A service's price. On sale (Pro): the old price crossed out and the
 * sale price beside it, like any shop sale.
 */
export default function PriceTag({
  price,
  salePrice,
  large = false,
  was = (p: string) => `Was ${p}`,
  now = (p: string) => `Now ${p}`,
}: {
  price: string;
  salePrice?: string;
  large?: boolean;
  was?: (p: string) => string; // screen-reader labels, in the site's language
  now?: (p: string) => string;
}) {
  if (!price) return null;
  if (!salePrice) {
    return <span className={`whitespace-nowrap ${large ? "text-2xl font-extrabold text-indigo-700" : "font-bold text-indigo-700"}`}>{price}</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-baseline justify-end gap-x-2 whitespace-nowrap">
      <s className={`text-gray-400 ${large ? "text-base font-semibold" : "text-sm font-medium"}`} aria-label={was(price)}>
        {price}
      </s>
      <span className={large ? "text-2xl font-extrabold text-rose-600" : "font-bold text-rose-600"} aria-label={now(salePrice)}>
        {salePrice}
      </span>
    </span>
  );
}
