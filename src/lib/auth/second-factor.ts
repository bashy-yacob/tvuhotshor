// The second step (spec 6.1): a 6-digit email code, or a one-time backup code.
// Both share one counter: 5 wrong codes send the secretary back to the password screen.
import "server-only";
import { db } from "@/lib/db";
import { AUTH } from "./config";
import { backupCode, keyedHash, normalizeBackupCode, safeEqual, sixDigitCode } from "./tokens";

export type CodeResult = "ok" | "wrong" | "exhausted";

const codeHash = (userId: string, code: string) => keyedHash("email-code", `${userId}:${code}`);
const backupHash = (userId: string, code: string) => keyedHash("backup-code", `${userId}:${normalizeBackupCode(code)}`);

/** A new code replaces any earlier one. Returns the plain code, to be sent and then forgotten. */
export async function issueEmailCode(userId: string, now = new Date()): Promise<string> {
  const code = sixDigitCode();
  await db.user.update({
    where: { id: userId },
    data: {
      emailCodeHash: codeHash(userId, code),
      emailCodeExpiresAt: new Date(now.getTime() + AUTH.code.ttlMs),
      emailCodeAttempts: 0,
    },
  });
  return code;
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
