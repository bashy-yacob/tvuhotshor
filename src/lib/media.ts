// Media library on the server (spec 2.4, 6.11): image processing, listing, and "where is it used".
import "server-only";
import sharp from "sharp";
import { Prisma } from "@/generated/prisma/client";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import { publicUrl } from "@/lib/storage";
import { formatDateAdmin } from "@/lib/hebrew-date";
import { MAX_IMAGE_WIDTH, type FolderFilter, type ImageMime, type MediaUse } from "@/lib/validation/media";
import { richTextMediaIds } from "@/lib/validation/rich-text";

export class InvalidImageError extends Error {}

export type ProcessedImage = { data: Uint8Array; mime: ImageMime; ext: string; width: number; height: number };

const FORMATS = {
  jpeg: { mime: "image/jpeg", ext: "jpg" },
  png: { mime: "image/png", ext: "png" },
  webp: { mime: "image/webp", ext: "webp" },
} as const;

/**
 * Reads the bytes as an image and writes them again (spec 2.4):
 * - the type is decided by the content, not by the file name or the browser;
 * - the EXIF orientation is applied, then all metadata (camera, GPS) is dropped;
 * - wider than 2000px is scaled down, in the same format.
 */
export async function processImage(bytes: Uint8Array): Promise<ProcessedImage> {
  let format: keyof typeof FORMATS;
  try {
    const meta = await sharp(bytes).metadata();
    if (meta.format !== "jpeg" && meta.format !== "png" && meta.format !== "webp") throw new InvalidImageError();
    format = meta.format;
  } catch {
    throw new InvalidImageError();
  }
  const pipeline = sharp(bytes).rotate().resize({ width: MAX_IMAGE_WIDTH, withoutEnlargement: true });
  const encoded =
    format === "jpeg"
      ? pipeline.jpeg({ quality: 85, mozjpeg: true })
      : format === "png"
        ? pipeline.png({ compressionLevel: 9 })
        : pipeline.webp({ quality: 85 });
  const { data, info } = await encoded.toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), ...FORMATS[format], width: info.width, height: info.height };
}

/** The address an image is shown from. Always through next/image, so the browser gets it from the site (2.4). */
export function mediaSrc(path: string): string {
  return publicUrl("media", path);
}

export type MediaItem = { id: string; path: string; src: string; alt: string; width: number | null; height: number | null };

/**
 * The usage filter of 6.11, as a database condition. A category's image counts under books or
 * articles by the category's type. Book PDFs are not images, but "unused" still checks them.
 * Images inside the biography (4.2) have no foreign key: their ids are read from the about page.
 */
function whereForUse(use: Exclude<MediaUse, "all">, bioIds: string[]): Prisma.MediaWhereInput {
  const where: Record<Exclude<MediaUse, "all">, Prisma.MediaWhereInput> = {
  books: { OR: [{ bookCovers: { some: {} } }, { bookImages: { some: {} } }, { categories: { some: { type: "BOOKS" } } }] },
  articles: { OR: [{ articleCovers: { some: {} } }, { categories: { some: { type: "ARTICLES" } } }] },
  home: { OR: [{ homeHeroImages: { some: {} } }, { homeHeroBgImages: { some: {} } }] },
  about: { OR: [{ aboutPageImages: { some: {} } }, { approbationImages: { some: {} } }, { id: { in: bioIds } }] },
  settings: { settingsAllBooks: { some: {} } },
  unused: {
    bookCovers: { none: {} },
    bookImages: { none: {} },
    bookPdfFiles: { none: {} },
    articleCovers: { none: {} },
    categories: { none: {} },
    homeHeroImages: { none: {} },
    homeHeroBgImages: { none: {} },
    aboutPageImages: { none: {} },
    approbationImages: { none: {} },
    settingsAllBooks: { none: {} },
    id: { notIn: bioIds },
  },
  };
  return where[use];
}

/** The images placed inside the biography on the about page (4.2), from its rich-text JSON. */
export async function bioMediaIds(): Promise<string[]> {
  const about = await db.aboutPage.findUnique({ where: { id: 1 }, select: { bio: true } });
  return richTextMediaIds(about?.bio);
}

