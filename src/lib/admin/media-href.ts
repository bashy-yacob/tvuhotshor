// Addresses of the media library with its filters (6.11), so a reload or "back" keeps the view.
import type { MediaUse } from "@/lib/validation/media";

export type LibraryParams = { q?: string; use?: MediaUse; folder?: string; page?: number };

export function mediaHref({ q, use, folder, page }: LibraryParams): string {
  const params = new URLSearchParams();
  if (folder && folder !== "all") params.set("folder", folder);
  if (use && use !== "all") params.set("use", use);
  if (q) params.set("q", q);
  if (page && page > 1) params.set("page", String(page));
  const qs = params.toString();
  return qs ? `/admin/media?${qs}` : "/admin/media";
}
