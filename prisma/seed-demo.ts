// Demo seed (npm run db:seed:demo). Local development only.
// Everything is marked [דמה]. Idempotent: upserts on stable keys, so a second
// run updates the same rows instead of creating duplicates.
// Requires the base seed (categories) to have run first.
import "dotenv/config";
import {
  ArticleSource,
  ArticleStatus,
  Binding,
  CategoryType,
  MediaKind,
} from "../src/generated/prisma/client";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { COVER_HEIGHT, COVER_WIDTH, demoCoverJpeg } from "./demo-cover";
import { createSeedClient, tiptapDoc } from "./seed-client";

// ---- Safety guard: refuse to run anywhere but a local database. ----
function assertLocalOnly() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Demo seed refused: NODE_ENV=production.");
  }
  const raw = process.env.DATABASE_URL;
  if (!raw) throw new Error("Demo seed refused: DATABASE_URL is not set.");
  let host: string;
  try {
    host = new URL(raw).hostname;
  } catch {
    throw new Error("Demo seed refused: DATABASE_URL is not a valid URL.");
  }
  if (!["localhost", "127.0.0.1", "[::1]", "::1"].includes(host)) {
    throw new Error(`Demo seed refused: DATABASE_URL host is "${host}", not localhost.`);
  }
}

assertLocalOnly();
const prisma = createSeedClient();

const DEMO = "[דמה]";

async function categoryId(type: CategoryType, slug: string): Promise<string> {
  const c = await prisma.category.findUnique({ where: { type_slug: { type, slug } } });
  if (!c) throw new Error(`Category ${type}/${slug} not found. Run "npm run db:seed" first.`);
  return c.id;
}

