import type { CustomerConfig } from "@/app/lib/customerConfig";
import { pick, type ClientLanguage } from "@/app/lib/i18n";
import { pages } from "@/app/lib/i18n/text/pages";

/*
 * About page banner content: the optional owner photo, large, to the
 * left of the page title (stacked above it on phones). Used by the live
 * About page and the editor's preview.
 */
export function AboutHeroTitle({
  about,
  businessName,
  lang = "en",
}: {
  about?: CustomerConfig["about"] | null;
  businessName?: string;
  lang?: ClientLanguage; // pet grooming: the site's client language
}) {
  const px = pick(pages, lang);
  const title = about?.title || px.aboutUs;
  const photo = about?.ownerPhoto?.trim();
  const caption = about?.ownerName?.trim();

  if (!photo) {
    return (
      <div className="relative z-10 mx-auto max-w-3xl px-6 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl">{title}</h1>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto flex max-w-5xl flex-col items-center gap-6 px-6 py-10 text-center md:flex-row md:gap-12 md:text-start">
      <figure className="shrink-0">
        {/* Already a 640 px WebP/JPEG (app/lib/ownerPhoto.ts). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photo}
          alt={caption || px.ownerAlt(businessName || px.business)}
          width={288}
          height={288}
          decoding="async"
          fetchPriority="high"
          className="h-48 w-48 rounded-3xl object-cover shadow-2xl ring-4 ring-white/90 sm:h-56 sm:w-56 md:h-72 md:w-72"
        />
        {caption && (
          <figcaption className="mt-3 text-center text-base font-semibold text-white/95 drop-shadow">
            {caption}
          </figcaption>
        )}
      </figure>
      <h1 className="text-4xl font-extrabold tracking-tight md:text-5xl lg:text-6xl">{title}</h1>
    </div>
  );
}

/* The description under the banner. */
export default function AboutIntro({ about }: { about?: CustomerConfig["about"] | null; businessName?: string }) {
  return <p className="text-lg leading-relaxed text-gray-700">{about?.description || ""}</p>;
}
