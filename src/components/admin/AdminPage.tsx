import type { ReactNode } from "react";

/** One dashboard screen: the title, optional actions beside it, and the content. */
export function AdminPage({ title, actions, children }: { title: ReactNode; actions?: ReactNode; children: ReactNode }) {
  return (
    <div className="px-4 pb-12 lg:px-9">
      <div className="flex flex-wrap items-center justify-between gap-3 pt-7 pb-5">
        <h1 className="m-0 font-heading text-admin-title leading-tight">{title}</h1>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
