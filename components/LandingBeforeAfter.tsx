"use client";

import { useCallback, useEffect, useRef } from "react";

/*
 * Before/after comparison slider (homepage and industry landing pages).
 *
 * Smoothness:
 * - Dragging writes one CSS variable once per animation frame instead
 *   of re-rendering React on every move.
 * - The "before" photo is cut with clip-path, so it never resizes or
 *   re-crops while dragging (the old width-based version made it shift).
 * - Pointer events with capture: works with mouse, touch and pen, keeps
 *   tracking outside the box, and vertical page scroll still works on
 *   phones (touch-action: pan-y).
 * - Keyboard: arrow keys, Home/End.
 * - Optional one-time "peek" animation hints that it can be dragged
 *   (skipped for prefers-reduced-motion).
 */

const clamp = (n: number) => Math.min(100, Math.max(0, n));

export default function LandingBeforeAfter({
  beforeImage,
  afterImage,
  beforeAlt = "Before: example portfolio photo",
  afterAlt = "After: example portfolio photo",
  aspectClass = "aspect-[4/5]",
  priority = false,
  hint = false,
  initial = 50,
  beforeLabel = "Before",
  afterLabel = "After",
}: {
  beforeLabel?: string; // the badges, in the page's language
  afterLabel?: string;
  beforeImage: string;
  afterImage: string;
  beforeAlt?: string;
  afterAlt?: string;
  aspectClass?: string;
  priority?: boolean; // above the fold: load eagerly
  hint?: boolean; // play a short peek animation once
  initial?: number;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const position = useRef(initial);
  const frame = useRef<number | null>(null);
  const dragging = useRef(false);
  const touched = useRef(false);

  const paint = useCallback((next: number) => {
    position.current = clamp(next);
    if (frame.current !== null) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      const value = position.current;
      boxRef.current?.style.setProperty("--pos", `${value}%`);
      handleRef.current?.setAttribute("aria-valuenow", String(Math.round(value)));
    });
  }, []);

  const fromPointer = useCallback(
    (clientX: number) => {
      const box = boxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      paint(((clientX - rect.left) / rect.width) * 100);
    },
    [paint]
  );

  /* One-time peek: 50 -> 30 -> 70 -> 50, cancelled by any interaction. */
  useEffect(() => {
    if (!hint) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let start = 0;
    const duration = 1800;
    const delay = window.setTimeout(() => {
      const step = (t: number) => {
        if (touched.current) return;
        if (!start) start = t;
        const p = Math.min(1, (t - start) / duration);
        // Smooth back-and-forth around the start position.
        paint(initial - 20 * Math.sin(p * Math.PI * 2) * (1 - p * 0.3));
        if (p < 1) raf = requestAnimationFrame(step);
        else paint(initial);
      };
      raf = requestAnimationFrame(step);
    }, 700);

    return () => {
      window.clearTimeout(delay);
      cancelAnimationFrame(raf);
    };
  }, [hint, initial, paint]);

  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current);
    },
    []
  );

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    touched.current = true;
    dragging.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    boxRef.current?.setAttribute("data-dragging", "");
    fromPointer(e.clientX);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (dragging.current) fromPointer(e.clientX);
  }

  function endDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    dragging.current = false;
    boxRef.current?.removeAttribute("data-dragging");
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? 10 : 2;
    const keys: Record<string, number> = {
      ArrowLeft: position.current - step,
      ArrowDown: position.current - step,
      ArrowRight: position.current + step,
      ArrowUp: position.current + step,
      Home: 0,
      End: 100,
    };
    if (e.key in keys) {
      e.preventDefault();
      touched.current = true;
      paint(keys[e.key]);
    }
  }

  return (
    // A physical drag slider: left to right on Arabic pages too.
    <div
      dir="ltr"
      ref={boxRef}
      className={`group relative w-full ${aspectClass} cursor-ew-resize select-none overflow-hidden rounded-3xl shadow-xl`}
      style={{ ["--pos" as string]: `${initial}%`, touchAction: "pan-y" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
    >
      {/* AFTER (full) */}
      <img
        src={afterImage}
        alt={afterAlt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
      />

      {/* BEFORE (same size, clipped to the left of the handle) */}
      <img
        src={beforeImage}
        alt={beforeAlt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        style={{
          clipPath: "inset(0 calc(100% - var(--pos)) 0 0)",
          willChange: "clip-path",
        }}
      />

      <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-black/60 px-4 py-2 text-sm font-semibold text-white backdrop-blur">
        {beforeLabel}
      </span>
      <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-black/60 px-4 py-2 text-sm font-semibold text-white backdrop-blur">
        {afterLabel}
      </span>

      {/* HANDLE */}
      <div
        ref={handleRef}
        role="slider"
        tabIndex={0}
        aria-label="Drag to compare before and after"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={initial}
        onKeyDown={onKeyDown}
        className="absolute inset-y-0 w-0 cursor-ew-resize outline-none"
        style={{ left: "var(--pos)" }}
      >
        <div className="pointer-events-none absolute inset-y-0 -ml-[1.5px] w-[3px] bg-white shadow-[0_0_8px_rgba(0,0,0,0.35)]" />
        <div className="absolute left-0 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-gray-800 shadow-xl transition-transform duration-150 group-data-[dragging]:scale-110 group-focus-within:ring-4 group-focus-within:ring-white/60">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </div>
    </div>
  );
}
