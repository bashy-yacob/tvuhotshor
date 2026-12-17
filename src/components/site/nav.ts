import { copy } from "@/lib/copy";

export type NavItem = { href: string; label: string };

// spec 3.2: right side, then left side of the desktop header.
export const navStart: NavItem[] = [
  { href: "/about", label: copy.nav.about },
  { href: "/books", label: copy.nav.books },
  { href: "/shiurim", label: copy.nav.shiurim },
];
export const navEnd: NavItem[] = [
  { href: "/articles", label: copy.nav.articles },
  { href: "/ask", label: copy.nav.ask },
  { href: "/contact", label: copy.nav.contact },
];

// spec 3.3: the mobile drawer adds "בית".
export const navDrawer: NavItem[] = [{ href: "/", label: copy.nav.home }, ...navStart, ...navEnd];

// spec 3.4: footer column 2.
export const navFooter: NavItem[] = [
  ...navDrawer,
  { href: "/terms", label: copy.nav.terms },
  { href: "/privacy", label: copy.nav.privacy },
  { href: "/accessibility", label: copy.nav.accessibility },
];

/** The current page: exact match for "/", otherwise the section and its sub-pages. */
export function isCurrent(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
