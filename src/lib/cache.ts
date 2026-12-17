// Refreshing the public site after a save in the dashboard (spec 6.0).
// In a server action, revalidateTag with { expire: 0 } expires the tag at once, so the next
// request (and the dashboard screen itself) shows the change without waiting.
import "server-only";
import { revalidateTag } from "next/cache";

/** Cache tags of public content. Each public read is tagged with one of these (`"use cache"` + cacheTag). */
export type PublicTag = "settings" | "media" | "books" | "articles" | "shiurim" | "home" | "about" | (string & {});

export function refreshPublic(...tags: PublicTag[]): void {
  for (const tag of new Set(tags)) revalidateTag(tag, { expire: 0 });
}
