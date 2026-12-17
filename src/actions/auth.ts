"use server";
// Login, second step and logout (spec 6.1). Every input goes through Zod here, on the server.
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { audit } from "@/lib/audit";
import { AUTH } from "@/lib/auth/config";
import { COOKIE, cookieOptions, expiredCookie } from "@/lib/auth/cookies";
import { clientIp, ipHash } from "@/lib/auth/ip";
import { isLocked, recordAccountFailure, resetAccountFailures } from "@/lib/auth/lockout";
import { verifyPassword } from "@/lib/auth/password";
import { createPendingToken, readPendingToken } from "@/lib/auth/pending";
import {
  generateBackupCodes,
  issueEmailCode,
  needsBackupCodes,
  recordWrongCode,
  reissueEmailCode,
  redeemBackupCode,
  verifyEmailCode,
  type CodeResult,
} from "@/lib/auth/second-factor";
import { createSession, deleteSession } from "@/lib/auth/session";
import { sha256 } from "@/lib/auth/tokens";
import { createTrustedDevice, isTrustedDevice } from "@/lib/auth/trusted-device";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import { sendEmail } from "@/lib/email/send";
import { checkLimit, hitLimit } from "@/lib/rate-limit";
import { backupCodeSchema, codeSchema, loginSchema } from "@/lib/validation/auth";

export type FormState = {
  error?: string;
  backupCodes?: string[];
  /** When the server answered (ms), so the screen shows the newest message only. */
  at?: number;
  /** After "שליחת קוד חדש": how long until the link works again. */
  resendWaitMs?: number;
};

const ipKey = (hash: string) => `login:${hash}`;
const minutes = (ms: number) => Math.max(1, Math.ceil(ms / 60_000));

async function requestIpHash(): Promise<string> {
  return ipHash(clientIp(await headers()));
}

/** One failed attempt: counted for this computer and, if the account exists, for the account. */
async function countFailure(ipH: string, userId: string | null, email: string | null): Promise<void> {
  await hitLimit(ipKey(ipH), AUTH.ip);
  await audit({ action: "login_failed", entity: "User", entityId: userId, ipHash: ipH });
  if (!userId || !email) return;
  const lockedNow = await recordAccountFailure(userId);
  if (!lockedNow) return;
  await audit({ action: "lockout", entity: "User", entityId: userId, ipHash: ipH });
  const recipients = new Set([email, process.env.ADMIN_ALERT_EMAIL].filter((to): to is string => !!to));
  for (const to of recipients) {
    try {
      await sendEmail({ to, subject: copy.authEmail.lockSubject, text: copy.authEmail.lockBody });
    } catch (error) {
      console.error("Lock alert email failed", error);
    }
  }
}

async function startSession(userId: string, ipH: string, remember: boolean): Promise<void> {
  const store = await cookies();
  await resetAccountFailures(userId);
  store.set(COOKIE.session, await createSession(userId), cookieOptions.session);
  if (remember) store.set(COOKIE.device, await createTrustedDevice(userId), cookieOptions.device);
  store.set(COOKIE.pending, "", expiredCookie);
  await audit({ userId, action: "login", entity: "User", entityId: userId, ipHash: ipH });
}

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const ipH = await requestIpHash();
  const limit = await checkLimit(ipKey(ipH), AUTH.ip);
  if (limit.blocked) return { error: copy.auth.tooManyAttempts(minutes(limit.retryAfterMs)) };

  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) {
    await countFailure(ipH, null, null);
    return { error: copy.auth.wrongCredentials };
  }
  const { email, password } = parsed.data;
  const user = await db.user.findUnique({ where: { email }, select: { id: true, email: true, passwordHash: true, lockedUntil: true } });
  const passwordOk = await verifyPassword(password, user?.passwordHash);

  // A locked account answers like a wrong password (decision 2 in the 0.5 plan).
  if (user && isLocked(user)) {
    await hitLimit(ipKey(ipH), AUTH.ip);
    await audit({ action: "login_failed", entity: "User", entityId: user.id, after: { reason: "locked" }, ipHash: ipH });
    return { error: copy.auth.wrongCredentials };
  }
  if (!user || !passwordOk) {
    await countFailure(ipH, user?.id ?? null, user?.email ?? null);
    const after = await checkLimit(ipKey(ipH), AUTH.ip);
    return { error: after.blocked ? copy.auth.tooManyAttempts(minutes(after.retryAfterMs)) : copy.auth.wrongCredentials };
  }

  const store = await cookies();
  if (await isTrustedDevice(user.id, store.get(COOKIE.device)?.value)) {
    await startSession(user.id, ipH, false);
    redirect("/admin");
  }

  const code = await issueEmailCode(user.id);
  let sent = true;
  try {
    await sendEmail({ to: user.email, subject: copy.authEmail.codeSubject, text: copy.authEmail.codeBody(code) });
  } catch (error) {
    console.error("Login code email failed", error);
    sent = false;
  }
  // The password was right, so the code screen opens either way: without the email,
  // a backup code still works (spec 6.1).
  store.set(COOKIE.pending, createPendingToken(user.id), cookieOptions.pending);
  redirect(sent ? "/admin/login" : "/admin/login?sent=0");
}

