"use client";
import { rich, useT } from "@/components/OwnerLanguage";

import { useCallback, useEffect, useRef, useState } from "react";
import { zipStore } from "@/app/lib/zipStore";

/*
 * Instagram splitter: one picture in, several posts out.
 *
 * - Profile grid: 3 x 1, 3 x 2 or 3 x 3 posts that join into one big
 *   picture on the profile. Instagram's grid shows 3:4 tiles (since 2025),
 *   so tiles are 1080 x 1440 (or classic squares). The newest post sits
 *   top-left, so tiles are numbered in posting order: bottom-right first.
 * - Seamless carousel: 2-5 slides of one post that join up as you swipe.
 *
 * Everything runs in the browser. Used on /tools/instagram-grid-maker and
 * in the editor's Marketing panel (fed with a sale post from the post maker).
 */

type Mode = "grid" | "carousel";
type Fit = { zoom: number; x: number; y: number };

const START: Fit = { zoom: 1, x: 0, y: 0 };
const COLS = 3;

const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? "st" : n % 10 === 2 && n !== 12 ? "nd" : n % 10 === 3 && n !== 13 ? "rd" : "th"}`;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!src.startsWith("blob:") && !src.startsWith("data:")) img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't open that picture."));
    img.src = src;
  });
}

/* The layout for the current settings: tile size and how many across / down. */
function layout(mode: Mode, rows: number, tall: boolean, slides: number, portrait: boolean) {
  if (mode === "grid") {
    const tileW = 1080;
    const tileH = tall ? 1440 : 1080;
    return { cols: COLS, rows, tileW, tileH, W: tileW * COLS, H: tileH * rows };
  }
  const tileW = 1080;
  const tileH = portrait ? 1350 : 1080;
  return { cols: slides, rows: 1, tileW, tileH, W: tileW * slides, H: tileH };
}

function placement(img: HTMLImageElement, fit: Fit, W: number, H: number) {
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight) * fit.zoom;
  const dw = img.naturalWidth * s;
  const dh = img.naturalHeight * s;
  const roomX = (dw - W) / 2;
  const roomY = (dh - H) / 2;
  return { dx: (W - dw) / 2 + fit.x * roomX, dy: (H - dh) / 2 + fit.y * roomY, dw, dh, roomX, roomY };
}

/* Posting order for a grid tile: the bottom-right one is posted first. */
const postOrder = (r: number, c: number, rows: number) => rows * COLS - (r * COLS + c);

export default function InstagramSplitter({
  initialSrc,
  exampleSrc,
  startMode = "grid",
  tone = "indigo",
}: {
  initialSrc?: string; // e.g. a sale post from the post maker
  exampleSrc?: string; // shown until the visitor chooses their own picture
  startMode?: Mode;
  tone?: "indigo" | "teal";
}) {
  const t = useT();
  const [mode, setMode] = useState<Mode>(startMode);
  const [pic, setPic] = useState<{ src: string; img: HTMLImageElement } | null>(null);
  const [fit, setFit] = useState<Fit>(START);
  const [rows, setRows] = useState(3);
  const [tall, setTall] = useState(true);
  const [slides, setSlides] = useState(3);
  const [portrait, setPortrait] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [isExample, setIsExample] = useState(false);
  const previewRef = useRef<HTMLCanvasElement>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const L = layout(mode, rows, tall, slides, portrait);
  const total = L.cols * L.rows;
  const accent =
    tone === "teal"
      ? { btn: "bg-teal-700 hover:bg-teal-800", on: "border-teal-700 bg-teal-50 text-teal-900" }
      : { btn: "bg-indigo-600 hover:bg-indigo-700", on: "border-indigo-600 bg-indigo-50 text-indigo-800" };

  const loadPicture = useCallback(async (src: string, example = false) => {
    setMsg("");
    try {
      setPic({ src, img: await loadImage(src) });
      setFit(START);
      setIsExample(example);
    } catch (e) {
      setMsg(t(e instanceof Error ? e.message : "Couldn't open that picture."));
    }
  }, []);

  useEffect(() => {
    if (initialSrc) void loadPicture(initialSrc);
    else if (exampleSrc) void loadPicture(exampleSrc, true);
  }, [initialSrc, exampleSrc, loadPicture]);

  function onFile(file?: File | null) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return setMsg(t("Please choose a picture (JPG or PNG)."));
    void loadPicture(URL.createObjectURL(file));
  }

  /* Preview: the whole picture with the cut lines and each piece's number. */
  useEffect(() => {
    const c = previewRef.current;
    if (!c || !pic) return;
    const scale = Math.min(1, 900 / L.W, 900 / L.H);
    c.width = Math.round(L.W * scale);
    c.height = Math.round(L.H * scale);
    const ctx = c.getContext("2d")!;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(0, 0, L.W, L.H);
    const p = placement(pic.img, fit, L.W, L.H);
    ctx.drawImage(pic.img, p.dx, p.dy, p.dw, p.dh);
    ctx.fillStyle = "#fff";
    for (let i = 1; i < L.cols; i++) ctx.fillRect(i * L.tileW - 6, 0, 12, L.H);
    for (let i = 1; i < L.rows; i++) ctx.fillRect(0, i * L.tileH - 6, L.W, 12);
    ctx.font = "800 90px system-ui, -apple-system, 'Segoe UI', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let r = 0; r < L.rows; r++)
      for (let col = 0; col < L.cols; col++) {
        const label = mode === "grid" ? ordinal(postOrder(r, col, L.rows)) : String(col + 1);
        const x = col * L.tileW + L.tileW / 2;
        const y = r * L.tileH + L.tileH / 2;
        ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
        ctx.beginPath();
        ctx.arc(x, y, 110, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillText(label, x, y + 4);
      }
  }, [pic, fit, mode, L.W, L.H, L.cols, L.rows, L.tileW, L.tileH]);

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY };
  }
  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag.current || !pic) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const k = L.W / rect.width;
    const dx = (e.clientX - drag.current.x) * k;
    const dy = (e.clientY - drag.current.y) * k;
    drag.current = { x: e.clientX, y: e.clientY };
    setFit((f) => {
      const p = placement(pic.img, f, L.W, L.H);
      const clamp = (v: number) => Math.max(-1, Math.min(1, v));
      return { ...f, x: p.roomX ? clamp(f.x + dx / p.roomX) : 0, y: p.roomY ? clamp(f.y + dy / p.roomY) : 0 };
    });
  }
  const onPointerUp = () => {
    drag.current = null;
  };

  /* Each piece at full size, in posting order. */
  async function renderFiles(): Promise<File[] | null> {
    if (!pic) return null;
    const c = document.createElement("canvas");
    c.width = L.tileW;
    c.height = L.tileH;
    const ctx = c.getContext("2d")!;
    const p = placement(pic.img, fit, L.W, L.H);
    const pieces: { order: number; file: File }[] = [];
    try {
      for (let r = 0; r < L.rows; r++)
        for (let col = 0; col < L.cols; col++) {
          ctx.setTransform(1, 0, 0, 1, -col * L.tileW, -r * L.tileH);
          ctx.fillStyle = "#fff";
          ctx.fillRect(col * L.tileW, r * L.tileH, L.tileW, L.tileH);
          ctx.drawImage(pic.img, p.dx, p.dy, p.dw, p.dh);
          const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.92));
          if (!blob) throw new Error("no blob");
          const order = mode === "grid" ? postOrder(r, col, L.rows) : col + 1;
          const name = mode === "grid" ? `${String(order).padStart(2, "0")}-post-${ordinal(order)}.jpg` : `slide-${order}.jpg`;
          pieces.push({ order, file: new File([blob], name, { type: "image/jpeg" }) });
        }
      return pieces.sort((a, b) => a.order - b.order).map((x) => x.file);
    } catch {
      setMsg(t("This picture can't be saved from here. Save it to your device and upload it instead."));
      return null;
    }
  }

  async function downloadZip(list?: File[] | null) {
    const files = list ?? (await renderFiles());
    if (!files) return;
    const zip = zipStore(await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) }))));
    const url = URL.createObjectURL(zip);
    const a = document.createElement("a");
    a.href = url;
    a.download = mode === "grid" ? "instagram-profile-grid.zip" : "instagram-carousel.zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  async function saveAll() {
    setBusy(true);
    setMsg("");
    try {
      const files = await renderFiles();
      if (!files) return;
      if (navigator.canShare?.({ files })) {
        try {
          await navigator.share({ files });
          setMsg(
            mode === "grid"
              ? t("Saved! Now post them one at a time as separate posts: 1st, then 2nd, all the way to the last ({n}).", { n: files.length }) : t("Saved! Make one post, tap Select multiple and pick slides 1 to {n} in order.", { n: files.length })
          );
        } catch {
          /* closed the share sheet */
        }
      } else {
        await downloadZip(files);
        setMsg(t("Downloaded a .zip with {n} pictures, named in the order to post them.", { n: files.length }));
      }
    } finally {
      setBusy(false);
    }
  }

  const box = "rounded-2xl border border-slate-200 bg-white p-4";
  const chip = (on: boolean) => `rounded-xl border px-3 py-2 text-sm font-semibold ${on ? accent.on : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`;

  return (
    <div className="flex flex-col gap-5 text-[15px] text-slate-800">
      {/* Mode */}
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setMode("grid")} className={chip(mode === "grid")}>
                    {t("🔲 Profile grid")}

          <span className="block text-xs font-normal opacity-80">{t("One big picture across your profile")}</span>
        </button>
        <button type="button" onClick={() => setMode("carousel")} className={chip(mode === "carousel")}>
                    {t("↔️ Seamless carousel")}

          <span className="block text-xs font-normal opacity-80">{t("One wide picture you swipe through")}</span>
        </button>
      </div>

      {/* Picture */}
      <div className={box}>
        <p className="mb-3 font-semibold text-slate-900">{t("1. Your picture")}</p>
        {isExample && (
          <p className="mb-3 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {t("👀 This is an example picture. Choose your own below to replace it.")}
          </p>
        )}
        <label
          className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center text-sm hover:border-slate-400"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            onFile(e.dataTransfer.files?.[0]);
          }}
        >
          <span className="text-2xl">🖼️</span>
          <span>
            <span className="font-semibold text-slate-900">{pic && !isExample ? t("Choose another picture") : t("Choose your picture")}</span>
            <span className="block text-slate-500">{t("or drop it here. It stays on your device.")}</span>
          </span>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      </div>

      {pic && (
        <div className={box}>
          <p className="mb-3 font-semibold text-slate-900">{t("2. Size and position")}</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {mode === "grid" ? (
              <>
                {[1, 2, 3].map((n) => (
                  <button key={n} type="button" onClick={() => setRows(n)} className={chip(rows === n)}>
                    3 × {n} ({t("{n} posts", { n: n * 3 })})
                  </button>
                ))}
                <button type="button" onClick={() => setTall(!tall)} className={chip(false)} title={t("Instagram's profile grid uses tall 3:4 tiles")}>
                  {tall ? t("Tiles: tall 3:4 (current Instagram)") : t("Tiles: square (classic)")} ⇄
                </button>
              </>
            ) : (
              <>
                {[2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" onClick={() => setSlides(n)} className={chip(slides === n)}>
                    {t("{n} slides", { n })}

                  </button>
                ))}
                <button type="button" onClick={() => setPortrait(!portrait)} className={chip(false)}>
                  {portrait ? t("Slides: portrait 4:5") : t("Slides: square")} ⇄
                </button>
              </>
            )}
          </div>

          <canvas
            ref={previewRef}
            className="mx-auto block h-auto max-h-[70vh] w-full max-w-full touch-none rounded-xl object-contain"
            style={{ cursor: "grab", aspectRatio: `${L.W} / ${L.H}` }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            aria-label={t("Drag to move the picture")}
          />
          <label className="mt-3 block text-sm">
                        {t("Zoom")}

            <input type="range" min={1} max={3} step={0.01} value={fit.zoom} onChange={(e) => setFit((f) => ({ ...f, zoom: Number(e.target.value) }))} className="w-full" />
          </label>
          <p className="text-xs text-slate-500">
            {t(mode === "grid" ? "Drag the picture to choose what shows. Keep faces and text away from the white lines: each piece is a separate post." : "Drag the picture to choose what shows. Keep faces and text away from the white lines.")}
          </p>
        </div>
      )}

      {pic && (
        <div className={box}>
          <p className="mb-2 font-semibold text-slate-900">{t("3. Save and post")}</p>
          {mode === "grid" ? (
            <ol className="mb-3 list-decimal space-y-1 pl-5 text-sm text-slate-700">
              <li>
                {rich(t("Save all {n} pictures. They're numbered in the order to post them (**1st** is the bottom-right piece).", { n: total }))}
              </li>
              <li>
                {rich(t("Post them as **{n} separate posts**, one after another: 1st, 2nd, 3rd… Don't pick several at once, or Instagram makes one carousel.", { n: total }))}
              </li>
              <li>{t("Open your profile: the picture comes together as the last piece goes up.")}</li>
            </ol>
          ) : (
            <ol className="mb-3 list-decimal space-y-1 pl-5 text-sm text-slate-700">
              <li>{t("Save all {n} slides.", { n: total })}</li>
              <li>
                {rich(t("Make **one post**, tap **Select multiple** and pick slides 1 to {n} in order.", { n: total }))}
              </li>
              <li>{t("As people swipe, the picture carries on from one slide to the next.")}</li>
            </ol>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <button type="button" onClick={saveAll} disabled={busy} className={`rounded-xl py-3 font-semibold text-white disabled:opacity-60 ${accent.btn}`}>
              {busy ? t("Cutting your picture…") : t("Save all {n} pictures", { n: total })}
            </button>
            <button type="button" onClick={() => downloadZip()} disabled={busy} className="rounded-xl border border-slate-300 bg-white py-3 font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60">
              {t("Download .zip")}
            </button>
          </div>
          {mode === "grid" && (
            <p className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
              {t("Good to know: each new post moves everything one place, so the picture only stays together if you post in threes (a full row) afterwards. Pinned posts sit above it. Posting {n} times in a row also fills followers' feeds, so a 3 × 1 or 3 × 2 is often enough.", { n: total })}
            </p>
          )}
        </div>
      )}

      {msg && <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{msg}</p>}
    </div>
  );
}
