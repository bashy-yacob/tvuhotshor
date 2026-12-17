// Shared field rules with the messages of spec 9. Every value is trimmed first (spec 9).
// Used by the dashboard schemas on the server, and by the same forms in the browser.
import { z } from "zod";
import { copy } from "@/lib/copy";
import { normalizePhone } from "@/lib/format";

const v = copy.validation;

// Israeli phone after removing spaces, dashes and +972 (spec 9).
const PHONE = /^0(5\d{8}|[2-489]\d{7}|7\d{8})$/;
// A practical email check: one @, a dot in the domain, no spaces.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isEmail = (value: string) => EMAIL.test(value) && value.length <= 254;

/** Optional free text: trimmed, empty allowed, with a maximum length. */
export const optionalText = (label: string, max: number) => z.string().trim().max(max, v.tooLong(label, max));

/** Required free text. */
export const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, v.required(label)).max(max, v.tooLong(label, max));

/** Optional email, stored lower case. */
export const optionalEmail = () =>
  z
    .string()
    .trim()
    .toLowerCase()
    .refine((s) => s === "" || isEmail(s), v.email);

/** Required email, stored lower case. */
export const requiredEmail = (label: string) =>
  z.string().trim().toLowerCase().min(1, v.required(label)).refine(isEmail, v.email);

/** Optional Israeli phone, stored as digits only (lib/format normalizePhone). */
export const optionalPhone = () =>
  z
    .string()
    .trim()
    // Only digits, spaces, dashes, brackets and +: otherwise "abc" would normalize to "" and pass.
    .refine((s) => /^[\d\s\-+()]*$/.test(s), v.phone)
    .transform((s) => (s === "" ? "" : normalizePhone(s)))
    .refine((s) => s === "" || PHONE.test(s), v.phone);

/** "a@x.com, b@y.com" -> ["a@x.com", "b@y.com"]. Empty -> []. Duplicates removed. */
export const emailList = (label: string) =>
  z
    .string()
    .trim()
    .transform((s) => [...new Set(s.split(/[,\s;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean))])
    .refine((list) => list.every(isEmail), v.emailList(label))
    .refine((list) => list.length <= 20, v.tooLong(label, 20));

/** A whole number in a range, from a form string. */
export const intInRange = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, v.range(label, min, max))
    .transform(Number)
    .refine((n) => n >= min && n <= max, v.range(label, min, max));

/** A checkbox: present means on. */
export const checkbox = () => z.string().optional().transform((s) => s === "on");

/** First message per field, for the form. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !(key in out)) out[key] = issue.message;
  }
  return out;
}
