import Link from "next/link";
import { Suspense } from "react";
import { AdminPage } from "@/components/admin/AdminPage";
import { FolderActions, FolderList } from "@/components/admin/MediaFolders";
import { MediaGrid, MediaUpload } from "@/components/admin/MediaGrid";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Field, Select, TextInput } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { mediaHref } from "@/lib/admin/media-href";
import { requireAdmin } from "@/lib/auth/require-admin";
import { copy } from "@/lib/copy";
import { listFolders, listImages } from "@/lib/media";
import { folderParam, libraryQuerySchema, MEDIA_USES, type FolderFilter } from "@/lib/validation/media";

const PAGE_SIZE = 25; // spec 6.0
const m = copy.media;
const linkClass = "inline-flex min-h-touch items-center font-semibold text-accent";

async function Library({ searchParams }: { searchParams: PageProps<"/admin/media">["searchParams"] }) {
  await requireAdmin();
  const raw = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const query = libraryQuerySchema.parse({ q: one(raw.q), page: one(raw.page) || 1, use: one(raw.use) || "all", folder: one(raw.folder) });
  const folders = await listFolders();

  // A folder that no longer exists (deleted, old link) shows everything.
  const openFolder = typeof query.folder === "object" ? folders.find((f) => f.id === (query.folder as { id: string }).id) : undefined;
  const folder: FolderFilter = typeof query.folder === "object" && !openFolder ? "all" : query.folder;
  const { q, use, page } = query;
  const current = folderParam(folder);

  const { items, total } = await listImages({ q: q || undefined, page, pageSize: PAGE_SIZE, folder, use });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const filtered = Boolean(q) || use !== "all" || folder !== "all";
  const keep = { q, use };

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-start">
      <nav aria-label={m.folders.title} className="lg:sticky lg:top-6">
        <details className="border border-line bg-paper lg:hidden">
          <summary className="flex min-h-touch cursor-pointer items-center px-4 font-semibold">
            {m.folders.title}: {openFolder?.name ?? (folder === "none" ? m.folders.none : m.folders.all)}
          </summary>
          <div className="border-t border-line p-3">
            <FolderList folders={folders} current={current} params={keep} />
          </div>
        </details>
        <div className="hidden border border-line bg-paper py-3 lg:block">
          <h2 className="m-0 mb-2 px-4 font-heading text-admin-nav font-bold">{m.folders.title}</h2>
          <div className="px-1">
            <FolderList folders={folders} current={current} params={keep} />
          </div>
        </div>
      </nav>

      <div className="flex min-w-0 flex-col gap-6">
        {openFolder && <FolderActions folder={openFolder} params={keep} />}

        <Panel title={m.upload} id="upload">
          <MediaUpload folderId={openFolder?.id ?? null} />
        </Panel>

        <form method="get" role="search" className="flex flex-wrap items-end gap-4 border border-line bg-paper p-5">
          {folder !== "all" && <input type="hidden" name="folder" value={current} />}
          <Field label={m.searchLabel} htmlFor="q" className="min-w-60 flex-1">
            <TextInput id="q" name="q" type="search" defaultValue={q} />
          </Field>
          <Field label={m.use.label} htmlFor="use" className="min-w-44">
            <Select id="use" name="use" defaultValue={use}>
              {MEDIA_USES.map((value) => (
                <option key={value} value={value}>
                  {m.use[value]}
                </option>
              ))}
            </Select>
          </Field>
          <Button type="submit" variant="secondary">
            {m.filter}
          </Button>
          {(q || use !== "all") && (
            <Link href={mediaHref({ folder: current })} className={linkClass}>
              {copy.log.clear}
            </Link>
          )}
        </form>

        <p className="m-0 text-muted" aria-live="polite">
          {m.count(total)}
        </p>

        {items.length === 0 ? (
          <EmptyState title={filtered ? m.noResults : m.empty} />
        ) : (
          // Keyed by the page's images, so marks never carry over to another page or filter.
          <MediaGrid key={items.map((i) => i.id).join(",")} items={items} folders={folders} />
        )}

        {pages > 1 && (
          <nav aria-label={copy.admin.pagination.label} className="flex items-center justify-between gap-4">
            {page > 1 ? (
              <Link href={mediaHref({ ...keep, folder: current, page: page - 1 })} className={linkClass}>
                {copy.admin.pagination.prev}
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted">{copy.admin.pagination.page(Math.min(page, pages), pages)}</span>
            {page < pages ? (
              <Link href={mediaHref({ ...keep, folder: current, page: page + 1 })} className={linkClass}>
                {copy.admin.pagination.next}
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>
    </div>
  );
}

/** spec 6.11: image grid, upload, alt text, folders, usage filter, enlarged view, delete blocked while in use. */
export default function MediaPage(props: PageProps<"/admin/media">) {
  return (
    <AdminPage title={m.title}>
      <Suspense fallback={null}>
        <Library searchParams={props.searchParams} />
      </Suspense>
    </AdminPage>
  );
}
