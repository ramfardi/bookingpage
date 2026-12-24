import type { Metadata } from "next";
import Link from "next/link";

import JsonLd from "@/components/JsonLd";
import InstagramSplitter from "@/components/tools/InstagramSplitter";

/*
 * /tools/instagram-grid-maker: free Instagram profile grid (3 x 1 to 3 x 3,
 * 3:4 tiles) and seamless carousel (panorama) maker. For any small business;
 * linked from /tools, the pet grooming tools and the editor's Marketing panel.
 */

const PAGE_URL = "https://simplebookme.com/tools/instagram-grid-maker";
const TITLE = "Free Instagram Grid Maker & Seamless Carousel | SimpleBookMe";
const DESCRIPTION =
  "Split a picture into 3, 6 or 9 posts that form one big image on your Instagram profile (new 3:4 grid), or into a seamless swipe carousel. Free, no sign-up.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PAGE_URL, siteName: "SimpleBookMe", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

const FAQ = [
  {
    q: "What size should Instagram grid pieces be now?",
    a: "Since 2025 the Instagram profile grid shows tall 3:4 tiles, so each piece should be 1080 x 1440 pixels. A 3 x 3 grid is then one 3240 x 4320 picture. Older square grids get cropped on today's profiles; this tool still offers square tiles if you want them.",
  },
  {
    q: "In what order do I post the pieces?",
    a: "Backwards: Instagram shows your newest post top-left, so the bottom-right piece goes first. The pieces are numbered 1st, 2nd, 3rd... in the order to post them.",
  },
  {
    q: "Why did my grid turn into one carousel?",
    a: "Selecting several photos in one post makes a carousel. For a profile grid, each piece has to be its own post. For a seamless carousel, that's exactly what you want: one post with all the slides in order.",
  },
  {
    q: "Will the picture stay together?",
    a: "Each new post moves everything along by one, so the picture stays together if you post three at a time afterwards (a full row). Pinned posts appear above it.",
  },
  {
    q: "Are my pictures uploaded?",
    a: "No. The pieces are cut in your browser, on your device. Nothing is sent to us.",
  },
];

export default function Page() {
  return (
    <main className="min-h-screen bg-slate-50 px-6 pb-20 pt-24 text-slate-900">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "Instagram grid maker",
          url: PAGE_URL,
          applicationCategory: "DesignApplication",
          operatingSystem: "Web",
          isAccessibleForFree: true,
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }}
      />

      <div className="mx-auto max-w-3xl">
        <Link href="/tools" className="text-sm font-semibold text-indigo-600 hover:underline">
          ← Free tools
        </Link>
        <p className="mt-6 text-sm font-semibold uppercase tracking-widest text-indigo-600">Free tool · no sign-up</p>
        <h1 className="mt-2 text-4xl font-extrabold leading-tight tracking-tight md:text-5xl">Instagram grid maker</h1>
        <p className="mt-4 text-lg text-slate-700">
          Turn one picture into 3, 6 or 9 posts that come together as a big image on your profile, sized for Instagram&apos;s new 3:4
          grid. Or split a wide photo into a seamless carousel people swipe through. Your picture never leaves your device.
        </p>

        <div className="mt-8">
          <InstagramSplitter exampleSrc="/images/pet/before-after/after-pomeranian.webp" />
        </div>

        <section className="mt-14 space-y-4 text-slate-700">
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">When a profile grid works best</h2>
          <p>
            A grid is a one-off moment: a grand opening, a new location or van, a big sale or a holiday announcement. Visitors who open your
            profile see one bold picture instead of nine small ones. Keep the main message in the middle pieces, big enough to read on a
            phone, and away from the thin lines between posts.
          </p>
          <h2 className="pt-4 text-2xl font-bold tracking-tight text-slate-900">Seamless carousels for everyday posts</h2>
          <p>
            A seamless carousel keeps people swiping: a wide shot of your salon, a before-and-after spread or a team photo, continuing from
            slide to slide. It&apos;s a single post, so it doesn&apos;t disturb your grid.
          </p>
        </section>

        <section className="mt-12">
          <h2 className="text-2xl font-bold tracking-tight">Questions</h2>
          <div className="mt-4 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {FAQ.map((f) => (
              <details key={f.q} className="group p-5">
                <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:hidden">
                  <span className="mr-2 inline-block text-indigo-600 transition group-open:rotate-90">›</span>
                  {f.q}
                </summary>
                <p className="mt-2 text-slate-700">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-3xl bg-indigo-600 p-8 text-white">
          <h2 className="text-2xl font-bold tracking-tight">Turn followers into bookings</h2>
          <p className="mt-2 text-indigo-100">
            SimpleBookMe gives you a free booking website to put in your bio, so people who like your posts can book you in a few taps.
          </p>
          <Link href="/setup" className="mt-5 inline-block rounded-xl bg-white px-6 py-3 font-semibold text-indigo-700 hover:bg-indigo-50">
            Create your free booking page
          </Link>
        </section>
      </div>
    </main>
  );
}
