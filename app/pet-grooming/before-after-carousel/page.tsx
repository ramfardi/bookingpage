import type { Metadata } from "next";

import BeforeAfterCarousel from "@/components/pet/tools/BeforeAfterCarousel";
import ToolPage from "@/components/pet/tools/ToolPage";

const PATH = "/pet-grooming/before-after-carousel";
const PAGE_URL = `https://simplebookme.com${PATH}`;
const TITLE = "Free Before and After Instagram Carousel Maker | SimpleBookMe";
const DESCRIPTION =
  "Turn a before and after photo into an Instagram carousel that feels like a slider when people swipe. Free for groomers, nothing to install, photos stay on your phone.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: PAGE_URL,
    siteName: "SimpleBookMe",
    type: "website",
    images: [{ url: "https://simplebookme.com/images/pet/og-grooming-website.jpg", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
  robots: { index: true, follow: true },
};

export default function Page() {
  return (
    <ToolPage
      path={PATH}
      name="Before and after carousel maker"
      h1="Before & after Instagram carousel maker"
      intro="Upload a before and an after photo and get 4 to 10 ready-to-post slides. As followers swipe, a slider line moves across the groom, so the transformation reveals itself. Free, no sign-up, and your photos never leave your device."
      cta={{
        title: "Show your before-and-afters on your own booking site",
        text: "SimpleBookMe gives you a grooming website with a real before-and-after slider, a gallery and online booking, so people who love your posts can book you straight away. Your first 100 grooms are free.",
      }}
      guide={
        <>
          <h2>Why a swipe-to-reveal carousel works</h2>
          <p>
            Instagram carousels snap one slide at a time. When each slide shows a little more of the after photo, swiping feels
            like dragging a before-and-after slider, and people swipe to the end to see the finished groom. Carousels also get
            shown again to followers who skipped the first slide, so they often reach more people than a single photo.
          </p>
          <h2>Tips for great before-and-after photos</h2>
          <p>
            Take both photos from the <strong>same spot and height</strong>, with the pet facing the same way. Good light from a
            window or the van door makes coats look their best. Then use the line-up step to match the eyes and nose, so the
            slider line moves over the same pet in the same place.
          </p>
          <p>
            Post the slides <strong>in order</strong> (they're numbered), add the caption, and tag the owner if they're happy to be
            tagged.
          </p>
        </>
      }
      faq={[
        {
          q: "How do I post the slides as one carousel?",
          a: "On your phone, tap Save all, then in Instagram start a new post, tap Select multiple, and pick the slides in order from 1 to the last. On a computer, download the .zip, send the photos to your phone and post them the same way.",
        },
        {
          q: "What size are the slides?",
          a: "1080 x 1350 pixels (4:5 portrait), the size that takes up the most space in the Instagram feed. They work on Facebook too.",
        },
        {
          q: "How many slides should I use?",
          a: "Six feels smooth without being too long. Use more for a smoother slide, fewer for a quicker reveal. Instagram allows up to 20 photos in one post.",
        },
        {
          q: "Are my photos uploaded anywhere?",
          a: "No. The slides are made in your browser, on your device. Nothing is sent to us or stored.",
        },
        {
          q: "Is it really free?",
          a: "Yes, with no sign-up. You can switch off the small \"Made with SimpleBookMe\" note on the last slide.",
        },
      ]}
    >
      <div className="mx-auto max-w-3xl">
        <BeforeAfterCarousel />
      </div>
    </ToolPage>
  );
}
