import Link from "next/link";
import type { Locale } from "@/lib/i18n/locales";
import { getDictionary } from "@/lib/i18n";
import { PROJECT_LABEL, SITE_NAME, SITE_TAGLINE } from "@/lib/site";

export function Footer({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const legal = [
    { href: `/${locale}/legal`, label: dict.legal.avisoLegal },
    { href: `/${locale}/privacy`, label: dict.legal.privacy },
    { href: `/${locale}/cookies`, label: dict.legal.cookies },
    { href: `/${locale}/terms`, label: dict.legal.terms },
  ];
  return (
    <footer className="mt-16 border-t bg-muted/30">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-3">
        <div>
          <div className="font-serif text-lg font-semibold">{SITE_NAME}</div>
          <p className="mt-2 text-sm font-medium">{SITE_TAGLINE}</p>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            {PROJECT_LABEL}. {dict.meta.description}
          </p>
        </div>
        <div>
          <div className="text-sm font-semibold">{dict.nav.ranking}</div>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-foreground" href={`/${locale}`}>{dict.nav.home}</Link></li>
            <li><Link className="hover:text-foreground" href={`/${locale}/mis-webs/nueva`}>{dict.nav.submit}</Link></li>
            <li><Link className="hover:text-foreground" href={`/${locale}/avatares`}>{dict.nav.avatares}</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-sm font-semibold">{dict.legal.contact}</div>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {legal.map((item) => (
              <li key={item.href}><Link className="hover:text-foreground" href={item.href}>{item.label}</Link></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t px-4 py-4 text-center text-xs text-muted-foreground">
        <span>{SITE_TAGLINE}</span> · <span>Chess AI Agency © 2026</span>
      </div>
    </footer>
  );
}
