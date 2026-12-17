// Changing the secretary's email (spec 6.12): it takes effect only after a code sent to the
// new address. Nothing is stored in the database until then: the pending change lives in a
// signed, httpOnly cookie for 10 minutes, holding the new address and a keyed hash of the code.
import { createHmac } from "node:crypto";
import { AUTH } from "./config";
import { authSecret, keyedHash, safeEqual } from "./tokens";

export const EMAIL_CHANGE_TTL_MS = AUTH.code.ttlMs;

function sign(payload: string): string {
  return createHmac("sha256", authSecret()).update(`email-change:${payload}`).digest("base64url");
}

const codeHash = (userId: string, email: string, code: string) => keyedHash("email-change-code", `${userId}:${email}:${code}`);

export function createEmailChangeToken(userId: string, newEmail: string, code: string, now = new Date()): string {
  const email = Buffer.from(newEmail, "utf8").toString("base64url");
  const payload = `${userId}.${email}.${now.getTime() + EMAIL_CHANGE_TTL_MS}.${codeHash(userId, newEmail, code)}`;
  return `${payload}.${sign(payload)}`;
}

export type PendingEmailChange = { userId: string; newEmail: string; codeHash: string };

/** The pending change, or null when the value is forged, damaged or expired. */
export function readEmailChangeToken(token: string | undefined, now = new Date()): PendingEmailChange | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 5) return null;
  const [userId, email, expires, hash, signature] = parts as [string, string, string, string, string];
  if (!safeEqual(signature, sign(`${userId}.${email}.${expires}.${hash}`))) return null;
  if (!(Number(expires) > now.getTime())) return null;
  return { userId, newEmail: Buffer.from(email, "base64url").toString("utf8"), codeHash: hash };
}

export function emailChangeCodeMatches(pending: PendingEmailChange, code: string): boolean {
  return safeEqual(pending.codeHash, codeHash(pending.userId, pending.newEmail, code));
}
