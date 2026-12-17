import type { CustomerConfig } from "@/app/lib/customerConfig";

/*
 * About page intro: the optional owner photo at the top left with the
 * description wrapping beside it. Used by the live About page and the
 * editor's preview.
 */
export default function AboutIntro({
  about,
  businessName,
}: {
  about?: CustomerConfig["about"] | null;
  businessName?: string;
}) {
  const photo = about?.ownerPhoto?.trim();
  const caption = about?.ownerName?.trim();

  return (
    <div className="flow-root">
      {photo && (
        <figure className="float-left mb-4 mr-6 w-28 sm:w-40">
          {/* Already a 480 px WebP/JPEG (app/lib/ownerPhoto.ts). */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photo}
            alt={caption || `${businessName || "Business"} owner`}
            width={160}
            height={160}
            decoding="async"
            className="aspect-square w-full rounded-2xl object-cover shadow-md ring-4 ring-white"
          />
          {caption && (
            <figcaption className="mt-2 text-center text-sm font-medium text-gray-700">{caption}</figcaption>
          )}
        </figure>
      )}

      <p className="text-lg leading-relaxed text-gray-700">{about?.description || ""}</p>
    </div>
  );
}
