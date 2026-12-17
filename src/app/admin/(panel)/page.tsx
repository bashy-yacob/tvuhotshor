import { AdminPage } from "@/components/admin/AdminPage";
import { requireAdmin } from "@/lib/auth/require-admin";
import { copy } from "@/lib/copy";

export default async function AdminHomePage() {
  await requireAdmin();
  return (
    <AdminPage title={copy.admin.sections.home}>
      <p className="text-muted">{copy.admin.dashboardPlaceholder}</p>
    </AdminPage>
  );
}
