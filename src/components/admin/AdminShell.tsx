import { Eye, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { SkipLink } from "@/components/ui/SkipLink";
import { logoutAction } from "@/actions/auth";
import { copy } from "@/lib/copy";
import { AdminBrand } from "./AdminBrand";
import { AdminMobileNav } from "./AdminMobileNav";
import { AdminNavList } from "./AdminNavList";
import type { AdminCounts } from "./nav";

type Props = { userName: string; counts: AdminCounts; children: ReactNode };

const topLink =
  "inline-flex min-h-touch cursor-pointer items-center gap-1.5 whitespace-nowrap bg-transparent text-md font-semibold no-underline hover:underline sm:text-nav-footer";
const topIcon = "hidden size-4.5 sm:block";

/**
 * Dashboard frame (spec 6.0, components page: AdminShell, AdminSidebar, AdminTopbar).
 * Menu on the right; on top: greeting, "view site" in a new tab, and logout.
 * Plain and functional: no double rule and no big name.
 */
export function AdminShell({ userName, counts, children }: Props) {
  return (
    <div className="flex min-h-dvh">
      <SkipLink />
      <aside className="sticky top-0 hidden h-dvh w-65 flex-none flex-col self-start border-e border-line bg-paper lg:flex">
        <div className="flex h-admin-bar flex-none items-center border-b border-line px-5">
          <AdminBrand />
        </div>
        <nav aria-label={copy.admin.nav} className="min-h-0 flex-1 overflow-y-auto">
          <AdminNavList counts={counts} />
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-line bg-bg ps-1 pe-4 py-2 lg:h-admin-bar lg:px-9 lg:py-0">
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            <AdminMobileNav counts={counts} />
            <span className="text-md whitespace-nowrap sm:text-admin-nav">
              {copy.admin.hello} <b>{userName}</b>
            </span>
          </div>
          <div className="flex items-center gap-x-4 sm:gap-x-5.5">
            <a href="/" target="_blank" rel="noopener" className={`${topLink} text-accent`}>
              <Eye aria-hidden="true" className={topIcon} />
              {copy.admin.viewSite}
              <span className="sr-only">{copy.a11y.newTab}</span>
            </a>
            <form action={logoutAction}>
              <button type="submit" className={`${topLink} text-text`}>
                <LogOut aria-hidden="true" className={topIcon} />
                {copy.admin.logout}
              </button>
            </form>
          </div>
        </header>
        <main id="content" tabIndex={-1} className="flex-1 focus:outline-none">
          {children}
        </main>
      </div>
    </div>
  );
}
