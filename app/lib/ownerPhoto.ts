/*
 * Owner photo for the About page (optional). Browser only.
 *
 * Phone photos are often 3-8 MB. Before upload we centre-crop to a
 * square and shrink to OWNER_PHOTO_SIZE px, then encode as WebP (JPEG
 * where the browser can't make WebP, e.g. older Safari). The page shows
 * it at up to 288 CSS px (192 on phones), so 640 px stays sharp on
 * high-resolution screens. Typical result: 30-80 KB.
 */

export const OWNER_PHOTO_SIZE = 640;
const QUALITY = 0.82;
const MAX_INPUT_BYTES = 25 * 1024 * 1024;

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export async function prepareOwnerPhoto(file: File): Promise<{ blob: Blob; ext: "webp" | "jpg" }> {
  if (!file.type.startsWith("image/")) throw new Error("Please choose a photo (JPG, PNG or WebP).");
  if (file.size > MAX_INPUT_BYTES) throw new Error("That photo is over 25 MB. Please choose a smaller one.");

  let bitmap: ImageBitmap;
  try {
    // Uses the photo's EXIF rotation, so phone portraits aren't sideways.
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    throw new Error("We couldn't read that photo. Please use a JPG, PNG or WebP image.");
  }

  // Centre square crop, never upscaled.
  const side = Math.min(bitmap.width, bitmap.height);
  const out = Math.min(OWNER_PHOTO_SIZE, side);
  const canvas = document.createElement("canvas");
  canvas.width = out;
  canvas.height = out;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Your browser couldn't process the photo.");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    out,
    out
  );
  bitmap.close();

  const webp = await canvasToBlob(canvas, "image/webp", QUALITY);
  if (webp && webp.type === "image/webp") return { blob: webp, ext: "webp" };

  const jpeg = await canvasToBlob(canvas, "image/jpeg", QUALITY);
  if (!jpeg) throw new Error("Your browser couldn't process the photo.");
  return { blob: jpeg, ext: "jpg" };
}
