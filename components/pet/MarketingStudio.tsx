"use client";
import { useT } from "@/components/OwnerLanguage";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import { currencySymbol, parsePrice, salePercent, salePriceText } from "@/app/lib/servicePrice";
import { clientLanguage, intlLocale, timeText } from "@/app/lib/i18n";
import { marketingContent } from "@/app/lib/i18n/text/marketingContent";

/*
 * Editor, Marketing tab (pet grooming): ready-to-post Instagram images made
 * from what the site already knows: logo, services and sale prices, real
 * open times, booking link. Three templates (sale, open spots, price list),
 * post (1080×1080) or story (1080×1920), a background photo with an
 * adjustable dark overlay, a caption to copy, and Download / Share.
 * Drawn in the browser (canvas); nothing is uploaded. Basic plans get a
 * small "Made with SimpleBookMe" credit; Pro has none.
 */

type Template = "sale" | "spots" | "prices";
type Size = "post" | "story" | "grid";
type SpotDay = { date: string; label: string; zone: string | null; times: string[] };

const SIZES: Record<Size, { w: number; h: number; label: string }> = {
  post: { w: 1080, h: 1080, label: "Post (square)" },
  story: { w: 1080, h: 1920, label: "Story (tall)" },
  // A 3 x 3 profile grid (3:4 tiles) is 3:4 overall: drawn at 3x, then cut into 9 posts.
  grid: { w: 1080, h: 1440, label: "Profile grid" },
};
const PICKER_SIZES: Size[] = ["post", "story"];
const COLORS = ["#4f46e5", "#0f766e", "#e11d48", "#d97706", "#111827", "#7c3aed"];
const FONT = `system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif`;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const isVideo = (url: string) => /\.(mp4|webm|mov|m4v)$/i.test(url.split("?")[0]);
const clock = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
};
const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/* Biggest font (down to min) that fits the width. */
function fit(ctx: CanvasRenderingContext2D, text: string, maxW: number, start: number, min: number, weight = 800) {
  let size = start;
  for (; size > min; size -= 2) {
    ctx.font = `${weight} ${size}px ${FONT}`;
    if (ctx.measureText(text).width <= maxW) break;
  }
  ctx.font = `${weight} ${size}px ${FONT}`;
  return size;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export default function MarketingStudio({
  siteId,
  customer,
  hasPro,
  onMakeGrid,
}: {
  siteId: string;
  customer: CustomerConfig;
  hasPro: boolean;
  onMakeGrid?: (dataUrl: string) => void; // "Turn into a profile grid": the post drawn big, for the grid maker
}) {
  const t = useT();
  // What goes on the images and captions is for clients: in the site's client language.
  const cl = clientLanguage(customer);
  const mc = marketingContent[cl];
  const ck = (time: string) => (cl === "en" ? clock(time) : timeText(time, cl));
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawId = useRef(0); // only the latest drawing is shown
  const [template, setTemplate] = useState<Template>("sale");
  const [size, setSize] = useState<Size>("post");
  const [color, setColor] = useState(COLORS[0]);
  const [bgSrc, setBgSrc] = useState<string | null>(null);
  const [overlay, setOverlay] = useState(55);
  const [msg, setMsg] = useState("");

  const items = useMemo(
    () => (customer.pricing?.items ?? []).filter((i) => i.label?.trim() && parsePrice(i.price) !== null),
    [customer.pricing?.items]
  );
  const gallery = useMemo(() => (customer.about?.gallery ?? []).filter((u) => u && !isVideo(u)).slice(-12).reverse(), [customer.about?.gallery]);
  const cur = currencySymbol(customer);
  const site = customer.subdomain ? `${customer.subdomain}.simplebookme.com` : "your booking link";
  const business = customer.businessName?.trim() || "Your groomer";
  const city = (customer.branding?.servingCity || customer.contact?.city || "").trim();

  /* ---- sale ---- */
  const onSale = items.filter((i) => salePercent(customer, i) > 0);
  const [saleItem, setSaleItem] = useState(onSale[0]?.label ?? items[0]?.label ?? "");
  const [manualPct, setManualPct] = useState(15);
  const [saleHeadline, setSaleHeadline] = useState(mc.saleHeadline);
  const [saleEnds, setSaleEnds] = useState("");
  const sItem = items.find((i) => i.label === saleItem);
  const sPct = sItem ? salePercent(customer, sItem) || manualPct : 0;
  const sOld = sItem?.price?.trim() ?? "";
  const sNew = sItem ? salePriceText(sOld, sPct) : "";
  const fromPriceList = sItem ? salePercent(customer, sItem) > 0 : false;

  /* ---- open spots ---- */
  const [spotService, setSpotService] = useState(items[0]?.label ?? "");
  const [spots, setSpots] = useState<SpotDay[] | null>(null);
  const [spotsLoading, setSpotsLoading] = useState(false);
  const [spotsHeadline, setSpotsHeadline] = useState(mc.spotsHeadline);

  const loadSpots = useCallback(async () => {
    if (!spotService) return;
    setSpotsLoading(true);
    const tz = customer.timeZone?.trim() || undefined;
    const days: SpotDay[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(Date.now() + i * 86_400_000);
      let date: string;
      try {
        date = d.toLocaleDateString("en-CA", tz ? { timeZone: tz } : {});
      } catch {
        date = d.toLocaleDateString("en-CA");
      }
      const weekday = DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
      try {
        const res = await fetch(`/api/booking/slots?siteId=${encodeURIComponent(siteId)}&date=${date}&service=${encodeURIComponent(spotService)}`, { cache: "no-store" });
        const json = res.ok ? await res.json() : null;
        if (json?.mode !== "slots") continue;
        const dur = Number(json.durationMinutes) || 60;
        // Separate appointments: open times at least one groom apart.
        const times: string[] = [];
        for (const s of json.slots as { time: string; available: boolean }[]) {
          if (!s.available) continue;
          if (!times.length || toMin(s.time) - toMin(times[times.length - 1]) >= dur) times.push(s.time);
        }
        if (!times.length) continue;
        const zone = (customer.mobile?.enabled ? customer.mobile.zones ?? [] : []).find((z) => z.name?.trim() && z.days?.includes(weekday as never));
        const noon = new Date(`${date}T12:00:00Z`);
        const label = noon.toLocaleDateString(intlLocale(cl), { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
        const dayMonth = noon.toLocaleDateString(intlLocale(cl), { month: "short", day: "numeric", timeZone: "UTC" });
        days.push({ date, label: i === 0 ? `${mc.today}, ${dayMonth}` : label, zone: zone?.name.trim() ?? null, times });
      } catch {
        /* skip the day */
      }
    }
    setSpots(days);
    setSpotsLoading(false);
  }, [siteId, spotService, customer.timeZone, customer.mobile, cl, mc]);

  useEffect(() => {
    if (template === "spots") loadSpots();
  }, [template, loadSpots]);

  /* ---- price list ---- */
  const [pricesHeadline, setPricesHeadline] = useState(mc.pricesHeadline);

  /* ---- caption ---- */
  const tags = mc.tags({ mobile: Boolean(customer.mobile?.enabled), city });
  const caption =
    template === "sale"
      ? `${mc.saleCaption({ pct: sPct, item: saleItem, now: sNew, was: sOld, ends: saleEnds.trim() })}\n${mc.bookLinkBio}\n\n${tags}`
      : template === "spots"
        ? `📅 ${spotsHeadline}!\n${(spots ?? []).slice(0, 7).map((d) => `${d.label}${d.zone ? ` (${d.zone})` : ""}: ${d.times.slice(0, 4).map(ck).join(", ")}`).join("\n") || mc.messageUs}\n${mc.bookLinkBio}\n\n${tags}`
        : `💰 ${pricesHeadline}\n${items.slice(0, 10).map((i) => { const p = salePercent(customer, i); return `${i.label}: ${p ? `${salePriceText(i.price!.trim(), p)} ${mc.was(i.price!.trim())}` : i.price!.trim()}`; }).join("\n")}\n${mc.bookLinkBio}\n\n${tags}`;
  const [captionEdit, setCaptionEdit] = useState<string | null>(null);
  useEffect(() => setCaptionEdit(null), [caption]);

  /* ---- drawing ---- */
  const render = useCallback(async (sz: Size, scale = 1): Promise<HTMLCanvasElement> => {
    // Drawn off screen (at scale x for sharp exports), in W x H units.
    const canvas = document.createElement("canvas");
    const { w: W, h: H } = SIZES[sz];
    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext("2d")!;
    ctx.scale(scale, scale);
    const pad = 80;

    // Background: photo (cover) or the colour, then the dark overlay.
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, W, H);
    if (bgSrc) {
      try {
        const img = await loadImage(bgSrc);
        const s = Math.max(W / img.width, H / img.height);
        ctx.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
      } catch {
        setMsg("That photo couldn't be used. Try uploading it from your device.");
      }
    } else {
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, color);
      g.addColorStop(1, "#0f172a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = `rgba(0,0,0,${bgSrc ? overlay / 100 : 0.15})`;
    ctx.fillRect(0, 0, W, H);

    // Header: logo + business name.
    let y = sz === "story" ? 170 : sz === "grid" ? 150 : 90;
    const logo = customer.branding?.logoUrl;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    if (logo) {
      try {
        const img = await loadImage(logo);
        const s = 130 / Math.max(img.width, img.height);
        ctx.fillStyle = "rgba(255,255,255,0.95)";
        roundRect(ctx, W / 2 - 85, y, 170, 170, 36);
        ctx.fill();
        ctx.drawImage(img, W / 2 - (img.width * s) / 2, y + 85 - (img.height * s) / 2, img.width * s, img.height * s);
        y += 210;
      } catch {
        /* no logo */
      }
    }
    ctx.fillStyle = "#ffffff";
    fit(ctx, business, W - pad * 2, 54, 30, 800);
    ctx.fillText(business, W / 2, y + 40);
    y += 90;

    const footerTop = H - (sz === "story" ? 330 : 210);

    if (template === "sale" && sItem) {
      ctx.font = `700 40px ${FONT}`;
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillText(saleHeadline.toUpperCase(), W / 2, y + 30);
      y += 70;
      // Big percent badge.
      const r = sz === "story" ? 230 : sz === "grid" ? 190 : 170;
      const cy = y + r + 10;
      ctx.beginPath();
      ctx.arc(W / 2, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#ffffff";
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = `900 ${Math.round(r * 0.8)}px ${FONT}`;
      ctx.fillText(`${sPct}%`, W / 2, cy + r * 0.2);
      ctx.font = `800 ${Math.round(r * 0.3)}px ${FONT}`;
      ctx.fillText(mc.off, W / 2, cy + r * 0.55);
      y = cy + r + 90;
      fit(ctx, saleItem, W - pad * 2, 72, 36, 800);
      ctx.fillText(saleItem, W / 2, y);
      y += 100;
      // Old price crossed out, new price big.
      ctx.font = `600 54px ${FONT}`;
      const oldW = ctx.measureText(sOld).width;
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillText(sOld, W / 2, y);
      ctx.fillRect(W / 2 - oldW / 2 - 6, y - 18, oldW + 12, 5);
      y += 110;
      ctx.fillStyle = "#ffffff";
      fit(ctx, sNew, W - pad * 2, 110, 50, 900);
      ctx.fillText(sNew, W / 2, y);
      if (saleEnds.trim()) {
        y += 80;
        ctx.font = `600 40px ${FONT}`;
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.fillText(saleEnds.trim(), W / 2, y);
      }
    }

    if (template === "spots") {
      fit(ctx, spotsHeadline, W - pad * 2, 76, 40, 900);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(spotsHeadline, W / 2, y + 50);
      y += 110;
      const rows = (spots ?? []).slice(0, sz === "story" ? 7 : 5);
      const rowH = Math.min(150, (footerTop - y - 20) / Math.max(rows.length, 1));
      if (!rows.length) {
        ctx.font = `600 44px ${FONT}`;
        ctx.fillText(spotsLoading ? t("Checking your schedule…") : mc.fullyBooked, W / 2, y + 120);
      }
      rows.forEach((d, i) => {
        const top = y + i * rowH;
        ctx.fillStyle = "rgba(255,255,255,0.94)";
        roundRect(ctx, pad, top, W - pad * 2, rowH - 18, 28);
        ctx.fill();
        ctx.textAlign = "left";
        ctx.fillStyle = "#111827";
        ctx.font = `800 ${Math.round(rowH * 0.27)}px ${FONT}`;
        ctx.fillText(d.label + (d.zone ? ` · ${d.zone}` : ""), pad + 36, top + rowH * 0.38);
        ctx.fillStyle = color;
        ctx.font = `700 ${Math.round(rowH * 0.24)}px ${FONT}`;
        const times = d.times.slice(0, 4).map(ck).join("  ·  ") + (d.times.length > 4 ? "  +more" : "");
        ctx.fillText(times, pad + 36, top + rowH * 0.7);
        ctx.textAlign = "center";
      });
    }

    if (template === "prices") {
      fit(ctx, pricesHeadline, W - pad * 2, 76, 40, 900);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(pricesHeadline, W / 2, y + 50);
      y += 100;
      const list = items.slice(0, sz === "story" ? 11 : 7);
      const boxH = footerTop - y - 20;
      const rowH = Math.min(110, boxH / Math.max(list.length, 1));
      ctx.fillStyle = "rgba(255,255,255,0.94)";
      roundRect(ctx, pad, y, W - pad * 2, rowH * list.length + 30, 32);
      ctx.fill();
      list.forEach((it, i) => {
        const top = y + 15 + i * rowH;
        const p = salePercent(customer, it);
        const price = p ? salePriceText(it.price!.trim(), p) : it.price!.trim();
        ctx.textAlign = "right";
        ctx.fillStyle = color;
        ctx.font = `800 ${Math.round(rowH * 0.36)}px ${FONT}`;
        const priceW = ctx.measureText(price).width;
        ctx.fillText(price, W - pad - 36, top + rowH * 0.62);
        if (p) {
          ctx.font = `600 ${Math.round(rowH * 0.24)}px ${FONT}`;
          ctx.fillStyle = "#9ca3af";
          const old = it.price!.trim();
          const ow = ctx.measureText(old).width;
          const ox = W - pad - 36 - priceW - 20;
          ctx.fillText(old, ox, top + rowH * 0.62);
          ctx.fillRect(ox - ow, top + rowH * 0.62 - rowH * 0.08, ow, 3);
        }
        ctx.textAlign = "left";
        ctx.fillStyle = "#111827";
        const maxName = W - pad * 2 - 72 - priceW - (p ? 160 : 40);
        fit(ctx, it.label, maxName, Math.round(rowH * 0.34), 22, 700);
        ctx.fillText(it.label, pad + 36, top + rowH * 0.62);
        if (i < list.length - 1) {
          ctx.fillStyle = "#e5e7eb";
          ctx.fillRect(pad + 36, top + rowH - 2, W - pad * 2 - 72, 2);
        }
      });
      ctx.textAlign = "center";
      if (items.length > list.length) {
        ctx.font = `600 34px ${FONT}`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(mc.moreOnSite(items.length - list.length), W / 2, y + rowH * list.length + 85);
      }
    }

    // Footer: where to book.
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, pad + 60, footerTop + 20, W - (pad + 60) * 2, 96, 48);
    ctx.fill();
    ctx.fillStyle = color;
    fit(ctx, mc.bookFooter, W - (pad + 60) * 2 - 60, 44, 28, 800);
    ctx.fillText(mc.bookFooter, W / 2, footerTop + 82);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    fit(ctx, site, W - pad * 2, 34, 22, 600);
    ctx.fillText(site, W / 2, footerTop + 165);
    if (!hasPro) {
      ctx.font = `500 22px ${FONT}`;
      ctx.textAlign = "right";
      ctx.fillStyle = "rgba(255,255,255,0.65)";
      ctx.fillText("Made with SimpleBookMe", W - 30, H - 26);
    }

    return canvas;
  }, [color, bgSrc, overlay, template, customer, business, sItem, saleHeadline, sPct, saleItem, sOld, sNew, saleEnds, spots, spotsLoading, spotsHeadline, pricesHeadline, items, site, hasPro, mc, cl]); // eslint-disable-line react-hooks/exhaustive-deps

  const draw = useCallback(async () => {
    const visible = canvasRef.current;
    if (!visible) return;
    const id = ++drawId.current;
    // Drawn off screen, then copied, so quick changes never mix two drawings.
    const canvas = await render(size);
    if (id !== drawId.current) return;
    visible.width = canvas.width;
    visible.height = canvas.height;
    visible.getContext("2d")!.drawImage(canvas, 0, 0);
  }, [render, size]);

  useEffect(() => {
    setMsg("");
    draw();
  }, [draw]);

  function onUpload(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMsg("Please choose a photo.");
    const reader = new FileReader();
    reader.onload = () => setBgSrc(String(reader.result));
    reader.readAsDataURL(file);
  }

  async function getFile(): Promise<File | null> {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    try {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/png"));
      return blob ? new File([blob], `${template}-${size}.png`, { type: "image/png" }) : null;
    } catch {
      setMsg("This photo can't be saved from here. Download it to your device and upload it instead.");
      return null;
    }
  }

  async function download() {
    const file = await getFile();
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function share() {
    const file = await getFile();
    if (!file) return;
    const text = captionEdit ?? caption;
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.clipboard?.writeText(text).catch(() => {});
        await navigator.share({ files: [file], text });
        setMsg("Caption copied too: paste it in Instagram.");
      } catch {
        /* closed the share sheet */
      }
    } else {
      await download();
      setMsg("Sharing isn't available in this browser, so the image was downloaded instead.");
    }
  }

  const tabBtn = (active: boolean) => `rounded-xl border px-3 py-2 text-sm font-semibold ${active ? "border-indigo-600 bg-indigo-50 text-indigo-800" : "bg-white text-gray-700"}`;
  const input = "w-full rounded-lg border border-gray-300 p-2 text-sm";

  return (
    <section className="mb-8 rounded-2xl border bg-white p-4">
      <h3 className="font-medium">{t("Instagram posts")}</h3>
      <p className="mt-1 text-sm text-gray-500">
        {t("Ready-to-post images made from your services, prices and schedule. Pick a template, adjust it, then share it to Instagram or download it. A caption is written for you.")}
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2" role="tablist">
        {([
          ["sale", t("🏷️ Sale")],
          ["spots", t("📅 Open spots")],
          ["prices", t("💰 Price list")],
        ] as [Template, string][]).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={template === id} className={tabBtn(template === id)} onClick={() => setTemplate(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-3">
        {template === "sale" &&
          (items.length ? (
            <>
              <label className="block text-sm">
                <span className="mb-1 block font-medium text-gray-700">{t("Service or package")}</span>
                <select className={input} value={saleItem} onChange={(e) => setSaleItem(e.target.value)}>
                  {items.map((i) => (
                    <option key={i.label} value={i.label}>
                      {i.label}
                      {salePercent(customer, i) ? ` (${t("{p}% off now", { p: salePercent(customer, i) ?? 0 })})` : ""}
                    </option>
                  ))}
                </select>
              </label>
              {fromPriceList ? (
                <p className="rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800">✓ {t("Uses the {p}% sale already on your price list, so online bookings get this price.", { p: sPct })}</p>
              ) : (
                <>
                  <label className="flex items-center gap-2 text-sm text-gray-700">
                    {t("Discount")}
                    <select className="rounded-lg border px-2 py-1" value={manualPct} onChange={(e) => setManualPct(Number(e.target.value))}>
                      {[5, 10, 15, 20, 25, 30, 40, 50].map((p) => (
                        <option key={p} value={p}>
                          {p}%
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
                    {t("This service isn't on sale on your price list, so online bookings still show the full price.")}{" "}
                    {hasPro ? t("Set the sale in Services & prices so they match.") : t("Sales on your price list are a Pro feature; honour this price when clients book.")}
                  </p>
                </>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                <input className={input} value={saleHeadline} maxLength={40} onChange={(e) => setSaleHeadline(e.target.value)} placeholder={t("Headline")} />
                <input className={input} value={saleEnds} maxLength={40} onChange={(e) => setSaleEnds(e.target.value)} placeholder={t("e.g. Until Jan 31 (optional)")} />
              </div>
            </>
          ) : (
            <p className="text-sm text-gray-500">{t("Add services with prices first (Services & prices tab).")}</p>
          ))}

        {template === "spots" && (
          <>
            <label className="block text-sm">
              <span className="mb-1 block font-medium text-gray-700">{t("Show open times for")}</span>
              <select className={input} value={spotService} onChange={(e) => setSpotService(e.target.value)}>
                {items.map((i) => (
                  <option key={i.label} value={i.label}>
                    {i.label}
                  </option>
                ))}
              </select>
            </label>
            <input className={input} value={spotsHeadline} maxLength={40} onChange={(e) => setSpotsHeadline(e.target.value)} placeholder={t("Headline")} />
            <p className="text-xs text-gray-500">
              {spotsLoading ? t("Checking your schedule…") : customer.mobile?.enabled ? t("From your real open times for the next 7 days, with your zone for each day.") : t("From your real open times for the next 7 days.")}{" "}
              <button type="button" className="font-semibold text-indigo-700 underline" onClick={loadSpots}>
                {t("Refresh")}
              </button>
            </p>
          </>
        )}

        {template === "prices" && (
          <>
            <input className={input} value={pricesHeadline} maxLength={40} onChange={(e) => setPricesHeadline(e.target.value)} placeholder={t("Headline")} />
            <p className="text-xs text-gray-500">{t("Your services in price-list order, with sale prices.")} {size === "post" ? t("Up to 7 fit a post; a story fits 11.") : t("Up to 11 fit a story.")}</p>
          </>
        )}

        {/* Look */}
        <div className="flex flex-wrap items-center gap-2">
          {PICKER_SIZES.map((s) => (
            <button key={s} type="button" className={tabBtn(size === s)} onClick={() => setSize(s)}>
              {t(SIZES[s].label)}
            </button>
          ))}
          <span className="ml-2 flex gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={t("Colour {c}", { c })}
                onClick={() => setColor(c)}
                className={`h-7 w-7 rounded-full ring-offset-2 ${color === c ? "ring-2 ring-gray-900" : ""}`}
                style={{ background: c }}
              />
            ))}
          </span>
        </div>

        <div>
          <p className="mb-1 text-sm font-medium text-gray-700">{t("Background photo")}</p>
          <div className="flex gap-2 overflow-x-auto pb-1">
            <button type="button" onClick={() => setBgSrc(null)} className={`h-16 w-16 shrink-0 rounded-lg border-2 text-xs font-semibold ${!bgSrc ? "border-indigo-600" : "border-transparent"}`} style={{ background: color, color: "#fff" }}>
              {t("None")}
            </button>
            <label className="flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed border-gray-300 text-center text-[11px] font-semibold text-gray-600">
              {t("Upload")}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => onUpload(e.target.files?.[0])} />
            </label>
            {gallery.map((u) => (
              <button key={u} type="button" onClick={() => setBgSrc(u)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${bgSrc === u ? "border-indigo-600" : "border-transparent"}`}>
                <img src={u} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
          {bgSrc && (
            <label className="mt-2 flex items-center gap-3 text-sm text-gray-700">
              {t("Darken photo")}
              <input type="range" min={0} max={90} value={overlay} onChange={(e) => setOverlay(Number(e.target.value))} className="flex-1" />
              <span className="w-10 text-right">{overlay}%</span>
            </label>
          )}
        </div>
      </div>

      {/* Preview */}
      <div className="mt-4 flex justify-center rounded-xl bg-gray-100 p-3">
        <canvas ref={canvasRef} className={`h-auto rounded-lg shadow ${size === "story" ? "w-[min(100%,260px)]" : "w-[min(100%,420px)]"}`} />
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={share} className="rounded-xl bg-indigo-600 py-3 font-semibold text-white">
          {t("Share to Instagram")}
        </button>
        <button type="button" onClick={download} className="rounded-xl border py-3 font-semibold text-gray-800">
          {t("Download")}
        </button>
      </div>
      {onMakeGrid && (
        <button
          type="button"
          onClick={async () => {
            try {
              const big = await render("grid", 3);
              onMakeGrid(big.toDataURL("image/jpeg", 0.92));
            } catch {
              setMsg(t("This background photo can't be used for a grid. Upload it from your device instead."));
            }
          }}
          className="mt-2 w-full rounded-xl border border-indigo-200 bg-indigo-50 py-3 font-semibold text-indigo-800 hover:bg-indigo-100"
        >
          {t("🔲 Turn this into a 9-post profile grid")}
        </button>
      )}
      {msg && <p className="mt-2 text-sm text-gray-700">{t(msg)}</p>}

      <label className="mt-4 block text-sm">
        <span className="mb-1 flex items-center justify-between font-medium text-gray-700">
          {t("Caption")}
          <button type="button" className="text-xs font-semibold text-indigo-700" onClick={() => navigator.clipboard?.writeText(captionEdit ?? caption).then(() => setMsg(t("Caption copied.")))}>
            {t("Copy")}
          </button>
        </span>
        <textarea className={input} rows={6} value={captionEdit ?? caption} onChange={(e) => setCaptionEdit(e.target.value)} />
      </label>
      <p className="mt-2 text-xs text-gray-500">
        {t("Links in Instagram posts aren't clickable, so put your booking link ({site}) in your bio. In a story, add it with the link sticker.", { site: site ?? "" })}
        {!hasPro ? " " + t("Pro removes the small \"Made with SimpleBookMe\" credit.") : ""}
      </p>
    </section>
  );
}
