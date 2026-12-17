"use server";
// Media folders (spec 6.11): one level. Create, rename, delete (the images move to "no folder"),
// and moving images between folders. requireAdmin first in every action; every write is audited.
import { refresh } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { failed, failedWith, succeeded, type FormResult } from "@/lib/admin/form-result";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/require-admin";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import { folderNameSchema, mediaIdSchema, moveSchema } from "@/lib/validation/media";

export type FolderResult = FormResult & { id?: string };

const isUniqueClash = (error: unknown) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

export async function createFolder(name: string): Promise<FolderResult> {
  const user = await requireAdmin();
  const parsed = folderNameSchema.safeParse(name);
  if (!parsed.success) return failed({ name: parsed.error.issues[0]!.message });
  try {
    const id = await db.$transaction(async (tx) => {
      const folder = await tx.mediaFolder.create({ data: { name: parsed.data } });
      await audit({ userId: user.id, action: "create", entity: "MediaFolder", entityId: folder.id, after: { name: folder.name } }, tx);
      return folder.id;
    });
    refresh();
    return { ...succeeded(), id };
  } catch (error) {
    if (isUniqueClash(error)) return failed({ name: copy.media.folders.nameTaken });
    console.error("Creating a media folder failed", error);
    return failedWith(copy.validation.serverError);
  }
}

export async function renameFolder(id: string, name: string): Promise<FolderResult> {
  const user = await requireAdmin();
  const parsedId = mediaIdSchema.safeParse(id);
  const parsed = folderNameSchema.safeParse(name);
  if (!parsedId.success) return failedWith(copy.validation.serverError);
  if (!parsed.success) return failed({ name: parsed.error.issues[0]!.message });
  try {
    await db.$transaction(async (tx) => {
      const before = await tx.mediaFolder.findUniqueOrThrow({ where: { id: parsedId.data }, select: { name: true } });
      if (before.name === parsed.data) return;
      await tx.mediaFolder.update({ where: { id: parsedId.data }, data: { name: parsed.data } });
      await audit({ userId: user.id, action: "update", entity: "MediaFolder", entityId: parsedId.data, before, after: { name: parsed.data } }, tx);
    });
    refresh();
    return { ...succeeded(), id: parsedId.data };
  } catch (error) {
    if (isUniqueClash(error)) return failed({ name: copy.media.folders.nameTaken });
    console.error("Renaming a media folder failed", error);
    return failedWith(copy.validation.serverError);
  }
}

/** The images are not deleted: the foreign key (SetNull) moves them to "no folder". */
export async function deleteFolder(id: string): Promise<FormResult> {
  const user = await requireAdmin();
  const parsedId = mediaIdSchema.safeParse(id);
  if (!parsedId.success) return failedWith(copy.validation.serverError);
  try {
    await db.$transaction(async (tx) => {
      const folder = await tx.mediaFolder.findUniqueOrThrow({ where: { id: parsedId.data }, select: { name: true, _count: { select: { media: true } } } });
      await tx.mediaFolder.delete({ where: { id: parsedId.data } });
      await audit(
        { userId: user.id, action: "delete", entity: "MediaFolder", entityId: parsedId.data, before: { name: folder.name, images: folder._count.media } },
        tx,
      );
    });
  } catch (error) {
    console.error("Deleting a media folder failed", error);
    return failedWith(copy.validation.serverError);
  }
  refresh();
  return succeeded();
}

/** Moves marked images (one page at most) into a folder, or to "no folder" (folderId null). One log row per image. */
export async function moveImages(ids: string[], folderId: string | null): Promise<FormResult & { moved?: number }> {
  const user = await requireAdmin();
  const parsed = moveSchema.safeParse({ ids: [...new Set(ids)], folderId });
  if (!parsed.success) return failedWith(copy.validation.serverError);
  try {
    const moved = await db.$transaction(async (tx) => {
      const target = parsed.data.folderId
        ? await tx.mediaFolder.findUniqueOrThrow({ where: { id: parsed.data.folderId }, select: { id: true, name: true } })
        : null;
      const rows = await tx.media.findMany({
        where: { id: { in: parsed.data.ids }, kind: "IMAGE", isPrivate: false },
        select: { id: true, folderId: true, folder: { select: { name: true } } },
      });
      const toMove = rows.filter((r) => r.folderId !== (target?.id ?? null));
      if (toMove.length === 0) return 0;
      await tx.media.updateMany({ where: { id: { in: toMove.map((r) => r.id) } }, data: { folderId: target?.id ?? null } });
      for (const r of toMove) {
        await audit(
          { userId: user.id, action: "update", entity: "Media", entityId: r.id, before: { folder: r.folder?.name ?? null }, after: { folder: target?.name ?? null } },
          tx,
        );
      }
      return toMove.length;
    });
    refresh();
    return { ...succeeded(), moved };
  } catch (error) {
    console.error("Moving images failed", error);
    return failedWith(copy.validation.serverError);
  }
}