type WhereArgs = { q?: string; folder: FolderFilter; use: MediaUse; bioIds?: string[] };

export function libraryWhere({ q, folder, use, bioIds = [] }: WhereArgs): Prisma.MediaWhereInput {
  return {
    kind: "IMAGE",
    isPrivate: false,
    ...(q ? { alt: { contains: q, mode: "insensitive" } } : {}),
    ...(folder === "none" ? { folderId: null } : typeof folder === "object" ? { folderId: folder.id } : {}),
    ...(use === "all" ? {} : { AND: [whereForUse(use, bioIds)] }),
  };
}

type ListArgs = { q?: string; page: number; pageSize: number; folder?: FolderFilter; use?: MediaUse };

export async function listImages({ q, page, pageSize, folder = "all", use = "all" }: ListArgs) {
  const bioIds = use === "about" || use === "unused" ? await bioMediaIds() : [];
  const where = libraryWhere({ q, folder, use, bioIds });
  const [total, rows] = await Promise.all([
    db.media.count({ where }),
    db.media.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: { id: true, path: true, alt: true, width: true, height: true },
    }),
  ]);
  return { total, items: rows.map((r): MediaItem => ({ ...r, src: mediaSrc(r.path) })) };
}

export type MediaFolderItem = { id: string; name: string };

export async function listFolders(): Promise<MediaFolderItem[]> {
  return db.mediaFolder.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } });
}

export type MediaDetails = MediaItem & { sizeBytes: number; uploaded: string; places: string[] };

/** For the enlarged view (6.11): size, upload date and where the image is used. */
export async function getImageDetails(id: string): Promise<MediaDetails | null> {
  const r = await db.media.findFirst({
    where: { id, kind: "IMAGE", isPrivate: false },
    select: { id: true, path: true, alt: true, width: true, height: true, sizeBytes: true, createdAt: true },
  });
  if (!r) return null;
  const { createdAt, ...rest } = r;
  return { ...rest, src: mediaSrc(r.path), uploaded: formatDateAdmin(createdAt), places: await mediaUsage(id) };
}

export async function getImage(id: string): Promise<MediaItem | null> {
  const r = await db.media.findFirst({
    where: { id, kind: "IMAGE", isPrivate: false },
    select: { id: true, path: true, alt: true, width: true, height: true },
  });
  return r ? { ...r, src: mediaSrc(r.path) } : null;
}

/** Every place that points at this media row, in words for the message of 6.11. Empty = free to delete. */
export async function mediaUsage(id: string): Promise<string[]> {
  const u = copy.media.usage;
  const m = await db.media.findUnique({
    where: { id },
    select: {
      settingsAllBooks: { select: { id: true } },
      bookCovers: { select: { title: true } },
      bookImages: { select: { book: { select: { title: true } } } },
      bookPdfFiles: { select: { title: true } },
      articleCovers: { select: { title: true } },
      categories: { select: { name: true } },
      homeHeroImages: { select: { id: true } },
      homeHeroBgImages: { select: { id: true } },
      aboutPageImages: { select: { id: true } },
      approbationImages: { select: { id: true } },
    },
  });
  if (!m) return [];
  const inBio = (await bioMediaIds()).includes(id);
  const places = [
    ...(m.settingsAllBooks.length ? [u.settingsAllBooks] : []),
    ...m.bookCovers.map((b) => u.bookCover(b.title)),
    ...[...new Set(m.bookImages.map((i) => i.book.title))].map(u.bookImage),
    ...m.bookPdfFiles.map((b) => u.bookPdf(b.title)),
    ...m.articleCovers.map((a) => u.articleCover(a.title)),
    ...m.categories.map((c) => u.category(c.name)),
    ...(m.homeHeroImages.length ? [u.homeHero] : []),
    ...(m.homeHeroBgImages.length ? [u.homeHeroBg] : []),
    ...(m.aboutPageImages.length ? [u.about] : []),
    ...(m.approbationImages.length ? [u.approbation] : []),
    ...(inBio ? [u.aboutBio] : []),
  ];
  return places;
}
