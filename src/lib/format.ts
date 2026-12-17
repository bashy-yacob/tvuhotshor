// Display formats from spec 2.1: price, phone, shiur duration.
import { copy } from "@/lib/copy";

const NBSP = " ";

/**
 * Price from agorot: whole shekels when there are no agorot, otherwise 2 digits,
 * then a non-breaking space and ₪. 6800 -> "68 ₪", 7250 -> "72.50 ₪".
 */
export function formatPrice(agorot: number): string {
  if (!Number.isSafeInteger(agorot)) {
    throw new RangeError(`formatPrice expects whole agorot, got ${agorot}.`);
  }
  const hasAgorot = agorot % 100 !== 0;
  const number = new Intl.NumberFormat("he-IL", {
    minimumFractionDigits: hasAgorot ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(agorot / 100);
  return `${number}${NBSP}₪`;
}

/** Phone as stored: digits only. An international 972 prefix becomes a leading 0. */
export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, "");
  return digits.startsWith("972") ? `0${digits.slice(3)}` : digits;
}

/**
 * Phone for display, with a hyphen after the area code:
 * mobile and 07x (10 digits) -> "052-1234567", landline (9 digits) -> "03-5741234".
 * Anything else is returned as digits, unchanged.
 */
export function formatPhone(stored: string): string {
  const digits = normalizePhone(stored);
  if (digits.length === 10 && /^0[57]/.test(digits)) {
    return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  }
  if (digits.length === 9 && digits.startsWith("0")) {
    return `${digits.slice(0, 2)}-${digits.slice(2)}`;
  }
  return digits;
}

/** Shiur duration: whole minutes, then "דק׳". 42 -> "42 דק׳". */
export function formatDuration(minutes: number): string {
  if (!Number.isInteger(minutes)) {
    throw new RangeError(`formatDuration expects whole minutes, got ${minutes}.`);
  }
  return `${minutes} ${copy.format.minutes}`;
}

/** File size for the dashboard: "350KB", "1.2MB" (the unit style of the spec 9 messages). */
export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))}KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)}MB`;
}
