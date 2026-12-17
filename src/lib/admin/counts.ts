// Counters beside the menu items (spec 6.0). Read on every request; /admin is never cached.
import "server-only";
import type { AdminCounts } from "@/components/admin/nav";
import { db } from "@/lib/db";

export async function getAdminCounts(): Promise<AdminCounts> {
  const [orders, articles, questions, messages] = await Promise.all([
    // spec 6.2: orders to handle are PAID orders with a printed item.
    db.order.count({ where: { status: "PAID", items: { some: { format: "PRINT" } } } }),
    db.article.count({ where: { source: "EMAIL", status: "DRAFT" } }),
    db.question.count({ where: { status: "NEW" } }),
    db.contactMessage.count({ where: { status: "NEW" } }),
  ]);
  return { orders, articles, questions, messages };
}
