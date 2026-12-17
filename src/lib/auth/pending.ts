// The step between a correct password and the code (spec 6.1).
// A signed value: user id and expiry. It allows nothing except checking a code.
import { createHmac } from "node:crypto";
import { AUTH } from "./config";
import { authSecret, safeEqual } from "./tokens";

function sign(payload: string): string {
  return createHmac("sha256", authSecret()).update(`pending:${payload}`).digest("base64url");
}

export function createPendingToken(userId: string, now = new Date()): string {
  const payload = `${userId}.${now.getTime() + AUTH.pendingTtlMs}`;
  return `${payload}.${sign(payload)}`;
}

/** Returns the user id, or null when the value is forged, damaged or expired. */
export function readPendingToken(token: string | undefined, now = new Date()): string | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [userId, expires, signature] = parts as [string, string, string];
  if (!safeEqual(signature, sign(`${userId}.${expires}`))) return null;
  if (!(Number(expires) > now.getTime())) return null;
  return userId;
}
