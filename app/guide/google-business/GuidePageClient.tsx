"use client";

import type { ReactNode } from "react";
import {
  useHostConfig,
  type HostConfigProps,
} from "@/app/lib/useHostConfig";

/*
 * Picks what to show: the guide (children, rendered on the server)
 * on simplebookme.com, or a short notice on a customer subdomain.
 */
export default function GoogleBusinessGuidePage({
  children,
  ...props
}: HostConfigProps & { children: ReactNode }) {
  const { mode } = useHostConfig(props);

  if (mode === "sales") return <>{children}</>;

  return (
    <main className="min-h-screen px-6 py-24 text-center">
      <h1 className="text-3xl font-bold">
        Add Your Business to Google Maps
      </h1>
      <p className="mt-4 text-gray-500">
        This guide is only visible on the main website.
      </p>
    </main>
  );
}
