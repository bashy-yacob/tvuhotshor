// "Remember this computer for 30 days" (spec 6.1): skips the code, never the password.
import "server-only";
import { db } from "@/lib/db";
import { AUTH } from "./config";
import { newToken, sha256 } from "./tokens";

export async function createTrustedDevice(userId: string, now = new Date()): Promise<string> {
  const token = newToken();
  await db.trustedDevice.create({
    data: { userId, tokenHash: sha256(token), expiresAt: new Date(now.getTime() + AUTH.trustedDeviceMs) },
  });
  return token;
}

export async function isTrustedDevice(userId: string, token: string | undefined, now = new Date()): Promise<boolean> {
  if (!token) return false;
  const device = await db.trustedDevice.findUnique({ where: { tokenHash: sha256(token) } });
  return !!device && device.userId === userId && device.expiresAt > now;
}

/** "Cancel all remembered computers" on the account screen (spec 6.1, built in 1.1). */
export async function revokeAllTrustedDevices(userId: string): Promise<number> {
  const { count } = await db.trustedDevice.deleteMany({ where: { userId } });
  return count;
}
