import type { Metadata } from "next";
import { Suspense } from "react";
import PetProfileClient from "./PetProfileClient";

/* Shared pet profile, opened from booking emails (?t=signed link). Private: never indexed. */
export const metadata: Metadata = {
  title: "Pet profile",
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <PetProfileClient />
    </Suspense>
  );
}
