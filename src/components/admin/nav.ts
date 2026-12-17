import { copy } from "@/lib/copy";

export type AdminCounterKey = "orders" | "articles" | "questions" | "messages";
export type AdminCounts = Record<AdminCounterKey, number>;

/** The dashboard menu, in the order of spec 6.0. */
export const adminNav: { href: string; label: string; counter?: AdminCounterKey; separated?: boolean }[] = [
  { href: "/admin", label: copy.admin.sections.home },
  { href: "/admin/orders", label: copy.admin.sections.orders, counter: "orders" },
  { href: "/admin/books", label: copy.admin.sections.books },
  { href: "/admin/shiurim", label: copy.admin.sections.shiurim },
  { href: "/admin/articles", label: copy.admin.sections.articles, counter: "articles" },
  { href: "/admin/categories", label: copy.admin.sections.categories },
  { href: "/admin/series", label: copy.admin.sections.series },
  { href: "/admin/questions", label: copy.admin.sections.questions, counter: "questions" },
  { href: "/admin/messages", label: copy.admin.sections.messages, counter: "messages" },
  { href: "/admin/home", label: copy.admin.sections.homePage },
  { href: "/admin/about", label: copy.admin.sections.about },
  { href: "/admin/shipping", label: copy.admin.sections.shipping },
  { href: "/admin/media", label: copy.admin.sections.media },
  { href: "/admin/settings", label: copy.admin.sections.settings },
  // Last, after a separator (spec 6.0).
  { href: "/admin/log", label: copy.admin.sections.log, separated: true },
];

export function isAdminCurrent(pathname: string, href: string): boolean {
  return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
}
