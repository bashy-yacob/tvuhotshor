// Passwords: bcrypt, cost 12 (spec 6.1). Also used by the reset script.
import bcrypt from "bcryptjs";
import { AUTH } from "./config";

export const MIN_PASSWORD_LENGTH = 10; // spec 6.12

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, AUTH.bcryptCost);
}

let dummyHash: Promise<string> | undefined;

/**
 * Compares against the stored hash. When there is no user, compares against a dummy hash
 * so a wrong email takes as long as a wrong password, and the answer does not reveal which.
 */
export async function verifyPassword(plain: string, hash: string | null | undefined): Promise<boolean> {
  if (!hash) {
    dummyHash ??= bcrypt.hash("dummy-password-for-timing", AUTH.bcryptCost);
    await bcrypt.compare(plain, await dummyHash);
    return false;
  }
  return bcrypt.compare(plain, hash);
}
