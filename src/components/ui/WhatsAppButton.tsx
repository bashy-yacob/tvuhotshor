import { MessageCircle } from "lucide-react";
import { copy } from "@/lib/copy";
import { buttonClasses, type ButtonSize, type ButtonVariant } from "./Button";

type Props = {
  href: string;
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
};

/**
 * WhatsApp button (components page: WhatsAppButton), regular and small.
 * "הודעה בוואטסאפ" (spec 3.4) and "שיתוף בוואטסאפ" (spec 3.5). Opens wa.me in a new tab.
 */
export function WhatsAppButton({ href, label, variant = "secondary", size = "md", className }: Props) {
  return (
    <a href={href} target="_blank" rel="noopener" className={buttonClasses(variant, size, className)}>
      <MessageCircle aria-hidden="true" className="size-5 shrink-0" />
      {label}
      <span className="sr-only">{copy.a11y.newTab}</span>
    </a>
  );
}
