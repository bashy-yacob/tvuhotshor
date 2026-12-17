"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { copy } from "@/lib/copy";
import { AdminBrand } from "./AdminBrand";
import { AdminNavList } from "./AdminNavList";
import type { AdminCounts } from "./nav";

/** The menu on a narrow screen (spec 6.0): a hamburger button and a modal drawer, like the site drawer. */
export function AdminMobileNav({ counts }: { counts: AdminCounts }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pathname = usePathname();

  const open = () => {
    dialog.current?.showModal();
    document.documentElement.style.overflow = "hidden";
  };
  const close = () => dialog.current?.close();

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

  useEffect(() => {
    dialog.current?.close();
  }, [pathname]);

  return (
    <>
      <button
        type="button"
        aria-label={copy.admin.openNav}
        aria-haspopup="dialog"
        onClick={open}
        className="inline-flex size-touch cursor-pointer items-center justify-center bg-transparent text-text lg:hidden"
      >
        <Menu aria-hidden="true" className="size-6" />
      </button>
      <dialog
        ref={dialog}
        onKeyDown={trapTab}
        aria-label={copy.admin.nav}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col bg-paper p-0 text-text open:flex"
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-3">
          <AdminBrand onNavigate={close} />
          <button
            type="button"
            aria-label={copy.admin.closeNav}
            onClick={close}
            className="inline-flex size-touch cursor-pointer items-center justify-center bg-transparent text-text"
          >
            <X aria-hidden="true" className="size-6" />
          </button>
        </div>
        <nav aria-label={copy.admin.nav} className="min-h-0 flex-1 overflow-y-auto">
          <AdminNavList counts={counts} onNavigate={close} />
        </nav>
      </dialog>
    </>
  );
}
