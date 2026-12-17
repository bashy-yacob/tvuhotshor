// Base seed (npm run db:seed). The only seed that ever runs in production.
// Idempotent and non-destructive: existing rows are never overwritten,
// so a second run does not undo anything the secretary changed.
import bcrypt from "bcryptjs";
import { z } from "zod";
import { CategoryType } from "../src/generated/prisma/client";
import { createSeedClient, tiptapDoc } from "./seed-client";

const env = z
  .object({
    SEED_ADMIN_EMAIL: z.email(),
    SEED_ADMIN_PASSWORD: z.string().min(10), // spec 6.12: at least 10 characters
  })
  .parse(process.env);

const prisma = createSeedClient();

// Spec 6.6.
const categories: { type: CategoryType; name: string; slug: string }[] = [
  { type: CategoryType.BOOKS, name: "שחיטה", slug: "shechita" },
  { type: CategoryType.BOOKS, name: "טרפות", slug: "treifot" },
  { type: CategoryType.BOOKS, name: "קונטרסים", slug: "kuntresim" },
  { type: CategoryType.ARTICLES, name: "שחיטה", slug: "shechita" },
  { type: CategoryType.ARTICLES, name: "טרפות", slug: "treifot" },
  { type: CategoryType.ARTICLES, name: "קונטרסים", slug: "kuntresim" },
  { type: CategoryType.ARTICLES, name: "כללי", slug: "general" },
];

// Spec 8: two example methods, inactive. Fixed ids keep the upsert stable.
// Prices are placeholders until spec 12 (shipping prices) is closed.
const shippingMethods = [
  {
    id: "seed-shipping-pickup",
    name: "איסוף עצמי",
    description: "[כתובת ושעות האיסוף]",
    price: 0,
    requiresAddress: false,
    sortOrder: 0,
  },
  {
    id: "seed-shipping-delivery",
    name: "משלוח עד הבית",
    description: "[פרטי המשלוח]",
    price: 0,
    requiresAddress: true,
    sortOrder: 1,
  },
];

async function main() {
  const email = env.SEED_ADMIN_EMAIL.toLowerCase();
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (!existingUser) {
    await prisma.user.create({
      data: {
        email,
        name: "[שם המזכירה]",
        passwordHash: await bcrypt.hash(env.SEED_ADMIN_PASSWORD, 12),
      },
    });
  }

  for (const c of categories) {
    await prisma.category.upsert({
      where: { type_slug: { type: c.type, slug: c.slug } },
      create: { ...c, sortOrder: categories.filter((x) => x.type === c.type).indexOf(c) },
      update: {},
    });
  }

  for (const m of shippingMethods) {
    await prisma.shippingMethod.upsert({
      where: { id: m.id },
      create: { ...m, active: false },
      update: {},
    });
  }

  await prisma.siteSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });

  // Spec 4.1 defaults.
  await prisma.homePage.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      heroEyebrow: "בית מדרש והוצאת ספרים",
      heroTitle: "תבואות שור",
      heroName: "הרה\"ג יצחק אליעזר יאקאב שליט״א",
      heroText:
        "בירור הלכה למעשה, שיעורי עיון וחיבורים יסודיים בהלכות שחיטה וטרפות, מראשונים ועד פוסקי זמננו, בבהירות ובסדר.",
      aboutEyebrow: "על הרב והמכון",
      aboutTitle: "מכון תבואות שור",
      aboutText:
        "מכון תבואות שור עוסק בבירור הלכות שחיטה וטרפות למעשה, בשיעורי עיון ובהוצאת חיבורים מאת הרה\"ג יצחק אליעזר יאקאב שליט״א.",
    },
    update: {},
  });

  // Spec 4.2: H1 is the Rabbi's name; the bio comes from the secretary.
  await prisma.aboutPage.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      title: "הרה\"ג יצחק אליעזר יאקאב שליט״א",
      bio: tiptapDoc("[ביוגרפיה של הרב]"),
    },
    update: {},
  });

  const counts = {
    users: await prisma.user.count(),
    categories: await prisma.category.count(),
    shippingMethods: await prisma.shippingMethod.count(),
    siteSettings: await prisma.siteSettings.count(),
    homePage: await prisma.homePage.count(),
    aboutPage: await prisma.aboutPage.count(),
  };
  console.log(`Base seed done${existingUser ? " (user already existed, left unchanged)" : ""}.`, counts);
}

main()
  .catch((e: unknown) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
