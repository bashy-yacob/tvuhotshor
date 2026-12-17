// Cookie names and options (spec 6.1): httpOnly, Secure, SameSite=Lax.
// The __Host- prefix makes the browser refuse them without Secure, on another path or domain.
// Browsers treat http://localhost as secure, so the same settings work in development.
import { AUTH } from "./config";

export const COOKIE = {
  session: "__Host-ts-session",
  pending: "__Host-ts-pending",
  device: "__Host-ts-device",
  emailChange: "__Host-ts-email-change",
} as const;

const base = { httpOnly: true, secure: true, sameSite: "lax", path: "/" } as const;

export const cookieOptions = {
  session: { ...base, maxAge: AUTH.session.maxAgeMs / 1000 },
  pending: { ...base, maxAge: AUTH.pendingTtlMs / 1000 },
  device: { ...base, maxAge: AUTH.trustedDeviceMs / 1000 },
  emailChange: { ...base, maxAge: AUTH.code.ttlMs / 1000 },
} as const;

/**
 * Deleting must repeat Secure and the path: browsers ignore a __Host- cookie
 * that is "deleted" without them, and the old value would stay.
 */
export const expiredCookie = { ...base, maxAge: 0 } as const;
