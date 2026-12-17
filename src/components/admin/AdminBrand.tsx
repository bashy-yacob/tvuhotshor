import Link from "next/link";
import { copy } from "@/lib/copy";

/** Site name and "ניהול האתר" at the top of the menu. */
export function AdminBrand({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <Link href="/admin" onClick={onNavigate} className="flex flex-col no-underline">
      <span className="font-title text-logo-mobile leading-tight text-accent">{copy.site.name}</span>
      <span className="text-sm text-muted">{copy.admin.brandSub}</span>
    </Link>
  );
}
