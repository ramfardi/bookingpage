"use client";

import { useEffect } from "react";
import type { CustomerConfig } from "@/app/lib/customerConfig";
import MarketingStudio from "./MarketingStudio";

/*
 * Editor toolbar → Marketing (pet grooming, every plan): full-screen panel,
 * like Clients and Upcoming, with the Instagram post maker.
 */
export default function MarketingPanel({
  siteId,
  customer,
  hasPro,
  onClose,
}: {
  siteId: string;
  customer: CustomerConfig;
  hasPro: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[10000] flex flex-col bg-gray-50" role="dialog" aria-modal="true" aria-label="Marketing">
      <header className="flex items-center justify-between border-b bg-white px-5 py-3">
        <h2 className="text-lg font-semibold">📣 Marketing</h2>
        <button type="button" onClick={onClose} className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50">
          Close
        </button>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="mx-auto max-w-2xl">
          <MarketingStudio siteId={siteId} customer={customer} hasPro={hasPro} />
          <p className="text-center text-xs text-gray-500">
            Open spots come from your saved schedule and bookings. Changed your hours? Save first, then tap Refresh.
          </p>
        </div>
      </div>
    </div>
  );
}
