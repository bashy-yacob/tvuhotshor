"use server";
// Settings (spec 6.12). requireAdmin first, Zod on the server, AuditLog with before and after,
// and the public site refreshed at once (spec 6.0).
import { failed, failedWith, succeeded, type FormResult } from "@/lib/admin/form-result";
import { audit } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/require-admin";
import { refreshPublic } from "@/lib/cache";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import { fieldErrors } from "@/lib/validation/fields";
import { settingsSchema } from "@/lib/validation/settings";

const FIELDS = Object.keys(settingsSchema.shape) as (keyof typeof settingsSchema.shape)[];

export async function saveSettings(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await requireAdmin();

  const raw: Record<string, string> = {};
  for (const key of FIELDS) {
    const value = formData.get(key);
    raw[key] = typeof value === "string" ? value : "";
  }
  const parsed = settingsSchema.safeParse(raw);
  if (!parsed.success) return failed(fieldErrors(parsed.error));
  const data = parsed.data;

  if (data.allBooksImageId) {
    const image = await db.media.findFirst({ where: { id: data.allBooksImageId, kind: "IMAGE", isPrivate: false }, select: { id: true } });
    if (!image) return failed({ allBooksImageId: copy.validation.serverError });
  }

  try {
    await db.$transaction(async (tx) => {
      const before = await tx.siteSettings.upsert({ where: { id: 1 }, create: { id: 1 }, update: {} });
      const after = await tx.siteSettings.update({ where: { id: 1 }, data });
      const pick = (row: typeof before) => Object.fromEntries(FIELDS.map((k) => [k, row[k]]));
      await audit({ userId: user.id, action: "update", entity: "SiteSettings", entityId: "1", before: pick(before), after: pick(after) }, tx);
    });
  } catch (error) {
    console.error("Saving settings failed", error);
    return failedWith(copy.validation.serverError);
  }

  // Contact details are in the header and footer of every page; the "all books" image is on the home page.
  refreshPublic("settings", "home");
  return succeeded();
}
