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

/** [ברירת מחדל] folder names: 1 to 60 characters (6.11). */
export const FOLDER_NAME_MAX = 60;
export const folderNameSchema = z
  .string()
  .trim()
  .min(1, copy.validation.required(copy.media.folders.name))
  .max(FOLDER_NAME_MAX, copy.validation.tooLong(copy.media.folders.name, FOLDER_NAME_MAX));

/** The usage filter of 6.11. */
export const MEDIA_USES = ["all", "books", "articles", "home", "about", "settings", "unused"] as const;
export type MediaUse = (typeof MEDIA_USES)[number];

/** Which folder is open: all images, those without a folder, or one folder (by id). */
export type FolderFilter = "all" | "none" | { id: string };

/** The library's filters, from a URL or from the picker. Anything unknown falls back to "all". */
export const libraryQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).max(1000).catch(1),
  use: z.enum(MEDIA_USES).catch("all"),
  folder: z
    .string()
    .trim()
    .max(40)
    .catch("")
    .transform((v): FolderFilter => (v === "" || v === "all" ? "all" : v === "none" ? "none" : { id: v })),
});
export type LibraryQuery = z.infer<typeof libraryQuerySchema>;

/** The folder as it goes back into a URL or a form. */
export function folderParam(folder: FolderFilter): string {
  return typeof folder === "string" ? folder : folder.id;
}

/** Ids of images to move: at most one page of the library. */
export const moveSchema = z.object({
  ids: z.array(mediaIdSchema).min(1).max(25),
  folderId: mediaIdSchema.nullable(),
});
