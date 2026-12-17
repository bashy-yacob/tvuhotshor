import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth/require-admin";

// A menu item whose screen is not built yet shows the dashboard's own 404, inside the frame.
export default async function MissingAdminPage() {
  await requireAdmin();
  notFound();
}