async function main() {
  // Demo covers: the "cover without an image" of spec 2.4, one per demo book, so pages
  // that show covers are not broken. Written where the local storage driver serves
  // the public "media" bucket (src/lib/storage.ts); with another driver only the rows are made.
  const coverTitles = [`${DEMO} ספר לדוגמה א`, `${DEMO} ספר לדוגמה ב`, `${DEMO} ספר לדוגמה ג`, `${DEMO} קונטרס לדוגמה`];
  const writeFiles = (process.env.STORAGE_DRIVER ?? "local") === "local";
  if (!writeFiles) console.log(`STORAGE_DRIVER=${process.env.STORAGE_DRIVER}: demo cover files not written.`);
  const covers: string[] = [];
  for (const [index, title] of coverTitles.entries()) {
    const key = `demo/cover-${index + 1}.jpg`;
    const jpeg = await demoCoverJpeg(title);
    if (writeFiles) {
      const file = path.join(process.cwd(), "public", "uploads", "media", ...key.split("/"));
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, jpeg);
    }
    const file = { mimeType: "image/jpeg", sizeBytes: jpeg.byteLength, width: COVER_WIDTH, height: COVER_HEIGHT };
    const m = await prisma.media.upsert({
      where: { path: key },
      create: { kind: MediaKind.IMAGE, path: key, ...file, alt: `${DEMO} כריכה ${index + 1}` },
      update: file,
    });
    covers.push(m.id);
  }

  const series = await prisma.series.upsert({
    where: { id: "demo-series-1" },
    create: { id: "demo-series-1", name: `${DEMO} סדרה לדוגמה`, description: `${DEMO} תיאור הסדרה` },
    update: {},
  });

  const bookShechita = await categoryId(CategoryType.BOOKS, "shechita");
  const bookTreifot = await categoryId(CategoryType.BOOKS, "treifot");
  const bookKuntresim = await categoryId(CategoryType.BOOKS, "kuntresim");

  const books = [
    {
      slug: "demo-book-1",
      title: `${DEMO} ספר לדוגמה א`,
      categoryId: bookShechita,
      seriesId: series.id,
      volume: 1,
      binding: Binding.HARD,
      pages: 320,
      coverId: covers[0],
      printAvailable: true,
      printPrice: 6800,
      stock: 12,
      pdfAvailable: false,
      featured: true,
      sortOrder: 0,
    },
    {
      slug: "demo-book-2",
      title: `${DEMO} ספר לדוגמה ב`,
      categoryId: bookShechita,
      seriesId: series.id,
      volume: 2,
      binding: Binding.HARD,
      pages: 290,
      coverId: covers[1],
      printAvailable: true,
      printPrice: 6800,
      stock: 2, // below the low-stock threshold (3)
      pdfAvailable: false,
      featured: false,
      sortOrder: 1,
    },
    {
      slug: "demo-book-3",
      title: `${DEMO} ספר לדוגמה ג`,
      categoryId: bookTreifot,
      seriesId: null,
      volume: null,
      binding: Binding.SOFT,
      pages: 180,
      coverId: covers[2],
      printAvailable: true,
      printPrice: 4500,
      stock: 0, // out of stock
      pdfAvailable: true,
      pdfPrice: 3000,
      featured: false,
      sortOrder: 2,
    },
    {
      slug: "demo-book-4",
      title: `${DEMO} קונטרס לדוגמה`,
      categoryId: bookKuntresim,
      seriesId: null,
      volume: null,
      binding: Binding.SOFT,
      pages: 64,
      coverId: covers[3],
      printAvailable: false,
      pdfAvailable: true,
      pdfPrice: 1500,
      featured: false,
      sortOrder: 3,
    },
  ];
  for (const b of books) {
    const data = { ...b, description: tiptapDoc(`${DEMO} תיאור הספר.`) };
    await prisma.book.upsert({ where: { slug: b.slug }, create: data, update: data });
  }

  // Shiurim: unique by kolHalashonUrl. Dates spread over recent weeks.
  for (let i = 1; i <= 8; i++) {
    const date = new Date(Date.UTC(2026, 10, 1 + i * 4));
    const data = {
      title: `${DEMO} שיעור לדוגמה ${i}`,
      date,
      afterSunset: i === 3,
      reference: i % 2 === 1 ? `${DEMO} סימן ${i}` : null,
      durationMin: i % 3 === 0 ? null : 30 + i * 5,
      description: i % 2 === 0 ? `${DEMO} תיאור קצר של השיעור.` : null,
      published: i !== 2,
    };
    const kolHalashonUrl = `https://www.kolhalashon.com/demo-shiur-${i}`;
    await prisma.shiur.upsert({
      where: { kolHalashonUrl },
      create: { ...data, kolHalashonUrl },
      update: data,
    });
  }

  const articleCats = {
    shechita: await categoryId(CategoryType.ARTICLES, "shechita"),
    treifot: await categoryId(CategoryType.ARTICLES, "treifot"),
    general: await categoryId(CategoryType.ARTICLES, "general"),
  };
  const articles = [
    { slug: "demo-article-1", categoryId: articleCats.shechita, day: 2, status: ArticleStatus.PUBLISHED, source: ArticleSource.MANUAL },
    { slug: "demo-article-2", categoryId: articleCats.treifot, day: 6, status: ArticleStatus.PUBLISHED, source: ArticleSource.MANUAL },
    { slug: "demo-article-3", categoryId: articleCats.general, day: 10, status: ArticleStatus.PUBLISHED, source: ArticleSource.MANUAL },
    { slug: "demo-article-4", categoryId: articleCats.shechita, day: 14, status: ArticleStatus.PUBLISHED, source: ArticleSource.MANUAL },
    { slug: "demo-article-5", categoryId: articleCats.treifot, day: 16, status: ArticleStatus.DRAFT, source: ArticleSource.EMAIL },
  ];
  for (const [i, a] of articles.entries()) {
    const date = new Date(Date.UTC(2026, 11, a.day));
    const data = {
      title: `${DEMO} מאמר לדוגמה ${i + 1}`,
      categoryId: a.categoryId,
      date,
      excerpt: `${DEMO} תקציר המאמר.`,
      body: tiptapDoc(`${DEMO} גוף המאמר. טקסט ממלא מקום, עד שיוזן תוכן אמיתי מהדשבורד.`),
      status: a.status,
      source: a.source,
      sourceEmailFrom: a.source === ArticleSource.EMAIL ? "demo@example.com" : null,
      publishedAt: a.status === ArticleStatus.PUBLISHED ? date : null,
    };
    await prisma.article.upsert({ where: { slug: a.slug }, create: { ...data, slug: a.slug }, update: data });
  }

  // Fake contact details so the header drawer and footer show something locally.
  await prisma.siteSettings.update({
    where: { id: 1 },
    data: { phone: "030000000", whatsapp: "0500000000", email: "demo@example.com", address: `${DEMO} עיר` },
  });

  const counts = {
    media: await prisma.media.count(),
    series: await prisma.series.count(),
    books: await prisma.book.count(),
    featuredBooks: await prisma.book.count({ where: { featured: true } }),
    shiurim: await prisma.shiur.count(),
    articles: await prisma.article.count(),
  };
  console.log("Demo seed done.", counts);
}

main()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
