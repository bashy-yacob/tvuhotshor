import Link from "next/link";
import { cn } from "@/components/ui/cn";
import { copy } from "@/lib/copy";

/**
 * "סל (N)", or "סל" when empty (spec 3.2). N = total quantity.
 * The count is passed in; the cart itself is built in build-plan 2.2.
 */
export function CartLink({ count, className }: { count: number; className?: string }) {
  return (
    <Link
      href="/cart"
      className={cn("inline-flex min-h-touch min-w-touch items-center justify-center font-heading text-accent no-underline", className)}
    >
      {count > 0 ? copy.header.cartWithCount(count) : copy.header.cart}
    </Link>
  );
}
