import { AdminPage } from "@/components/admin/AdminPage";
import { copy } from "@/lib/copy";

export default function AdminNotFound() {
  return (
    <AdminPage title={copy.admin.notFound}>
      {null}
    </AdminPage>
  );
}
