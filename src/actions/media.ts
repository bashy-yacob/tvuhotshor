"use server";
// Media library (spec 2.4, 6.11). Upload, alt text, delete (blocked while the image is in use),
// and the list for MediaPicker. requireAdmin first in every action; every write is audited.
import { randomBytes } from "node:crypto";
import { Prisma } from "@/generated/prisma/client";
import { failed, failedWith, succeeded, type FormResult } from "@/lib/admin/form-result";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/require-admin";
import { refreshPublic } from "@/lib/cache";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import {
  getImageDetails,
  InvalidImageError,
  listFolders,
  listImages,
  mediaSrc,
  mediaUsage,
  processImage,
  type MediaDetails,
  type MediaFolderItem,
  type MediaItem,
} from "@/lib/media";
import { putFile, removeFile } from "@/lib/storage";
import { altSchema, libraryQuerySchema, MAX_IMAGE_MB, MAX_UPLOAD_BYTES, mediaIdSchema } from "@/lib/validation/media";

export type UploadResult = FormResult & { item?: MediaItem };

export async function uploadImage(formData: FormData): Promise<UploadResult> {
  const user = await requireAdmin();

  const alt = altSchema.safeParse(formData.get("alt") ?? "");
  if (!alt.success) return failed({ alt: alt.error.issues[0]!.message });
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return failed({ file: copy.validation.fileType(copy.media.imageTypes) });
  if (file.size > MAX_UPLOAD_BYTES) return failed({ file: copy.validation.fileSize(MAX_IMAGE_MB) });

  let image;
  try {
    image = await processImage(new Uint8Array(await file.arrayBuffer()));
  } catch (error) {
    if (error instanceof InvalidImageError) return failed({ file: copy.validation.fileType(copy.media.imageTypes) });
    console.error("Image processing failed", error);
    return failedWith(copy.validation.serverError);
  }

  // 6.11: the upload goes into the folder that is open; "all" or "none" means no folder.
  const folderField = mediaIdSchema.safeParse(formData.get("folderId") ?? "");
  const folder = folderField.success
    ? await db.mediaFolder.findUnique({ where: { id: folderField.data }, select: { id: true, name: true } })
    : null;

  // Our own key, never the file name (lib/storage.ts).
  const path = `images/${randomBytes(12).toString("hex")}.${image.ext}`;
  try {
    await putFile("media", path, image.data, image.mime);
  } catch (error) {
    console.error("Image upload to storage failed", error);
    return failedWith(copy.validation.serverError);
  }

  try {
    const row = await db.$transaction(async (tx) => {
      const created = await tx.media.create({
        data: {
          kind: "IMAGE",
          path,
          mimeType: image.mime,
          sizeBytes: image.data.length,
          width: image.width,
          height: image.height,
          alt: alt.data,
          folderId: folder?.id ?? null,
        },
      });
      await audit(
        {
          userId: user.id,
          action: "create",
          entity: "Media",
          entityId: created.id,
          after: { alt: created.alt, path, width: image.width, height: image.height, folder: folder?.name ?? null },
        },
        tx,
      );
      return created;
    });
    refreshPublic("media");
    const item: MediaItem = { id: row.id, path, src: mediaSrc(path), alt: row.alt, width: row.width, height: row.height };
    return { ...succeeded(), item };
  } catch (error) {
    console.error("Saving the media row failed", error);
    await removeFile("media", path).catch(() => {});
    return failedWith(copy.validation.serverError);
  }
}

export async function updateAlt(id: string, alt: string): Promise<FormResult> {
  const user = await requireAdmin();
  const parsedId = mediaIdSchema.safeParse(id);
  const parsedAlt = altSchema.safeParse(alt);
  if (!parsedId.success) return failedWith(copy.validation.serverError);
  if (!parsedAlt.success) return failed({ alt: parsedAlt.error.issues[0]!.message });

  try {
    await db.$transaction(async (tx) => {
      const before = await tx.media.findUniqueOrThrow({ where: { id: parsedId.data }, select: { alt: true } });
      await tx.media.update({ where: { id: parsedId.data }, data: { alt: parsedAlt.data } });
      await audit({ userId: user.id, action: "update", entity: "Media", entityId: parsedId.data, before, after: { alt: parsedAlt.data } }, tx);
    });
  } catch (error) {
    console.error("Updating alt text failed", error);
    return failedWith(copy.validation.serverError);
  }
  // The alt text is shown wherever the image is used.
  refreshPublic("media", "settings", "home", "books", "articles", "about");
  return succeeded();
}

export async function deleteImage(id: string): Promise<FormResult> {
  const user = await requireAdmin();
  const parsedId = mediaIdSchema.safeParse(id);
  if (!parsedId.success) return failedWith(copy.validation.serverError);

  const places = await mediaUsage(parsedId.data);
  if (places.length > 0) return failedWith(copy.media.inUse(places.join(", ")));

  let path: string;
  try {
    path = await db.$transaction(async (tx) => {
      const row = await tx.media.delete({ where: { id: parsedId.data }, select: { path: true, alt: true } });
      await audit({ userId: user.id, action: "delete", entity: "Media", entityId: parsedId.data, before: { alt: row.alt, path: row.path } }, tx);
      return row.path;
    });
  } catch (error) {
    // Started being used between the check and the delete: the foreign key (Restrict) stops it.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003") {
      return failedWith(copy.media.inUse((await mediaUsage(parsedId.data)).join(", ")));
    }
    console.error("Deleting media failed", error);
    return failedWith(copy.validation.serverError);
  }
  await removeFile("media", path).catch((error) => console.error("Removing the image file failed", error));
  refreshPublic("media");
  return succeeded();
}

export type PickerData = { items: MediaItem[]; total: number; pageSize: number; folders: MediaFolderItem[] };

/** The images for MediaPicker: 24 at a time, newest first, with the same folders, filter and search as the library (6.11). */
export async function listImagesForPicker(input: { q: string; page: number; folder: string; use: string }): Promise<PickerData> {
  await requireAdmin();
  const query = libraryQuerySchema.parse(input);
  const pageSize = 24;
  const [{ items, total }, folders] = await Promise.all([
    listImages({ q: query.q || undefined, page: query.page, pageSize, folder: query.folder, use: query.use }),
    listFolders(),
  ]);
  return { items, total, pageSize, folders };
}

/** The enlarged view (6.11). */
export async function imageDetails(id: string): Promise<MediaDetails | null> {
  await requireAdmin();
  const parsed = mediaIdSchema.safeParse(id);
  return parsed.success ? getImageDetails(parsed.data) : null;
}
