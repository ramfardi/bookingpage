"use client";
import { rich, useT } from "@/components/OwnerLanguage";

import { useCallback, useEffect, useRef, useState } from "react";
import { zipStore } from "@/app/lib/zipStore";
import type { ClientLanguage } from "@/app/lib/i18n";
import { marketingContent } from "@/app/lib/i18n/text/marketingContent";

/*
 * Before & after carousel maker: two photos in, 4-10 Instagram slides out
 * (1080 x 1350). Slide 1 is the before photo, the last is the after photo,
 * and in between the after photo slides in from the left behind a slider
 * line, so swiping through the carousel feels like dragging a slider.
 * A hand-drawn "swipe" arrow on every slide but the last.
 *
 * Everything happens in the browser: photos never leave the device.
 * Used on /pet-grooming/before-after-carousel (free tool) and in the
 * editor's Marketing panel (with the site's name, logo and photo pairs).
 */

const W = 1080;
const H = 1350;
const THUMB = 1 / 3; // preview slides are drawn at a third of the size

type Side = "before" | "after";
type Fit = { zoom: number; x: number; y: number }; // x, y: -1..1 of the room to move
type Pic = { src: string; img: HTMLImageElement };

const START_FIT: Fit = { zoom: 1, x: 0, y: 0 };

/* Example photos shown until the visitor adds their own. */
export const EXAMPLE_PHOTOS = {
  before: "/images/pet/before-after/before-pomeranian.webp",
  after: "/images/pet/before-after/after-pomeranian.webp",
};
const HAND = "'Segoe Print', 'Bradley Hand', 'Marker Felt', 'Comic Sans MS', 'Chalkboard SE', cursive";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("blob:") && !src.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't open that photo."));
    img.src = src;
  });
}

/* Where a photo sits on the slide: covers it, then zoomed and moved. */
function placement(img: HTMLImageElement, fit: Fit) {
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * fit.zoom;
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  const roomX = (dw - W) / 2;
  const roomY = (dh - H) / 2;
  return { dx: (W - dw) / 2 + fit.x * roomX, dy: (H - dh) / 2 + fit.y * roomY, dw, dh, roomX, roomY };
}

function drawPhoto(ctx: CanvasRenderingContext2D, img: HTMLImageElement, fit: Fit) {
  const p = placement(img, fit);
  ctx.drawImage(img, p.dx, p.dy, p.dw, p.dh);
}

function pill(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, align: "left" | "right") {
  ctx.save();
  ctx.font = "800 34px system-ui, -apple-system, 'Segoe UI', sans-serif";
  const w = ctx.measureText(text).width + 44;
  const left = align === "left" ? x : x - w;
  ctx.fillStyle = "rgba(15, 23, 42, 0.62)";
  ctx.beginPath();
  ctx.roundRect(left, y, w, 62, 31);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(text, left + 22, y + 32);
  ctx.restore();
}