async function finishSecondStep(userId: string, result: CodeResult, remember: boolean): Promise<FormState> {
  const ipH = await requestIpHash();
  if (result === "wrong") return { error: copy.auth.wrongCode, at: Date.now() };
  if (result === "exhausted") {
    // 5 wrong codes: back to the password screen, counted as one failed login (decision 3).
    (await cookies()).set(COOKIE.pending, "", expiredCookie);
    const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
    await countFailure(ipH, user ? userId : null, user?.email ?? null);
    redirect("/admin/login");
  }
  await startSession(userId, ipH, remember);
  if (await needsBackupCodes(userId)) {
    const backupCodes = await generateBackupCodes(userId);
    await audit({ userId, action: "backup_codes", entity: "User", entityId: userId, ipHash: ipH });
    return { backupCodes };
  }
  redirect("/admin");
}

async function pendingUser(): Promise<string> {
  const userId = readPendingToken((await cookies()).get(COOKIE.pending)?.value);
  if (!userId) redirect("/admin/login");
  return userId;
}

export async function verifyCodeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await pendingUser();
  const parsed = codeSchema.safeParse({ code: formData.get("code"), remember: formData.get("remember") ?? undefined });
  if (!parsed.success) return finishSecondStep(userId, await recordWrongCode(userId), false);
  return finishSecondStep(userId, await verifyEmailCode(userId, parsed.data.code), !!parsed.data.remember);
}

export async function verifyBackupCodeAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const userId = await pendingUser();
  const parsed = backupCodeSchema.safeParse({ code: formData.get("code"), remember: formData.get("remember") ?? undefined });
  if (!parsed.success) return finishSecondStep(userId, await recordWrongCode(userId), false);
  return finishSecondStep(userId, await redeemBackupCode(userId, parsed.data.code), !!parsed.data.remember);
}

/**
 * "שליחת קוד חדש" (spec 6.1). The limits (once a minute, 5 codes per login) are checked
 * on the server in reissueEmailCode. Not counted as a failed attempt.
 */
export async function resendCodeAction(): Promise<FormState> {
  const userId = await pendingUser();
  const result = await reissueEmailCode(userId);
  if (!result.ok && result.reason === "exhausted") {
    (await cookies()).set(COOKIE.pending, "", expiredCookie);
    redirect("/admin/login");
  }
  if (!result.ok) return { resendWaitMs: result.waitMs, at: Date.now() };
  const user = await db.user.findUnique({ where: { id: userId }, select: { email: true } });
  try {
    if (!user) throw new Error("User not found.");
    await sendEmail({ to: user.email, subject: copy.authEmail.codeSubject, text: copy.authEmail.codeBody(result.code) });
  } catch (error) {
    console.error("Login code email failed", error);
    return { error: copy.auth.codeSendFailed, resendWaitMs: AUTH.codeSend.everyMs, at: Date.now() };
  }
  return { resendWaitMs: AUTH.codeSend.everyMs, at: Date.now() };
}

/** "חזרה למסך הכניסה": drops the pending step. */
export async function cancelLoginAction(): Promise<void> {
  (await cookies()).set(COOKIE.pending, "", expiredCookie);
  redirect("/admin/login");
}

export async function logoutAction(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE.session)?.value;
  if (token) {
    const session = await db.session.findUnique({ where: { tokenHash: sha256(token) }, select: { userId: true } });
    await deleteSession(token);
    if (session) await audit({ userId: session.userId, action: "logout", entity: "User", entityId: session.userId, ipHash: await requestIpHash() });
  }
  store.set(COOKIE.session, "", expiredCookie);
  redirect("/admin/login");
}
