// Media library rules (spec 2.4, 6.11) and the email-change token (6.12).
// The database part runs against the local test database (test/global-setup.ts).
import sharp from "sharp";
import { afterAll, describe, expect, it } from "vitest";
import { createEmailChangeToken, emailChangeCodeMatches, readEmailChangeToken } from "@/lib/auth/email-change";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import { formatBytes } from "@/lib/format";
import { InvalidImageError, listImages, mediaUsage, processImage } from "@/lib/media";
import { libraryQuerySchema } from "@/lib/validation/media";

const created: string[] = [];
const folders: string[] = [];
const categories: string[] = [];
afterAll(async () => {
  await db.siteSettings.updateMany({ where: { allBooksImageId: { in: created } }, data: { allBooksImageId: null } });
  await db.category.deleteMany({ where: { id: { in: categories } } });
  await db.media.deleteMany({ where: { id: { in: created } } });
  await db.mediaFolder.deleteMany({ where: { id: { in: folders } } });
});

let n = 0;
async function image(alt: string, folderId: string | null = null) {
  const m = await db.media.create({
    data: { kind: "IMAGE", path: `test/${Date.now()}-${++n}.jpg`, mimeType: "image/jpeg", sizeBytes: 1, alt, folderId },
  });
  created.push(m.id);
  return m.id;
}

describe("processImage", () => {
  it("scales a wide image to 2000px, keeps the format, drops the metadata", async () => {
    const input = await sharp({ create: { width: 3000, height: 1500, channels: 3, background: "#7b1f2a" } })
      .jpeg()
      .withMetadata({ exif: { IFD0: { Copyright: "test" } } })
      .toBuffer();
    const out = await processImage(new Uint8Array(input));
    expect(out).toMatchObject({ mime: "image/jpeg", ext: "jpg", width: 2000, height: 1000 });
    const meta = await sharp(out.data).metadata();
    expect(meta.exif).toBeUndefined();
  });

  it("does not enlarge a small image", async () => {
    const input = await sharp({ create: { width: 400, height: 300, channels: 4, background: "#ffffff" } }).png().toBuffer();
    const out = await processImage(new Uint8Array(input));
    expect(out).toMatchObject({ mime: "image/png", width: 400, height: 300 });
  });

  it("decides the type by the content: a renamed GIF or a text file is refused", async () => {
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#000" } }).gif().toBuffer();
    await expect(processImage(new Uint8Array(gif))).rejects.toBeInstanceOf(InvalidImageError);
    await expect(processImage(new TextEncoder().encode("not an image"))).rejects.toBeInstanceOf(InvalidImageError);
  });
});

describe("mediaUsage (6.11: delete is blocked, and the message says where)", () => {
  it("free image: no places; the 'all books' image: the settings", async () => {
    const media = await db.media.create({ data: { kind: "IMAGE", path: `test/${Date.now()}.jpg`, mimeType: "image/jpeg", sizeBytes: 1, alt: "בדיקה" } });
    created.push(media.id);
    expect(await mediaUsage(media.id)).toEqual([]);

    await db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, allBooksImageId: media.id }, update: { allBooksImageId: media.id } });
    expect(await mediaUsage(media.id)).toEqual([copy.media.usage.settingsAllBooks]);
    // The foreign key also refuses the delete, even without the check.
    await expect(db.media.delete({ where: { id: media.id } })).rejects.toThrow();
    await db.siteSettings.update({ where: { id: 1 }, data: { allBooksImageId: null } });
  });
});

describe("email-change token (6.12)", () => {
  it("holds the new address; only the right code matches; forged or expired is refused", () => {
    const now = new Date("2026-12-17T10:00:00Z");
    const token = createEmailChangeToken("user1", "new@example.com", "123456", now);
    const pending = readEmailChangeToken(token, now);
    expect(pending).toMatchObject({ userId: "user1", newEmail: "new@example.com" });
    expect(emailChangeCodeMatches(pending!, "123456")).toBe(true);
    expect(emailChangeCodeMatches(pending!, "654321")).toBe(false);

    const forged = token.replace("user1", "user2");
    expect(readEmailChangeToken(forged, now)).toBeNull();
    expect(readEmailChangeToken(token, new Date(now.getTime() + 10 * 60_000 + 1))).toBeNull();
  });
});

