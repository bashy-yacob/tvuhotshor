// Random tokens and keyed hashes. Nothing here is stored or logged in plain form.
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

/** AUTH_SECRET signs the pending-login cookie and keys every hash below (codes, IPs). */
export function authSecret(): string {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("AUTH_SECRET is not set or shorter than 32 characters.");
  }
  return secret;
}

/** 256 random bits, URL safe. Used for session and trusted-device cookies. */
export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

/** For random tokens: a plain SHA-256 is enough, since the token itself has 256 bits. */
export function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** For short secrets (6-digit codes, backup codes, IPs): keyed, so a leaked table cannot be brute-forced. */
export function keyedHash(purpose: string, value: string): string {
  return createHmac("sha256", authSecret()).update(`${purpose}:${value}`).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export function sixDigitCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

// No 0/O, 1/I/L: the codes are copied by hand.
const BACKUP_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A backup code shown as XXXXX-XXXXX (about 49 bits). */
export function backupCode(): string {
  let out = "";
  for (let i = 0; i < 10; i++) out += BACKUP_ALPHABET[randomInt(0, BACKUP_ALPHABET.length)];
  return `${out.slice(0, 5)}-${out.slice(5)}`;
}

/** Spaces, dashes and lower case are forgiven when a backup code is typed. */
export function normalizeBackupCode(input: string): string {
  return input.replace(/[\s-]/g, "").toUpperCase();
}
