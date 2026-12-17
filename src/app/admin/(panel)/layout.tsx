import { Suspense } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { getAdminCounts } from "@/lib/admin/counts";
import { requireAdmin } from "@/lib/auth/require-admin";

// Reads the session cookie, so it renders at request time inside Suspense (cacheComponents).
async function Shell({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const counts = await getAdminCounts();
  return (
    <AdminShell userName={user.name} counts={counts}>
      {children}
    </AdminShell>
  );
}

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={null}>
      <Shell>{children}</Shell>
    </Suspense>
  );
}
