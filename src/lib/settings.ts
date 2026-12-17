// Site settings for public pages (spec 6.12). Cached; the settings action in the
// dashboard calls revalidateTag("settings") after saving (spec 6.0).
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { hebrewDate } from "@/lib/hebrew-date";
import { gematriya } from "@hebcal/core";

export type PublicSettings = {
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
};

export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  cacheTag("settings");
  const s = await db.siteSettings.findUnique({
    where: { id: 1 },
    select: { phone: true, whatsapp: true, email: true, address: true },
  });
  return s ?? { phone: "", whatsapp: "", email: "", address: "" };
}

/** Current Hebrew year for the footer, e.g. "תשפ״ז" (spec 3.4). Changes at sunset on Rosh Hashana. */
export async function getCurrentHebrewYear(): Promise<string> {
  "use cache";
  cacheLife("hours");
  return gematriya(hebrewDate(new Date()).getFullYear());
}
