"use client";

import { useEffect, useRef, useState } from "react";

/*
 * A screenshot on a feature page. Until the file is added to
 * public/images/pet/features/, a placeholder shows instead of a broken image.
 */
export default function FeatureShot({ file, alt, priority = false }: { file: string; alt: string; priority?: boolean }) {
  const [missing, setMissing] = useState(false);
  const ref = useRef<HTMLImageElement | null>(null);
  // The image may have failed before the page became interactive.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setMissing(true);
  }, []);

  if (missing) {
    return (
      <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-slate-300 bg-white p-6 text-center">
        <span className="text-4xl" aria-hidden="true">
          🐾
        </span>
        <p className="font-semibold text-slate-700">{alt}</p>
        <p className="text-xs text-slate-400">Screenshot coming soon</p>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={ref}
      src={`/images/pet/features/${file}`}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      onError={() => setMissing(true)}
      className="w-full rounded-3xl border border-slate-200 bg-white object-cover shadow-xl shadow-slate-200/60"
    />
  );
}
