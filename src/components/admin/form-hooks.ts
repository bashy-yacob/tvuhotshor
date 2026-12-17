"use client";
// Shared behavior of dashboard forms (spec 6.0).
import { useEffect, type RefObject } from "react";
import { copy } from "@/lib/copy";

/**
 * "יש שינויים שלא נשמרו. לצאת בלי לשמור?" when leaving with unsaved changes:
 * links inside the site ask with this text; closing the tab or reloading gets the browser's own prompt
 * (browsers do not allow custom text there).
 */
export function useLeaveGuard(dirty: boolean): void {
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin || (url.pathname === window.location.pathname && url.hash)) return;
      if (!window.confirm(copy.admin.form.leaveConfirm)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);
}

/** After a failed save, focus moves to the first field with an error (spec 6.0). */
export function useFocusFirstError(formRef: RefObject<HTMLFormElement | null>, signal: number | undefined, hasErrors: boolean): void {
  useEffect(() => {
    if (!signal || !hasErrors) return;
    const first = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
    first?.focus();
  }, [formRef, signal, hasErrors]);
}
