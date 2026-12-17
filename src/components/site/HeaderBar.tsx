"use client";

import { Menu, Search, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Container } from "@/components/ui/Container";
import { copy } from "@/lib/copy";
import { CartLink } from "./CartLink";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";
import { navEnd, navStart } from "./nav";

type Props = { phone: string; whatsappUrl: string; cartCount: number };

const desktopLink =
  "inline-flex min-h-touch items-center border-b-2 border-transparent py-2.5 font-heading text-nav no-underline hover:opacity-85";

const iconButton =
  "inline-flex size-touch items-center justify-center bg-transparent text-text cursor-pointer";

/**
 * spec 3.2 (desktop, from 1024px) and 3.3 (mobile). Sticky, on mobile too.
 * Its height is published as --site-header-h, so in-page links (and Tab focus)
 * stop below it instead of under it (see globals.css).
 */
export function HeaderBar({ phone, whatsappUrl, cartCount }: Props) {
  const [searchOpen, setSearchOpen] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  const searchId = useId();
  const inputId = useId();
  const header = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty("--site-header-h", `${el.offsetHeight}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--site-header-h");
    };
  }, []);

  function toggleSearch(button: HTMLButtonElement) {
    opener.current = button;
    setSearchOpen((open) => {
      if (!open) requestAnimationFrame(() => document.getElementById(inputId)?.focus());
      return !open;
    });
  }

  function closeSearch() {
    setSearchOpen(false);
    opener.current?.focus();
  }

  const searchToggle = (
    <button
      type="button"
      aria-expanded={searchOpen}
      aria-controls={searchId}
      aria-label={searchOpen ? copy.header.closeSearch : copy.header.openSearch}
      onClick={(e) => toggleSearch(e.currentTarget)}
      className={iconButton}
    >
      {searchOpen ? <X aria-hidden="true" className="size-5.5" /> : <Search aria-hidden="true" className="size-5.5" />}
    </button>
  );

  return (
    <header ref={header} className="sticky top-0 z-40 border-b-[3px] border-double border-text bg-bg lg:border-b lg:border-solid lg:border-line">
      <Container className="hidden pt-3.5 lg:block">
        {/* Desktop: three columns, double rule under them. */}
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-8 gap-y-2 border-b-[3px] border-double border-text pb-3 lg:grid">
          <nav aria-label={copy.header.mainNavStart} className="flex flex-wrap gap-x-6.5 justify-self-start">
            {navStart.map((item) => (
              <NavLink key={item.href} href={item.href} className={desktopLink} currentClassName="border-gold">
                {item.label}
              </NavLink>
            ))}
          </nav>
          <Logo size="desktop" />
          <nav aria-label={copy.header.mainNavEnd} className="flex flex-wrap items-center gap-x-6.5 justify-self-end">
            {navEnd.map((item) => (
              <NavLink key={item.href} href={item.href} className={desktopLink} currentClassName="border-gold">
                {item.label}
              </NavLink>
            ))}
            {searchToggle}
            <CartLink count={cartCount} className="text-nav" />
          </nav>
        </div>
      </Container>

      {/* Mobile: menu button on the right, logo, search, cart; full-width double rule. */}
      <div className="grid grid-cols-[auto_1fr_auto_auto] items-center gap-x-1 px-3 py-2 lg:hidden">
        <MobileMenu phone={phone} whatsappUrl={whatsappUrl} openLabel={copy.header.openMenu}>
          <Menu aria-hidden="true" className="size-6.5" />
        </MobileMenu>
        <Logo size="mobile" />
        {searchToggle}
        <CartLink count={cartCount} className="text-base" />
      </div>

      {/* Search field under the header; Enter goes to /search?q= (spec 3.2). */}
      <div id={searchId} hidden={!searchOpen} className="border-t border-line bg-surface">
        <Container className="py-4">
          <form
            role="search"
            action="/search"
            className="flex flex-wrap items-center gap-x-4 gap-y-2"
            onKeyDown={(e) => {
              if (e.key === "Escape") closeSearch();
            }}
          >
            <label htmlFor={inputId} className="font-heading text-nav font-bold">
              {copy.header.searchLabel}
            </label>
            <input
              id={inputId}
              name="q"
              type="search"
              required
              className="min-h-touch min-w-0 flex-[1_1_240px] rounded-btn border border-muted bg-paper px-4 text-base text-text"
            />
            <button
              type="submit"
              className="min-h-touch cursor-pointer rounded-btn bg-accent px-6 font-semibold text-on-accent"
            >
              {copy.header.searchSubmit}
            </button>
          </form>
        </Container>
      </div>
    </header>
  );
}
