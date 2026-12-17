import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { AdminPage } from "@/components/admin/AdminPage";
import { MediaGrid, MediaUpload } from "@/components/admin/MediaGrid";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, TextInput } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { requireAdmin } from "@/lib/auth/require-admin";
import { copy } from "@/lib/copy";
import { listImages } from "@/lib/media";

const PAGE_SIZE = 25; // spec 6.0
const m = copy.media;

const querySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  page: z.coerce.number().int().min(1).catch(1),
});

function href(q: string, page: number): string {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/media?${qs}` : "/admin/media";
}

async function Library({ searchParams }: { searchParams: PageProps<"/admin/media">["searchParams"] }) {
  await requireAdmin();
  const raw = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const { q, page } = querySchema.parse({ q: one(raw.q), page: one(raw.page) || 1 });
  const { items, total } = await listImages({ q: q || undefined, page, pageSize: PAGE_SIZE });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="flex flex-col gap-6">
      <Panel title={m.upload} id="upload">
        <MediaUpload />
      </Panel>

      <form method="get" role="search" className="flex flex-wrap items-end gap-4 border border-line bg-paper p-5">
        <Field label={m.searchLabel} htmlFor="q" className="min-w-60 flex-1">
          <TextInput id="q" name="q" type="search" defaultValue={q} />
        </Field>
        <Button type="submit" variant="secondary">
          {copy.admin.form.search}
        </Button>
        {q && (
          <Link href="/admin/media" className="inline-flex min-h-touch items-center font-semibold text-accent">
            {copy.log.clear}
          </Link>
        )}
      </form>

      <p className="m-0 text-muted" aria-live="polite">
        {m.count(total)}
      </p>

      {items.length === 0 ? <EmptyState title={q ? m.noResults : m.empty} /> : <MediaGrid items={items} />}

      {pages > 1 && (
        <nav aria-label={copy.admin.pagination.label} className="flex items-center justify-between gap-4">
          {page > 1 ? (
            <Link href={href(q, page - 1)} className="inline-flex min-h-touch items-center font-semibold text-accent">
              {copy.admin.pagination.prev}
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted">{copy.admin.pagination.page(Math.min(page, pages), pages)}</span>
          {page < pages ? (
            <Link href={href(q, page + 1)} className="inline-flex min-h-touch items-center font-semibold text-accent">
              {copy.admin.pagination.next}
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}

/** spec 6.11: image grid, upload by drag or by choosing files, alt text (required), delete blocked while in use. */
export default function MediaPage(props: PageProps<"/admin/media">) {
  return (
    <AdminPage title={m.title}>
      <Suspense fallback={null}>
        <Library searchParams={props.searchParams} />
      </Suspense>
    </AdminPage>
  );
}
