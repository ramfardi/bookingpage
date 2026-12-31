"use client";
import { useT } from "@/components/OwnerLanguage";

import { useState } from "react";
import imageCompression from "browser-image-compression";

import { supabaseBrowser } from "@/app/lib/supabase-browser";
import { MAX_SHOP_ITEMS, type ShopConfig, type ShopItem } from "@/app/lib/shop";
import { SALE_OPTIONS, parsePrice, salePriceText } from "@/app/lib/servicePrice";

/*
 * Editor → Shop (pet grooming, Pro, optional). A few products the groomer
 * sells. Clients add them to a booking or their next groom (the groomer
 * brings them), or buy with the groomer's own payment link.
 */

const field = "rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";
const input = `w-full ${field}`;

const newItem = (): ShopItem => ({ id: crypto.randomUUID().slice(0, 8), name: "", price: "", description: "" });

export default function ShopSettings({
  shop,
  onChange,
  locked,
  onUpgrade,
  onMessage,
  services = [],
  starter,
}: {
  // Starter products (app/lib/shopDefaults.ts), added when the shop is switched on with none yet.
  starter?: () => Pick<ShopConfig, "title" | "intro" | "items">;
  services?: string[]; // service + package names, for "Suggest with"
  shop?: ShopConfig;
  onChange: (shop: ShopConfig) => void;
  locked: boolean; // Basic plan
  onUpgrade: () => void;
  onMessage: (text: string, tone?: "success" | "error") => void;
}) {
  const t = useT();
  const cfg: ShopConfig = shop ?? { enabled: false, items: [] };
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const set = (patch: Partial<ShopConfig>) => onChange({ ...cfg, ...patch });
  const setItem = (id: string, patch: Partial<ShopItem>) =>
    set({ items: cfg.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) });
  const move = (index: number, by: number) => {
    const items = [...cfg.items];
    const [it] = items.splice(index, 1);
    items.splice(Math.max(0, Math.min(items.length, index + by)), 0, it);
    set({ items });
  };

  async function upload(file: File, id: string) {
    if (!file.type.startsWith("image/")) return onMessage(t("Please choose an image file."), "error");
    setUploadingId(id);
    try {
      const compressed = await imageCompression(file, { maxSizeMB: 0.25, maxWidthOrHeight: 800 });
      const path = `shop/${crypto.randomUUID()}.${(file.name.split(".").pop() || "jpg").toLowerCase()}`;
      const { error } = await supabaseBrowser.storage.from("gallery").upload(path, compressed);
      if (error) throw error;
      const { data } = supabaseBrowser.storage.from("gallery").getPublicUrl(path);
      setItem(id, { imageUrl: data.publicUrl });
    } catch (e) {
      console.error(e);
      onMessage(t("Photo upload failed. Please try again."), "error");
    } finally {
      setUploadingId(null);
    }
  }

  return (
    <div className="rounded-2xl border bg-white p-4">
      <h3 className="font-medium text-gray-900">
        {t("🛍 Shop")}

        {locked && <span className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">{t("Pro 🔒")}</span>}
      </h3>
      <p className="mt-1 text-sm text-gray-600">
        {t("Sell a few products you love: shampoo, bandanas, brushes, treats. Clients add them when they book or to their next groom, and you bring them to the visit. They're added to the invoice. Pick services for a product and it's suggested in those clients' reminder email, with a one-tap \"Add to my appointment\" button.")}
      </p>

      {locked ? (
        <button
          type="button"
          onClick={onUpgrade}
          className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          {t("Upgrade to Pro to open your shop")}
        </button>
      ) : (
        <>
          <label className="mt-4 flex items-center gap-2 text-sm font-medium text-gray-800">
            <input type="checkbox" className="h-4 w-4" checked={cfg.enabled} onChange={(e) => {
              const on = e.target.checked;
              // First time on, no products yet: the demo's starter products, ready to edit.
              if (on && starter && !cfg.items.some((i) => i.name.trim())) {
                const d = starter();
                set({ enabled: true, title: cfg.title?.trim() || d.title, intro: cfg.intro?.trim() || d.intro, items: d.items });
                onMessage(t("We added {n} example products. Change the prices, photos or text, or delete any you don't sell.", { n: d.items.length }));
                return;
              }
              set({ enabled: on });
            }} />
            {t("Show my shop on my website")}
          </label>
          <p className="ml-6 text-xs text-gray-500">
            {t("Adds a Shop page, and an \"Add items to your booking\" button on your Services page.")}
          </p>

          {cfg.enabled && (
            <div className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-500">{t("Shop title")}</label>
                  <input className={input} placeholder={t("Shop")} value={cfg.title ?? ""} onChange={(e) => set({ title: e.target.value })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-500">{t("Short intro (optional)")}</label>
                  <input
                    className={input}
                    placeholder={t("The products I use and love. I'll bring them on your next visit.")}
                    value={cfg.intro ?? ""}
                    onChange={(e) => set({ intro: e.target.value })}
                  />
                </div>
              </div>

              {cfg.items.map((item, index) => {
                const pct = Number(item.discountPercent) || 0;
                const hasNumber = parsePrice(item.price) !== null;
                const badLink = Boolean(item.buyUrl?.trim()) && !/^https:\/\//i.test(item.buyUrl!.trim());
                return (
                  <div key={item.id} className="rounded-xl border border-gray-200 p-3">
                    <div className="flex gap-3">
                      <label className="relative flex h-20 w-20 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-gray-300 bg-gray-50 text-center text-xs text-gray-500 hover:border-indigo-400">
                        {item.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                        ) : uploadingId === item.id ? (
                          t("Uploading…")
                        ) : (
                          t("📷 Add photo")
                        )}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploadingId !== null}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            e.target.value = "";
                            if (f) upload(f, item.id);
                          }}
                        />
                      </label>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex gap-2">
                          <input
                            className={`min-w-0 flex-1 ${field}`}
                            placeholder={t("Product name, e.g. Oatmeal shampoo")}
                            value={item.name}
                            onChange={(e) => setItem(item.id, { name: e.target.value })}
                          />
                          <input
                            className={`w-24 shrink-0 ${field}`}
                            placeholder={t("Price")}
                            value={item.price}
                            onChange={(e) => setItem(item.id, { price: e.target.value })}
                          />
                        </div>
                        <textarea
                          className={input}
                          rows={2}
                          placeholder={t("Short description (optional), e.g. Gentle for sensitive skin, 500 ml")}
                          value={item.description ?? ""}
                          onChange={(e) => setItem(item.id, { description: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
                      <span className="text-gray-700">{t("🏷 Sale")}</span>
                      <select
                        className="rounded-md border p-1.5 text-sm"
                        value={pct}
                        onChange={(e) => setItem(item.id, { discountPercent: Number(e.target.value) || undefined })}
                      >
                        <option value={0}>{t("No sale")}</option>
                        {SALE_OPTIONS.map((p) => (
                          <option key={p} value={p}>
                            {t("{p}% off", { p })}
                          </option>
                        ))}
                      </select>
                      {pct > 0 && hasNumber && (
                        <span className="text-gray-600">
                          {t("Shows as")} <s className="text-gray-400">{item.price}</s>{" "}
                          <span className="font-semibold text-rose-600">{salePriceText(item.price, pct)}</span>
                        </span>
                      )}
                    </div>

                    {/* Suggested in the reminder email of clients booking these services */}
                    {services.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs font-medium text-gray-500">
                          {t("Suggest with these services")} <span className="font-normal">{t("(in the client's reminder email)")}</span>
                        </p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {services.map((name) => {
                            const on = (item.suggestFor ?? []).includes(name);
                            return (
                              <button
                                key={name}
                                type="button"
                                aria-pressed={on}
                                onClick={() =>
                                  setItem(item.id, {
                                    suggestFor: on ? (item.suggestFor ?? []).filter((n) => n !== name) : [...(item.suggestFor ?? []), name],
                                  })
                                }
                                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                                  on ? "border-indigo-600 bg-indigo-600 text-white" : "border-gray-300 bg-white text-gray-700 hover:border-indigo-400"
                                }`}
                              >
                                {on ? "✓ " : "+ "}
                                {name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="mt-2">
                      <input
                        className={`${input} ${badLink ? "border-red-400" : ""}`}
                        placeholder={t("Buy now link (optional): your Stripe, Square or PayPal link for this product")}
                        value={item.buyUrl ?? ""}
                        onChange={(e) => setItem(item.id, { buyUrl: e.target.value })}
                      />
                      {badLink && <p className="mt-1 text-xs text-red-600">{t("The link must start with https://")}</p>}
                    </div>

                    <div className="mt-2 flex items-center justify-between text-sm">
                      <div className="flex gap-3 text-gray-500">
                        <button type="button" disabled={index === 0} onClick={() => move(index, -1)} className="hover:text-gray-900 disabled:opacity-30">
                          {t("↑ Up")}
                        </button>
                        <button
                          type="button"
                          disabled={index === cfg.items.length - 1}
                          onClick={() => move(index, 1)}
                          className="hover:text-gray-900 disabled:opacity-30"
                        >
                          {t("↓ Down")}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => set({ items: cfg.items.filter((i) => i.id !== item.id) })}
                        className="shrink-0 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50 hover:border-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {t("Remove")}
                      </button>
                    </div>
                    {!item.name.trim() || !hasNumber ? (
                      <p className="mt-1 text-xs text-amber-700">{t("Add a name and a price to show this product.")}</p>
                    ) : null}
                  </div>
                );
              })}

              {cfg.items.length < MAX_SHOP_ITEMS ? (
                <button
                  type="button"
                  onClick={() => set({ items: [...cfg.items, newItem()] })}
                  className="text-sm font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  {t("+ Add a product")}
                </button>
              ) : (
                <p className="text-xs text-gray-500">{t("You can have up to {n} products.", { n: MAX_SHOP_ITEMS })}</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
