import { copy } from "@/lib/copy";

/** spec 2.5: the first focusable element on every page. Visible only when focused. */
export function SkipLink({ targetId = "content" }: { targetId?: string }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:inline-flex focus:min-h-touch focus:items-center focus:bg-accent focus:px-5 focus:font-semibold focus:text-on-accent"
    >
      {copy.a11y.skipToContent}
    </a>
  );
}
