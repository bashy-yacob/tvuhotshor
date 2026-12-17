// WhatsApp links (spec 3.4, 3.5). The only external links besides Kol Halashon
// and the payment page (spec 2.6).
import { normalizePhone } from "@/lib/format";

/** Israeli phone (any format) -> international digits for wa.me: 0521234567 -> 972521234567. */
export function toInternationalPhone(phone: string): string {
  const digits = normalizePhone(phone);
  return digits.startsWith("0") ? `972${digits.slice(1)}` : digits;
}

/** Chat with the institute, with a prepared message (spec 3.4). */
export function whatsappChatUrl(phone: string, text: string): string {
  return `https://wa.me/${toInternationalPhone(phone)}?text=${encodeURIComponent(text)}`;
}

/** Share a page (spec 3.5): "{title} – תבואות שור\n{url}". */
export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
