"use client";

import { ArrowLeft, MessageCircle, Phone, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { copy } from "@/lib/copy";
import { formatPhone } from "@/lib/format";
import { Logo } from "./Logo";
import { NavLink } from "./NavLink";
import { navDrawer } from "./nav";

type Props = { phone: string; whatsappUrl: string; openLabel: string; children: ReactNode };

/**
 * Full-screen drawer (spec 3.3), built on a modal <dialog>: focus stays inside,
 * Esc closes it, and focus returns to the menu button. The page behind does not scroll.
 * Closes on X, on Esc and on any link.
 */
export function MobileMenu({ phone, whatsappUrl, openLabel, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  const open = () => {
    dialog.current?.showModal();
    document.documentElement.style.overflow = "hidden";
  };
  const close = () => dialog.current?.close();

  // Keep Tab inside the drawer: from the last item back to the first, and the reverse.
  const trapTab = (e: KeyboardEvent<HTMLDialogElement>) => {
    if (e.key !== "Tab" || !dialog.current) return;
    const items = dialog.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])");
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onClose = () => {
      document.documentElement.style.overflow = "";
    };
    el.addEventListener("close", onClose);
    return () => el.removeEventListener("close", onClose);
  }, []);

  // Navigating elsewhere closes the drawer.
  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        aria-label={openLabel}
        aria-haspopup="dialog"
        onClick={open}
        className="inline-flex size-touch cursor-pointer items-center justify-center bg-transparent text-text"
      >
        {children}
      </button>

      <dialog
        ref={dialog}
        onKeyDown={trapTab}
        aria-label={copy.header.mobileNav}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col bg-bg p-0 text-text open:flex"
      >
        <div className="grid grid-cols-[auto_1fr_auto] items-center border-b-[3px] border-double border-text px-3 py-2">
          <button
            type="button"
            aria-label={copy.header.closeMenu}
            onClick={close}
            className="inline-flex size-touch cursor-pointer items-center justify-center bg-transparent text-text"
          >
            <X aria-hidden="true" className="size-6.5" />
          </button>
          <Logo size="mobile" onClick={close} />
          <span className="w-touch" />
        </div>

        <nav aria-label={copy.header.mobileNav} className="flex-1 overflow-y-auto px-6 py-2">
          <ul className="m-0 list-none p-0">
            {navDrawer.map((item) => (
              <li key={item.href} className="border-b border-line">
                <NavLink
                  href={item.href}
                  onClick={close}
                  className="flex min-h-14 items-center justify-between font-heading text-drawer no-underline"
                  currentClassName="font-bold text-accent"
                >
                  {item.label}
                  <ArrowLeft aria-hidden="true" className="size-4.5 text-muted" />
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {(whatsappUrl || phone) && (
          <div className="flex flex-col gap-3 border-t border-line px-6 pt-5 pb-7">
            {whatsappUrl && (
              <a href={whatsappUrl} target="_blank" rel="noopener" className={buttonClasses("primary", "w-full")}>
                <MessageCircle aria-hidden="true" className="size-5" />
                {copy.header.whatsapp}
                <span className="sr-only">{copy.a11y.newTab}</span>
              </a>
            )}
            {phone && (
              <a href={`tel:${phone}`} className={buttonClasses("secondary", "w-full")}>
                <Phone aria-hidden="true" className="size-5" />
                <span className="sr-only">{copy.header.phone}</span>
                <bdi dir="ltr">{formatPhone(phone)}</bdi>
              </a>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
