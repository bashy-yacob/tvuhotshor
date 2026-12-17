// Site settings and the account (spec 6.12). Ranges in "חנות" are [ברירת מחדל] in the spec.
import { z } from "zod";
import { copy } from "@/lib/copy";
import { checkbox, emailList, intInRange, optionalEmail, optionalPhone, optionalText, requiredEmail, requiredText } from "./fields";

const f = copy.settings.fields;
const a = copy.account;

export const STORE_RANGES = {
  lowStockThreshold: { min: 0, max: 100 },
  pdfMaxDownloads: { min: 1, max: 20 },
  pdfValidDays: { min: 1, max: 365 },
} as const;

export const settingsSchema = z.object({
  phone: optionalPhone(),
  whatsapp: optionalPhone(),
  email: optionalEmail(),
  address: optionalText(f.address, 200),
  hours: optionalText(f.hours, 200),
  foundedYear: optionalText(f.foundedYear, 20),
  allBooksImageId: z
    .string()
    .trim()
    .max(40)
    .transform((s) => s || null),
  notifyOrders: emailList(f.notifyOrders),
  notifyQuestions: emailList(f.notifyQuestions),
  notifyContact: emailList(f.notifyContact),
  rabbiEmail: optionalEmail().transform((s) => s || null),
  rabbiDirectQuestions: checkbox(),
  articleSenders: emailList(f.articleSenders),
  articleAutoPublish: checkbox(),
  lowStockThreshold: intInRange(f.lowStockThreshold, STORE_RANGES.lowStockThreshold.min, STORE_RANGES.lowStockThreshold.max),
  pdfMaxDownloads: intInRange(f.pdfMaxDownloads, STORE_RANGES.pdfMaxDownloads.min, STORE_RANGES.pdfMaxDownloads.max),
  pdfValidDays: intInRange(f.pdfValidDays, STORE_RANGES.pdfValidDays.min, STORE_RANGES.pdfValidDays.max),
  a11yCoordinatorName: optionalText(f.a11yName, 100).transform((s) => s || null),
  a11yPhone: optionalPhone().transform((s) => s || null),
  a11yEmail: optionalEmail().transform((s) => s || null),
});

export type SettingsInput = z.input<typeof settingsSchema>;
export type SettingsValues = z.output<typeof settingsSchema>;

export const nameSchema = z.object({ name: requiredText(a.name, 80) });

export const emailChangeSchema = z.object({
  newEmail: requiredEmail(a.newEmail),
  currentPassword: z.string().min(1, copy.validation.required(a.currentPassword)).max(200),
});

export const emailCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, a.wrongCode),
});

export const passwordChangeSchema = z
  .object({
    currentPassword: z.string().min(1, copy.validation.required(a.currentPassword)).max(200),
    newPassword: z
      .string()
      .min(10, copy.validation.tooShort(a.newPassword, 10))
      .max(200, copy.validation.tooLong(a.newPassword, 200)),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, { message: a.mismatch, path: ["confirmPassword"] });
