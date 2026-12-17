"use server";
// Settings > account (spec 6.12). The name; the email, which changes only after a code sent to
// the new address; and the password, after which every other session is signed out.
// Wrong current passwords and wrong codes are limited per account (AUTH.reauth).
import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { Prisma } from "@/generated/prisma/client";
import { failed, failedWith, succeeded, type FormResult } from "@/lib/admin/form-result";
import { audit } from "@/lib/audit";
import { AUTH } from "@/lib/auth/config";
import { COOKIE, cookieOptions, expiredCookie } from "@/lib/auth/cookies";
import { createEmailChangeToken, emailChangeCodeMatches, readEmailChangeToken } from "@/lib/auth/email-change";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { requireAdmin } from "@/lib/auth/require-admin";
import { sha256, sixDigitCode } from "@/lib/auth/tokens";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { checkLimit, clearLimit, hitLimit } from "@/lib/rate-limit";
import { fieldErrors } from "@/lib/validation/fields";
import { emailChangeSchema, emailCodeSchema, nameSchema, passwordChangeSchema } from "@/lib/validation/settings";

const a = copy.account;
const reauthKey = (userId: string) => `reauth:${userId}`;
const minutes = (ms: number) => Math.max(1, Math.ceil(ms / 60_000));

export type EmailChangeResult = FormResult & { pendingEmail?: string };

/** Blocked after 5 wrong passwords or codes in 15 minutes: a message, or null when allowed. */
async function blockedMessage(userId: string): Promise<string | null> {
  const status = await checkLimit(reauthKey(userId), AUTH.reauth);
  return status.blocked ? a.tooMany(minutes(status.retryAfterMs)) : null;
}

async function checkCurrentPassword(userId: string, password: string): Promise<boolean> {
  const row = await db.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  const ok = await verifyPassword(password, row?.passwordHash);
  if (!ok) await hitLimit(reauthKey(userId), AUTH.reauth);
  return ok;
}

export async function saveName(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await requireAdmin();
  const parsed = nameSchema.safeParse({ name: formData.get("name") ?? "" });
  if (!parsed.success) return failed(fieldErrors(parsed.error));
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { name: parsed.data.name } });
    await audit({ userId: user.id, action: "update", entity: "User", entityId: user.id, before: { name: user.name }, after: { name: parsed.data.name } }, tx);
  });
  refresh(); // "שלום, {שם}" in the top bar
  return succeeded();
}

/** Step 1: the current password and the new address. Sends a code to the new address. */
export async function requestEmailChange(_prev: EmailChangeResult, formData: FormData): Promise<EmailChangeResult> {
  const user = await requireAdmin();
  const parsed = emailChangeSchema.safeParse({ newEmail: formData.get("newEmail") ?? "", currentPassword: formData.get("currentPassword") ?? "" });
  if (!parsed.success) return failed(fieldErrors(parsed.error));
  const { newEmail, currentPassword } = parsed.data;

  const blocked = await blockedMessage(user.id);
  if (blocked) return failedWith(blocked);
  if (!(await checkCurrentPassword(user.id, currentPassword))) return failed({ currentPassword: a.wrongPassword });
  if (newEmail === user.email.toLowerCase()) return failed({ newEmail: a.sameEmail });
  if (await db.user.findUnique({ where: { email: newEmail }, select: { id: true } })) return failed({ newEmail: a.emailTaken });

  const code = sixDigitCode();
  try {
    await sendEmail({ to: newEmail, subject: a.codeSubject, text: a.codeBody(code) });
  } catch (error) {
    console.error("Email-change code failed to send", error);
    return failedWith(a.sendFailed);
  }
  (await cookies()).set(COOKIE.emailChange, createEmailChangeToken(user.id, newEmail, code), cookieOptions.emailChange);
  return { pendingEmail: newEmail, at: Date.now() };
}

/** Step 2: the code from the new address. Only now the email changes. */
export async function confirmEmailChange(_prev: EmailChangeResult, formData: FormData): Promise<EmailChangeResult> {
  const user = await requireAdmin();
  const jar = await cookies();
  const pending = readEmailChangeToken(jar.get(COOKIE.emailChange)?.value);
  if (!pending || pending.userId !== user.id) {
    jar.set(COOKIE.emailChange, "", expiredCookie);
    return failedWith(a.wrongCode);
  }
  const keep = { pendingEmail: pending.newEmail };

  const blocked = await blockedMessage(user.id);
  if (blocked) return { ...failedWith(blocked), ...keep };
  const parsed = emailCodeSchema.safeParse({ code: formData.get("code") ?? "" });
  if (!parsed.success || !emailChangeCodeMatches(pending, parsed.data.code)) {
    await hitLimit(reauthKey(user.id), AUTH.reauth);
    return { ...failed({ code: a.wrongCode }), ...keep };
  }

  try {
    await db.$transaction(async (tx) => {
      await tx.user.update({ where: { id: user.id }, data: { email: pending.newEmail } });
      await audit({ userId: user.id, action: "update", entity: "User", entityId: user.id, before: { email: user.email }, after: { email: pending.newEmail } }, tx);
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      jar.set(COOKIE.emailChange, "", expiredCookie);
      return failedWith(a.emailTaken);
    }
    throw error;
  }
  jar.set(COOKIE.emailChange, "", expiredCookie);
  await clearLimit(reauthKey(user.id));
  refresh(); // the current address on the screen
  return succeeded();
}

export async function cancelEmailChange(): Promise<void> {
  await requireAdmin();
  (await cookies()).set(COOKIE.emailChange, "", expiredCookie);
}

/** spec 6.12: current password, a new one of 10+ characters, and the repeat. Signs out every other session. */
export async function changePassword(_prev: FormResult, formData: FormData): Promise<FormResult> {
  const user = await requireAdmin();
  const parsed = passwordChangeSchema.safeParse({
    currentPassword: formData.get("currentPassword") ?? "",
    newPassword: formData.get("newPassword") ?? "",
    confirmPassword: formData.get("confirmPassword") ?? "",
  });
  if (!parsed.success) return failed(fieldErrors(parsed.error));

  const blocked = await blockedMessage(user.id);
  if (blocked) return failedWith(blocked);
  if (!(await checkCurrentPassword(user.id, parsed.data.currentPassword))) return failed({ currentPassword: a.wrongPassword });

  const token = (await cookies()).get(COOKIE.session)?.value;
  const currentHash = token ? sha256(token) : "";
  const passwordHash = await hashPassword(parsed.data.newPassword);
  await db.$transaction(async (tx) => {
    await tx.user.update({ where: { id: user.id }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: user.id, NOT: { tokenHash: currentHash } } });
    await audit({ userId: user.id, action: "password_change", entity: "User", entityId: user.id }, tx);
  });
  await clearLimit(reauthKey(user.id));
  return succeeded();
}
