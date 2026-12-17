// The second step (spec 6.1): a 6-digit email code, or a one-time backup code.
// Both share one counter: 5 wrong codes send the secretary back to the password screen.
import "server-only";
import { db } from "@/lib/db";
import { AUTH } from "./config";
import { backupCode, keyedHash, normalizeBackupCode, safeEqual, sixDigitCode } from "./tokens";

export type CodeResult = "ok" | "wrong" | "exhausted";

const codeHash = (userId: string, code: string) => keyedHash("email-code", `${userId}:${code}`);
const backupHash = (userId: string, code: string) => keyedHash("backup-code", `${userId}:${normalizeBackupCode(code)}`);

/**
 * A new code replaces any earlier one. Returns the plain code, to be sent and then forgotten.
 * The wrong-code count restarts only at a new login, not when a new code is requested.
 */
async function storeNewCode(userId: string, now: Date, resetAttempts: boolean): Promise<string> {
  const code = sixDigitCode();
  await db.user.update({
    where: { id: userId },
    data: {
      emailCodeHash: codeHash(userId, code),
      emailCodeExpiresAt: new Date(now.getTime() + AUTH.code.ttlMs),
      ...(resetAttempts ? { emailCodeAttempts: 0 } : {}),
    },
  });
  return code;
}

// Codes sent in the current login, and when the last one was sent: one RateLimit row per user.
const sendKey = (userId: string) => `code-send:${userId}`;

/** After a correct password: the first code of this login. */
export async function issueEmailCode(userId: string, now = new Date()): Promise<string> {
  await db.rateLimit.upsert({
    where: { key: sendKey(userId) },
    create: { key: sendKey(userId), count: 1, windowStart: now },
    update: { count: 1, windowStart: now },
  });
  return storeNewCode(userId, now, true);
}

export type ResendResult = { ok: true; code: string } | { ok: false; reason: "wait"; waitMs: number } | { ok: false; reason: "exhausted" };

/** How long until "שליחת קוד חדש" works again (0 = now). */
export async function resendWaitMs(userId: string, now = new Date()): Promise<number> {
  const row = await db.rateLimit.findUnique({ where: { key: sendKey(userId) } });
  if (!row) return 0;
  return Math.max(0, row.windowStart.getTime() + AUTH.codeSend.everyMs - now.getTime());
}

/**
 * "שליחת קוד חדש" (spec 6.1), checked here on the server: at most once a minute and 5 codes
 * per login, in one atomic statement. A new code cancels the previous one. Not a failed attempt.
 */
export async function reissueEmailCode(userId: string, now = new Date()): Promise<ResendResult> {
  const readyBefore = new Date(now.getTime() - AUTH.codeSend.everyMs);
  const updated = await db.$executeRaw`
    UPDATE "RateLimit" SET "count" = "count" + 1, "windowStart" = ${now}, "updatedAt" = ${now}
    WHERE "key" = ${sendKey(userId)} AND "windowStart" <= ${readyBefore} AND "count" < ${AUTH.codeSend.maxPerLogin}`;
  if (updated === 1) return { ok: true, code: await storeNewCode(userId, now, false) };
  const row = await db.rateLimit.findUnique({ where: { key: sendKey(userId) } });
  if (!row || row.count >= AUTH.codeSend.maxPerLogin) {
    await clearEmailCode(userId);
    return { ok: false, reason: "exhausted" };
  }
  return { ok: false, reason: "wait", waitMs: row.windowStart.getTime() + AUTH.codeSend.everyMs - now.getTime() };
}

export async function clearEmailCode(userId: string): Promise<void> {
  await db.user.update({
    where: { id: userId },
    data: { emailCodeHash: null, emailCodeExpiresAt: null, emailCodeAttempts: 0 },
  });
}

/** A wrong, malformed or expired code. On the fifth, the code is cleared and the result is "exhausted". */
export async function recordWrongCode(userId: string): Promise<CodeResult> {
  const user = await db.user.update({
    where: { id: userId },
    data: { emailCodeAttempts: { increment: 1 } },
    select: { emailCodeAttempts: true },
  });
  if (user.emailCodeAttempts < AUTH.code.maxAttempts) return "wrong";
  await clearEmailCode(userId);
  return "exhausted";
}

export async function verifyEmailCode(userId: string, code: string, now = new Date()): Promise<CodeResult> {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { emailCodeHash: true, emailCodeExpiresAt: true },
  });
  if (!user) return "exhausted";
  const valid =
    !!user.emailCodeHash &&
    !!user.emailCodeExpiresAt &&
    user.emailCodeExpiresAt > now &&
    safeEqual(user.emailCodeHash, codeHash(userId, code));
  if (!valid) return recordWrongCode(userId);
  // Single use: only the request that clears this exact hash wins.
  const used = await db.user.updateMany({
    where: { id: userId, emailCodeHash: user.emailCodeHash },
    data: { emailCodeHash: null, emailCodeExpiresAt: null, emailCodeAttempts: 0 },
  });
  return used.count === 1 ? "ok" : "wrong";
}

/** A backup code works once: it is removed from the list in the same statement that checks it. */
export async function redeemBackupCode(userId: string, code: string): Promise<CodeResult> {
  const hash = backupHash(userId, code);
  const removed = await db.$executeRaw`
    UPDATE "User" SET "recoveryCodes" = array_remove("recoveryCodes", ${hash}), "updatedAt" = now()
    WHERE "id" = ${userId} AND ${hash} = ANY("recoveryCodes")`;
  if (removed !== 1) return recordWrongCode(userId);
  await clearEmailCode(userId);
  return "ok";
}

/** Creates 10 new backup codes, replacing the old ones. Returns them in plain form, to show once. */
export async function generateBackupCodes(userId: string): Promise<string[]> {
  const codes = Array.from({ length: AUTH.backupCodeCount }, backupCode);
  await db.user.update({
    where: { id: userId },
    data: { recoveryCodes: codes.map((c) => backupHash(userId, c)) },
  });
  return codes;
}

/** First activation (or after the 2FA reset script, or when all codes were used). */
export async function needsBackupCodes(userId: string): Promise<boolean> {
  const user = await db.user.findUnique({ where: { id: userId }, select: { recoveryCodes: true } });
  return !!user && user.recoveryCodes.length === 0;
}