/* A casual, hand-drawn style "swipe ->" in the bottom right corner. */
function swipeArrow(ctx: CanvasRenderingContext2D, label: string) {
  const x0 = W * 0.64;
  const x1 = W * 0.9;
  const y = H * 0.875;
  const cx = (x0 + x1) / 2;
  const cy = y - 46;
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.5)";
  ctx.shadowBlur = 14;
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x0, y + 4);
  ctx.quadraticCurveTo(cx, cy, x1, y);
  ctx.stroke();
  const a = Math.atan2(y - cy, x1 - cx);
  for (const turn of [2.55, -2.55]) {
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x1 + 44 * Math.cos(a + turn), y + 44 * Math.sin(a + turn));
    ctx.stroke();
  }
  if (label) {
    ctx.font = `700 58px ${HAND}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.translate(cx - 10, cy - 22);
    ctx.rotate(-0.06);
    ctx.fillText(label, 0, 0);
  }
  ctx.restore();
}

export type Opts = {
  before: HTMLImageElement;
  after: HTMLImageElement;
  fits: Record<Side, Fit>;
  labels: boolean;
  arrow: boolean;
  arrowText: string;
    name: string;
  logo: HTMLImageElement | null;
  credit: boolean;
  beforeLabel?: string; // in the clients' language (default English)
  afterLabel?: string;
};

/* Slide i of n. f = how much of the width the after photo covers. */
export function drawSlide(ctx: CanvasRenderingContext2D, i: number, n: number, o: Opts) {
  const f = n <= 1 ? 1 : i / (n - 1);
  const split = Math.round(f * W);
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, W, H);

  drawPhoto(ctx, o.before, o.fits.before);
  if (split > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, split, H);
    ctx.clip();
    drawPhoto(ctx, o.after, o.fits.after);
    ctx.restore();
  }

  // Slider line and handle.
  if (split > 0 && split < W) {
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.4)";
    ctx.shadowBlur = 12;
    ctx.fillStyle = "#fff";
    ctx.fillRect(split - 3, 0, 6, H);
    ctx.beginPath();
    ctx.arc(split, H / 2, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#0f172a";
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(split + dir * 24, H / 2);
      ctx.lineTo(split + dir * 9, H / 2 - 13);
      ctx.lineTo(split + dir * 9, H / 2 + 13);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  if (o.labels) {
        if (split >= 230) pill(ctx, o.afterLabel ?? "AFTER", 36, 36, "left");
    if (W - split >= 230) pill(ctx, o.beforeLabel ?? "BEFORE", W - 36, 36, "right");
  }

  if (o.name.trim()) {
    ctx.save();
    ctx.font = "700 32px system-ui, -apple-system, 'Segoe UI', sans-serif";
    const text = o.name.trim().slice(0, 40);
    const logoW = o.logo ? 56 : 0;
    const w = ctx.measureText(text).width + 40 + (logoW ? logoW + 12 : 0);
    const x = 36;
    const y = H - 36 - 72;
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, 72, 36);
    ctx.fill();
    if (o.logo) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + 8 + 28, y + 36, 28, 0, Math.PI * 2);
      ctx.clip();
      const s = Math.max(56 / o.logo.naturalWidth, 56 / o.logo.naturalHeight);
      ctx.drawImage(o.logo, x + 36 - (o.logo.naturalWidth * s) / 2, y + 36 - (o.logo.naturalHeight * s) / 2, o.logo.naturalWidth * s, o.logo.naturalHeight * s);
      ctx.restore();
    }
    ctx.fillStyle = "#0f172a";
    ctx.textBaseline = "middle";
    ctx.fillText(text, x + 20 + (logoW ? logoW + 12 : 0) - (logoW ? 8 : 0), y + 37);
    ctx.restore();
  }

  const last = i === n - 1;
  if (o.arrow && !last) swipeArrow(ctx, o.arrowText.trim().slice(0, 16));
  if (o.credit && last) {
    ctx.save();
    ctx.font = "600 24px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.shadowColor = "rgba(0, 0, 0, 0.6)";
    ctx.shadowBlur = 6;
    ctx.textAlign = "right";
    ctx.fillText("Made with SimpleBookMe", W - 30, H - 30);
    ctx.restore();
  }
}

export default function BeforeAfterCarousel({
  brandName = "",
  logoUrl,
  bookingUrl,
  pairs = [],
  defaultCredit = true,
  tone = "teal",
    examples = true,
  clientLang = "en",
}: {
  clientLang?: ClientLanguage; // slide labels, arrow word and caption (the site's clients' language)
  brandName?: string;
  logoUrl?: string;
  bookingUrl?: string; // added to the caption
  pairs?: { beforeImage: string; afterImage: string }[]; // the site's own before / after photos
  defaultCredit?: boolean;
  tone?: "teal" | "indigo";
  examples?: boolean; // start with the example Pomeranian photos
}) {
  const t = useT();
  const [pics, setPics] = useState<Record<Side, Pic | null>>({ before: null, after: null });
  const [fits, setFits] = useState<Record<Side, Fit>>({ before: START_FIT, after: START_FIT });
  const [active, setActive] = useState<Side>("after");
  const [overlay, setOverlay] = useState(true);
  const [count, setCount] = useState(6);
  const [labels, setLabels] = useState(true);
  const [arrow, setArrow] = useState(true);
  const [arrowText, setArrowText] = useState(marketingContent[clientLang].swipe);
  const [name, setName] = useState(brandName);
  const [credit, setCredit] = useState(defaultCredit);
  const [logo, setLogo] = useState<HTMLImageElement | null>(null);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [caption, setCaption] = useState<string | null>(null);
  const [example, setExample] = useState<Record<Side, boolean>>({ before: false, after: false });

  const alignRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const accent = tone === "indigo" ? { btn: "bg-indigo-600 hover:bg-indigo-700", ring: "border-indigo-600 bg-indigo-50 text-indigo-800" } : { btn: "bg-teal-700 hover:bg-teal-800", ring: "border-teal-700 bg-teal-50 text-teal-900" };

  useEffect(() => {
    if (!logoUrl) return;
    loadImage(logoUrl).then(setLogo).catch(() => setLogo(null));
  }, [logoUrl]);

  async function setPhoto(side: Side, src: string, isExample = false) {
    setMsg("");
    try {
      const img = await loadImage(src);
      setPics((p) => ({ ...p, [side]: { src, img } }));
      setFits((f) => ({ ...f, [side]: START_FIT }));
      setExample((e) => ({ ...e, [side]: isExample }));
      if (!isExample) setActive(side === "before" ? "after" : "before");
    } catch (e) {
      setMsg(t(e instanceof Error ? e.message : "Couldn't open that photo."));
    }
  }

  // Show the example straight away, so visitors see what they'll get.
  useEffect(() => {
    if (!examples) return;
    void setPhoto("before", EXAMPLE_PHOTOS.before, true);
    void setPhoto("after", EXAMPLE_PHOTOS.after, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examples]);

  function onFile(side: Side, file?: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMsg(t("Please choose a photo (JPG or PNG)."));
    void setPhoto(side, URL.createObjectURL(file));
  }

  const ready = Boolean(pics.before && pics.after);
  const opts = useCallback(
    (): Opts | null =>
      pics.before && pics.after
        ? { before: pics.before.img, after: pics.after.img, fits, labels, arrow, arrowText, name, logo, credit, beforeLabel: marketingContent[clientLang].before, afterLabel: marketingContent[clientLang].after }
        : null,
    [pics, fits, labels, arrow, arrowText, name, logo, credit, clientLang]
  );

  /* Line-up view: the photo being adjusted, with the other one see-through on top. */
  useEffect(() => {
    const c = alignRef.current;
    const pic = pics[active];
    if (!c || !pic) return;
    const ctx = c.getContext("2d")!;
    ctx.setTransform(THUMB, 0, 0, THUMB, 0, 0);
    ctx.fillStyle = "#111";
    ctx.fillRect(0, 0, W, H);
    drawPhoto(ctx, pic.img, fits[active]);
    const other = pics[active === "before" ? "after" : "before"];
    if (overlay && other) {
      ctx.globalAlpha = 0.45;
      drawPhoto(ctx, other.img, fits[active === "before" ? "after" : "before"]);
      ctx.globalAlpha = 1;
    }
    // Rule-of-thirds guides help line up eyes and nose.
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 3;
    for (const t of [1 / 3, 2 / 3]) {
      ctx.beginPath();
      ctx.moveTo(W * t, 0);
      ctx.lineTo(W * t, H);
      ctx.moveTo(0, H * t);
      ctx.lineTo(W, H * t);
      ctx.stroke();
    }
  }, [pics, fits, active, overlay]);

  /* Preview slides (small), redrawn shortly after each change. */
  useEffect(() => {
    const o = opts();
    if (!o) return setThumbs([]);
    const timer = setTimeout(() => {
      const c = document.createElement("canvas");
      c.width = W * THUMB;
      c.height = H * THUMB;
      const ctx = c.getContext("2d")!;
      ctx.setTransform(THUMB, 0, 0, THUMB, 0, 0);
      const out: string[] = [];
      try {
        for (let i = 0; i < count; i++) {
          drawSlide(ctx, i, count, o);
          out.push(c.toDataURL("image/jpeg", 0.75));
        }
        setThumbs(out);
      } catch {
        setMsg(t("These photos can't be used from here. Save them to your device and upload them instead."));
      }
    }, 120);
    return () => clearTimeout(timer);
  }, [opts, count]);

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY };
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const pic = pics[active];
    if (!drag.current || !pic) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const scale = W / rect.width; // screen px -> slide px
    const dx = (e.clientX - drag.current.x) * scale;
    const dy = (e.clientY - drag.current.y) * scale;
    drag.current = { x: e.clientX, y: e.clientY };
    setFits((f) => {
      const cur = f[active];
      const p = placement(pic.img, cur);
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      return { ...f, [active]: { ...cur, x: p.roomX ? clamp(cur.x + dx / p.roomX) : 0, y: p.roomY ? clamp(cur.y + dy / p.roomY) : 0 } };
    });
  }
  const onPointerUp = () => {
    drag.current = null;
  };

  async function renderFiles(): Promise<File[] | null> {
    const o = opts();
    if (!o) return null;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d")!;
    const files: File[] = [];
    try {
      for (let i = 0; i < count; i++) {
        drawSlide(ctx, i, count, o);
        const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.92));
        if (!blob) throw new Error("no blob");
        files.push(new File([blob], `before-after-${i + 1}.jpg`, { type: "image/jpeg" }));
      }
      return files;
    } catch {
      setMsg(t("These photos can't be saved from here. Save them to your device and upload them instead."));
      return null;
    }
  }

  async function downloadZip(files?: File[] | null) {
    const list = files ?? (await renderFiles());
    if (!list) return;
    const zip = zipStore(await Promise.all(list.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) }))));
    const url = URL.createObjectURL(zip);
    const a = document.createElement("a");
    a.href = url;
    a.download = "before-after-carousel.zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  async function saveAll() {
    setBusy(true);
    setMsg("");
    try {
      const files = await renderFiles();
      if (!files) return;
      const text = caption ?? defaultCaption;
      if (navigator.canShare?.({ files })) {
        try {
          await navigator.clipboard?.writeText(text).catch(() => {});
          await navigator.share({ files, text });
          setMsg(t("Done! In Instagram, start a post and pick the {n} photos in order, 1 to {n}. The caption is copied: just paste it.", { n: files.length }));
        } catch {
          /* closed the share sheet */
        }
      } else {
        await downloadZip(files);
        setMsg(t("Downloaded a .zip with {n} slides. Post them in order, 1 to {n}.", { n: files.length }));
      }
    } finally {
      setBusy(false);
    }
  }

  async function downloadOne(i: number) {
    const o = opts();
    if (!o) return;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    drawSlide(c.getContext("2d")!, i, count, o);
    c.toBlob(
      (blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `before-after-${i + 1}.jpg`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      },
      "image/jpeg",
      0.92
    );
  }

  const defaultCaption = marketingContent[clientLang].carouselCaption(name.trim(), bookingUrl);

  const fit = fits[active];
  const box = "rounded-2xl border border-slate-200 bg-white p-4";
  const chip = (on: boolean) => `rounded-xl border px-3 py-2 text-sm font-semibold ${on ? accent.ring : "border-slate-200 bg-white text-slate-700"}`;

  return (
    <div className="flex flex-col gap-5 text-[15px] text-slate-800">
      {/* 1. Photos */}
      <div className={box}>
        <p className="mb-3 font-semibold text-slate-900">{t("1. Your photos")}</p>
        {(example.before || example.after) && (
          <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {rich(t("👀 These are example photos. Tap **Before** or **After** to use your own."))}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          {(["before", "after"] as Side[]).map((side) => (
            <label
              key={side}
              className="relative flex aspect-[4/5] cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-center hover:border-slate-400"
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                onFile(side, e.dataTransfer.files?.[0]);
              }}
            >
              {pics[side] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={pics[side]!.src} alt={side} className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <span className="px-3 text-sm text-slate-500">
                  <span className="block text-3xl">{side === "before" ? "🐕" : "✨"}</span>
                  <span className="mt-1 block font-semibold capitalize text-slate-800">{t(side === "before" ? "Before photo" : "After photo")}</span>
                  {t("Tap to choose")}
                </span>
              )}
              {pics[side] && (
                <span className="absolute bottom-2 left-2 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold uppercase text-slate-800">
                  {t(side === "before" ? (example[side] ? "Before · example · use yours" : "Before · change") : example[side] ? "After · example · use yours" : "After · change")}
                </span>
              )}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(side, e.target.files?.[0])} />
            </label>
          ))}
        </div>
        {pairs.length > 0 && (
          <div className="mt-3">
            <p className="mb-2 text-sm text-slate-600">{t("Or use a pair from your website:")}</p>
            <div className="flex flex-wrap gap-2">
              {pairs.slice(0, 6).map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    void setPhoto("before", p.beforeImage);
                    void setPhoto("after", p.afterImage);
                  }}
                  className="flex overflow-hidden rounded-lg border border-slate-200 hover:border-slate-400"
                  title={t("Use this before and after")}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.beforeImage} alt="" className="h-14 w-11 object-cover" />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.afterImage} alt="" className="h-14 w-11 object-cover" />
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="mt-3 text-xs text-slate-500">{t("🔒 Your photos stay on your device. Nothing is uploaded.")}</p>
      </div>

      {/* 2. Line them up */}
      {ready && (
        <div className={box}>
          <p className="font-semibold text-slate-900">{t("2. Line them up")}</p>
          <p className="mb-3 text-sm text-slate-600">
            {t("For the slider effect, the pet should sit in the same spot in both photos. Drag the photo and zoom until the eyes and nose match the see-through one on top.")}
          </p>
          <div className="flex flex-col gap-4 sm:flex-row">
            <canvas
              ref={alignRef}
              width={W * THUMB}
              height={H * THUMB}
              className="w-full max-w-[280px] touch-none self-center rounded-xl sm:self-start"
              style={{ cursor: "grab", aspectRatio: "4 / 5" }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              aria-label={t("Drag to move the photo")}
            />
            <div className="flex flex-1 flex-col gap-3">
              <div className="flex gap-2">
                {(["before", "after"] as Side[]).map((s) => (
                  <button key={s} type="button" onClick={() => setActive(s)} className={chip(active === s)}>
                    {t(s === "before" ? "Adjust before" : "Adjust after")}
                  </button>
                ))}
              </div>
              <label className="block text-sm">
                                {t("Zoom")}

                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.01}
                  value={fit.zoom}
                  onChange={(e) => setFits((f) => ({ ...f, [active]: { ...f[active], zoom: Number(e.target.value) } }))}
                  className="w-full"
                />
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={overlay} onChange={(e) => setOverlay(e.target.checked)} />
                {t("Show the other photo see-through")}
              </label>
              <button type="button" onClick={() => setFits((f) => ({ ...f, [active]: START_FIT }))} className="w-fit text-sm font-semibold text-slate-600 underline">
                {t("Reset this photo")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. Style */}
      {ready && (
        <div className={box}>
          <p className="mb-3 font-semibold text-slate-900">{t("3. Style")}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              {t("Number of slides:")} <strong>{count}</strong>
              <input type="range" min={4} max={10} value={count} onChange={(e) => setCount(Number(e.target.value))} className="w-full" />
              <span className="text-xs text-slate-500">{t("6 feels smooth; Instagram allows up to 20.")}</span>
            </label>
            <label className="block text-sm">
              {t("Business name (optional)")}
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder={t("e.g. Seawall Suds")} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={arrow} onChange={(e) => setArrow(e.target.checked)} />
              {t("Hand-drawn arrow, saying")}
              <input value={arrowText} onChange={(e) => setArrowText(e.target.value)} maxLength={16} disabled={!arrow} className="w-28 rounded-lg border border-slate-300 px-2 py-1 disabled:opacity-50" />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={labels} onChange={(e) => setLabels(e.target.checked)} />
              {t("“Before” and “After” labels")}
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={credit} onChange={(e) => setCredit(e.target.checked)} />
              {t("Small “Made with SimpleBookMe” on the last slide")}
            </label>
          </div>
        </div>
      )}

      {/* 4. Preview and save */}
      {ready && thumbs.length > 0 && (
        <div className={box}>
          <p className="font-semibold text-slate-900">{t("4. Swipe to preview")}</p>
          <p className="mb-3 text-sm text-slate-600">{t("This is how it feels on Instagram. Tap a slide to download just that one.")}</p>
          <div className="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 pb-2">
            {thumbs.map((src, i) => (
              <button key={i} type="button" onClick={() => downloadOne(i)} className="relative w-[70%] max-w-[300px] shrink-0 snap-center" title={t("Download slide {n}", { n: i + 1 })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt={t("Slide {n}", { n: i + 1 })} className="aspect-[4/5] w-full rounded-xl object-cover" />
                <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-xs font-bold text-white">
                  {i + 1}/{thumbs.length}
                </span>
              </button>
            ))}
          </div>

          <label className="mt-4 block text-sm font-medium">
            {t("Caption")}
            <textarea
              value={caption ?? defaultCaption}
              onChange={(e) => setCaption(e.target.value)}
              rows={5}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
            />
          </label>

          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={saveAll} disabled={busy} className={`rounded-xl py-3 font-semibold text-white disabled:opacity-60 ${accent.btn}`}>
              {busy ? t("Making your slides…") : t("Save all {n} slides", { n: count })}
            </button>
            <button type="button" onClick={() => downloadZip()} disabled={busy} className="rounded-xl border border-slate-300 bg-white py-3 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60">
              {t("Download .zip")}
            </button>
          </div>
        </div>
      )}

      {msg && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{msg}</p>}
    </div>
  );
}
