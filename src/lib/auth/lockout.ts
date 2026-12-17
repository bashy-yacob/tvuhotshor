// Account lock (spec 6.1): 20 failed attempts in total, from any computer, lock the account for an hour.
import "server-only";
import { db } from "@/lib/db";
import { AUTH } from "./config";

export function isLocked(user: { lockedUntil: Date | null }, now = new Date()): boolean {
  return !!user.lockedUntil && user.lockedUntil > now;
}

/**
 * Counts one failed attempt. Returns true only for the request that caused the lock,
 * so the alert email is sent once. The counter restarts after a lock.
 */
export async function recordAccountFailure(userId: string, now = new Date()): Promise<boolean> {
  const user = await db.user.update({
    where: { id: userId },
    data: { failedAttempts: { increment: 1 } },
    select: { failedAttempts: true },
  });
  if (user.failedAttempts < AUTH.account.max) return false;
  const locked = await db.user.updateMany({
    where: { id: userId, failedAttempts: { gte: AUTH.account.max } },
    data: { failedAttempts: 0, lockedUntil: new Date(now.getTime() + AUTH.account.lockMs) },
  });
  return locked.count === 1;
}

/** A successful login resets the count (spec 6.1). */
export async function resetAccountFailures(userId: string): Promise<void> {
  await db.user.update({ where: { id: userId }, data: { failedAttempts: 0, lockedUntil: null } });
}
