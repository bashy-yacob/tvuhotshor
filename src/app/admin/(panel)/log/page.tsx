import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { AdminPage } from "@/components/admin/AdminPage";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Field, Select, TextInput } from "@/components/ui/Field";
import { AUDIT_ACTIONS, type AuditAction } from "@/lib/audit";
import { requireAdmin } from "@/lib/auth/require-admin";
import { copy } from "@/lib/copy";
import { db } from "@/lib/db";
import { formatDateAdmin, israelCivil } from "@/lib/hebrew-date";

const PAGE_SIZE = 25; // spec 6.0
const t = copy.log;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const filtersSchema = z.object({
  action: z.enum(AUDIT_ACTIONS).optional().catch(undefined),
  from: day.optional().catch(undefined),
  to: day.optional().catch(undefined),
  page: z.coerce.number().int().min(1).catch(1),
});
type Filters = z.infer<typeof filtersSchema>;

/** A YYYY-MM-DD day in Israel, as the UTC instant it starts. */
function israelDayStart(value: string): Date {
  const guess = new Date(`${value}T00:00:00Z`);
  const civil = israelCivil(guess);
  const offsetMs = Date.UTC(civil.year, civil.month - 1, civil.day, civil.hour, civil.minute) - guess.getTime();
  return new Date(guess.getTime() - offsetMs);
}

function show(value: unknown): string {
  if (value === null || value === undefined || value === "") return "–";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}

/** "field: before ← after" for edits; just the values for a create or a delete. */
function changes(before: unknown, after: unknown): string {
  const b = (before ?? {}) as Record<string, unknown>;
  const a = (after ?? {}) as Record<string, unknown>;
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])];
  return keys
    .map((k) => (k in b && k in a ? `${k}: ${show(b[k])} ← ${show(a[k])}` : `${k}: ${show(k in a ? a[k] : b[k])}`))
    .join(" · ");
}

function href(filters: Filters, page: number): string {
  const params = new URLSearchParams();
  if (filters.action) params.set("action", filters.action);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/log?${qs}` : "/admin/log";
}

async function LogTable({ searchParams }: { searchParams: PageProps<"/admin/log">["searchParams"] }) {
  await requireAdmin();
  const raw = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const filters = filtersSchema.parse({ action: one(raw.action), from: one(raw.from), to: one(raw.to), page: one(raw.page) });

  const createdAt: { gte?: Date; lt?: Date } = {};
  if (filters.from) createdAt.gte = israelDayStart(filters.from);
  if (filters.to) createdAt.lt = new Date(israelDayStart(filters.to).getTime() + 24 * 60 * 60_000);
  const where = { action: filters.action, createdAt };

  const [total, rows] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <>
      <form method="get" className="mb-6 flex flex-wrap items-end gap-4 border border-line bg-paper p-5">
        <Field label={t.filterAction} htmlFor="action" className="min-w-56 flex-1">
          <Select id="action" name="action" defaultValue={filters.action ?? ""}>
            <option value="">{t.allActions}</option>
            {AUDIT_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {t.actions[a]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t.from} htmlFor="from">
          <TextInput id="from" name="from" type="date" defaultValue={filters.from} />
        </Field>
        <Field label={t.to} htmlFor="to">
          <TextInput id="to" name="to" type="date" defaultValue={filters.to} />
        </Field>
        <Button type="submit" variant="secondary">
          {t.filter}
        </Button>
        {(filters.action || filters.from || filters.to) && (
          <Link href="/admin/log" className="inline-flex min-h-touch items-center font-semibold text-accent">
            {t.clear}
          </Link>
        )}
      </form>

      <DataTable
        caption={t.caption}
        empty={t.empty}
        columns={[
          { key: "date", header: t.colDate, className: "whitespace-nowrap" },
          { key: "action", header: t.colAction, className: "whitespace-nowrap" },
          { key: "subject", header: t.colSubject },
          { key: "changes", header: t.colChanges },
        ]}
        rows={rows.map((row) => ({
          id: row.id,
          cells: {
            date: formatDateAdmin(row.createdAt),
            action: t.actions[row.action as AuditAction] ?? row.action,
            subject: t.entities[row.entity] ?? row.entity,
            changes: changes(row.before, row.after),
          },
        }))}
      />

      {pages > 1 && (
        <nav aria-label={copy.admin.pagination.label} className="mt-5 flex items-center justify-between gap-4">
          {filters.page > 1 ? (
            <Link href={href(filters, filters.page - 1)} className="inline-flex min-h-touch items-center font-semibold text-accent">
              {copy.admin.pagination.prev}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">{copy.admin.pagination.page(Math.min(filters.page, pages), pages)}</span>
          {filters.page < pages ? (
            <Link href={href(filters, filters.page + 1)} className="inline-flex min-h-touch items-center font-semibold text-accent">
              {copy.admin.pagination.next}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </>
  );
}

/** spec 6.13: newest first, filter by action and date, read only. */
export default function LogPage(props: PageProps<"/admin/log">) {
  return (
    <AdminPage title={t.title}>
      <Suspense fallback={null}>
        <LogTable searchParams={props.searchParams} />
      </Suspense>
    </AdminPage>
  );
}
