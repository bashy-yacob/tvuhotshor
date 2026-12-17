// Images in the media library (spec 2.4, 6.11, 9).
import { z } from "zod";
import { copy } from "@/lib/copy";

export const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp"] as const;
export type ImageMime = (typeof IMAGE_MIME)[number];

/** spec 2.4: the file the secretary picks may be up to 8 MB. */
export const MAX_IMAGE_MB = 8;
export const MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024;
/** spec 2.4: images are scaled down to 2000px wide at most. */
export const MAX_IMAGE_WIDTH = 2000;
/**
 * The browser scales the image down before sending it, so what reaches the server is small.
 * A request to a Netlify function is limited to 6 MB, so the server takes at most 5.5 MB.
 */
export const MAX_UPLOAD_BYTES = 5.5 * 1024 * 1024;

export const ALT_MAX = 300;

export const altSchema = z
  .string()
  .trim()
  .min(1, copy.validation.altMissing)
  .max(ALT_MAX, copy.validation.tooLong(copy.media.alt, ALT_MAX));

export const mediaIdSchema = z.string().trim().min(1).max(40);

/** The checks the browser makes before scaling, with the messages of spec 9. Null when fine. */
export function checkImageFile(file: { type: string; size: number }): string | null {
  if (!(IMAGE_MIME as readonly string[]).includes(file.type)) return copy.validation.fileType(copy.media.imageTypes);
  if (file.size > MAX_IMAGE_BYTES) return copy.validation.fileSize(MAX_IMAGE_MB);
  return null;
}
