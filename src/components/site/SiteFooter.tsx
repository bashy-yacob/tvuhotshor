import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { WhatsAppButton } from "@/components/ui/WhatsAppButton";
import { copy } from "@/lib/copy";
import { formatPhone } from "@/lib/format";
import { getCurrentHebrewYear, getPublicSettings } from "@/lib/settings";
import { whatsappChatUrl } from "@/lib/whatsapp";
import { navFooter } from "./nav";

/** spec 3.4. Dark burgundy, three columns that stack on phones, bottom row. */
export async function SiteFooter() {
  const [settings, hebrewYear] = await Promise.all([getPublicSettings(), getCurrentHebrewYear()]);

  return (
    <footer className="relative overflow-hidden bg-dark text-on-dark">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-5 -bottom-7.5 font-title text-footer-mark-mobile leading-none whitespace-nowrap text-on-dark/7 select-none lg:-bottom-17.5 lg:text-footer-mark"
      >
        {copy.site.name}
      </div>

      <Container className="relative pt-10 pb-7 lg:pt-13 lg:pb-10">
        <div className="flex flex-wrap justify-between gap-8">
          <div className="flex flex-col gap-2">
            <span className="font-title text-logo-footer leading-[1.1] text-cover-gold">{copy.site.name}</span>
            <span className="text-nav-footer">{copy.footer.institute}</span>
            <ContactLine address={settings.address} phone={settings.phone} email={settings.email} />
          </div>

          <nav aria-label={copy.footer.nav} className="grid grid-cols-2 content-start gap-x-10 text-nav-footer">
            {navFooter.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex min-h-touch items-center text-on-dark no-underline hover:underline"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {settings.whatsapp && (
            <WhatsAppButton
              href={whatsappChatUrl(settings.whatsapp, copy.footer.whatsappText)}
              label={copy.footer.whatsapp}
              variant="onDark"
              className="self-start"
            />
          )}
        </div>

        <div className="mt-9 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-on-dark/30 pt-4 text-md">
          <span>{copy.footer.copyright(hebrewYear)}</span>
          <ExternalLink href={copy.footer.creditUrl} className="min-h-touch text-sm text-on-dark/85 no-underline hover:underline">
            {copy.footer.credit}
          </ExternalLink>
        </div>
      </Container>
    </footer>
  );
}

/** Address, phone (tel:) and email (mailto:) from the settings (spec 3.4). Empty parts are left out. */
function ContactLine({ address, phone, email }: { address: string; phone: string; email: string }) {
  const parts = [
    address && <span key="a">{address}</span>,
    phone && (
      <span key="p">
        {copy.footer.phoneLabel}{" "}
        <a href={`tel:${phone}`} className="text-on-dark">
          <bdi dir="ltr">{formatPhone(phone)}</bdi>
        </a>
      </span>
    ),
    email && (
      <a key="e" href={`mailto:${email}`} className="text-on-dark">
        <bdi dir="ltr">{email}</bdi>
      </a>
    ),
  ].filter(Boolean);
  if (parts.length === 0) return null;
  return (
    <p className="m-0 flex flex-wrap gap-x-2 text-nav-footer">
      {parts.map((part, i) => (
        // The separator trails its item, so a wrapped line never starts with "·".
        <span key={i} className="inline-flex gap-x-2 whitespace-nowrap">
          {part}
          {i < parts.length - 1 && <span aria-hidden="true">·</span>}
        </span>
      ))}
    </p>
  );
}