describe("folders and the usage filter (6.11)", () => {
  it("deleting a folder keeps its images, now without a folder", async () => {
    const folder = await db.mediaFolder.create({ data: { name: `בדיקה ${Date.now()}` } });
    folders.push(folder.id);
    const id = await image("בתוך תיקייה", folder.id);
    await db.mediaFolder.delete({ where: { id: folder.id } });
    expect(await db.media.findUnique({ where: { id }, select: { folderId: true } })).toEqual({ folderId: null });
  });

  it("a folder name is unique", async () => {
    const name = `כפול ${Date.now()}`;
    folders.push((await db.mediaFolder.create({ data: { name } })).id);
    await expect(db.mediaFolder.create({ data: { name } })).rejects.toThrow();
  });

  it("filters by folder, by usage and by alt text together", async () => {
    const tag = `סינון${Date.now()}`;
    const folder = await db.mediaFolder.create({ data: { name: tag } });
    folders.push(folder.id);
    const inFolderUsed = await image(`${tag} א`, folder.id);
    const inFolderFree = await image(`${tag} ב`, folder.id);
    const noFolderFree = await image(`${tag} ג`);
    const bookCategoryImage = await image(`${tag} ד`);
    await db.siteSettings.upsert({ where: { id: 1 }, create: { id: 1, allBooksImageId: inFolderUsed }, update: { allBooksImageId: inFolderUsed } });
    categories.push(
      (await db.category.create({ data: { type: "BOOKS", name: tag, slug: `t-${Date.now()}`, imageId: bookCategoryImage } })).id,
    );
    const ids = async (args: Parameters<typeof listImages>[0]) => (await listImages(args)).items.map((i) => i.id).sort();
    const base = { q: tag, page: 1, pageSize: 50 };

    expect(await ids({ ...base, folder: { id: folder.id } })).toEqual([inFolderUsed, inFolderFree].sort());
    expect(await ids({ ...base, folder: "none" })).toEqual([noFolderFree, bookCategoryImage].sort());
    expect(await ids({ ...base, use: "settings" })).toEqual([inFolderUsed]);
    expect(await ids({ ...base, use: "books" })).toEqual([bookCategoryImage]);
    expect(await ids({ ...base, use: "articles" })).toEqual([]);
    expect(await ids({ ...base, use: "unused" })).toEqual([inFolderFree, noFolderFree].sort());
    expect(await ids({ ...base, use: "unused", folder: { id: folder.id } })).toEqual([inFolderFree]);
    await db.siteSettings.update({ where: { id: 1 }, data: { allBooksImageId: null } });
  });

  it("an image inside the biography (4.2): used in 'אודות (ביוגרפיה)', under 'about', not 'unused'", async () => {
    const tag = `ביו${Date.now()}`;
    const inBio = await image(`${tag} א`);
    const free = await image(`${tag} ב`);
    const bio = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "x" }] }, { type: "bioImage", attrs: { mediaId: inBio, caption: null, size: "half" } }] };
    // The test database has no about page unless a test made one: make it, and remove it after.
    const existing = await db.aboutPage.findUnique({ where: { id: 1 }, select: { bio: true } });
    if (existing) await db.aboutPage.update({ where: { id: 1 }, data: { bio } });
    else await db.aboutPage.create({ data: { id: 1, title: "[בדיקה]", bio } });
    try {
      expect(await mediaUsage(inBio)).toEqual([copy.media.usage.aboutBio]);
      expect(await mediaUsage(free)).toEqual([]);
      const ids = async (use: "about" | "unused") => (await listImages({ q: tag, page: 1, pageSize: 50, use })).items.map((i) => i.id);
      expect(await ids("about")).toEqual([inBio]);
      expect(await ids("unused")).toEqual([free]);
    } finally {
      if (existing) await db.aboutPage.update({ where: { id: 1 }, data: { bio: existing.bio ?? {} } });
      else await db.aboutPage.delete({ where: { id: 1 } });
    }
  });

  it("reads the filters from a URL, anything unknown falls back to all", () => {
    expect(libraryQuerySchema.parse({ q: " x ", page: "2", use: "books", folder: "none" })).toEqual({ q: "x", page: 2, use: "books", folder: "none" });
    expect(libraryQuerySchema.parse({ q: "", page: "-3", use: "nope", folder: "" })).toEqual({ q: "", page: 1, use: "all", folder: "all" });
    expect(libraryQuerySchema.parse({ q: "", page: "1", use: "all", folder: "abc" }).folder).toEqual({ id: "abc" });
  });

  it("file size for the enlarged view", () => {
    expect(formatBytes(500)).toBe("1KB");
    expect(formatBytes(350 * 1024)).toBe("350KB");
    expect(formatBytes(1.24 * 1024 * 1024)).toBe("1.2MB");
    expect(formatBytes(23.6 * 1024 * 1024)).toBe("24MB");
  });
});
