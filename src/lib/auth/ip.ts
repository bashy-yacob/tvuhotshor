// The visitor's IP, kept only as a keyed hash (spec 6.1, 6.13).
import { keyedHash } from "./tokens";

type HeaderReader = { get(name: string): string | null };

/**
 * On Netlify, x-nf-client-connection-ip is set by the platform and cannot be forged.
 * x-forwarded-for is trusted only off Netlify (local development).
 */
export function clientIp(headers: HeaderReader): string {
  const netlify = headers.get("x-nf-client-connection-ip");
  if (netlify) return netlify.trim();
  if (process.env.NETLIFY) return "unknown";
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

export function ipHash(ip: string): string {
  return keyedHash("ip", ip).slice(0, 32);
}
