import Link from "next/link";
import { ChessPieceAvatar } from "@/components/avatar/ChessPieceAvatar";
import { Button } from "@/components/ui/button";
import { getDictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import { getAuthUser } from "@/lib/supabase/server";
import { signOut } from "@/lib/actions/auth";
import { LocaleSwitcher } from "./LocaleSwitcher";
import { ThemeToggle } from "./ThemeToggle";

export async function Header({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  const { supabase, user } = await getAuthUser();
  let isAdmin = false;
  if (supabase && user) {
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    isAdmin = data?.role === "admin";
  }

  const nav = [
    { href: `/${locale}`, label: dict.nav.ranking },
    { href: `/${locale}/avatares`, label: dict.nav.avatares },
    { href: `/${locale}/mis-webs`, label: dict.nav.myWebsites },
    { href: `/${locale}/mis-webs/nueva`, label: dict.nav.submit },
  ];

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
        <Link href={`/${locale}`} className="flex items-center gap-3" aria-label={SITE_NAME}>
          <ChessPieceAvatar piece="king" size={42} decorative />
          <span className="leading-tight">
            <span className="block font-serif text-lg font-semibold">{SITE_NAME}</span>
            <span className="block text-xs text-muted-foreground">{SITE_TAGLINE}</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Principal">
          {nav.map((item) => (
            <Button key={item.href} asChild variant="ghost" size="sm">
              <Link href={item.href}>{item.label}</Link>
            </Button>
          ))}
          {isAdmin ? (
            <Button asChild variant="ghost" size="sm">
              <Link href={`/${locale}/admin/moderation`}>{dict.nav.admin}</Link>
            </Button>
          ) : null}
        </nav>
        <div className="flex items-center gap-2">
          <LocaleSwitcher locale={locale} label={dict.common.language} />
          <ThemeToggle label={dict.common.theme} />
          {user ? (
            <form action={signOut.bind(null, locale)}>
              <Button type="submit" variant="outline" size="sm">
                {dict.nav.logout}
              </Button>
            </form>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link href={`/${locale}/auth`}>{dict.nav.login}</Link>
            </Button>
          )}
        </div>
      </div>
      <div className="border-t px-4 py-2 md:hidden">
        <nav className="mx-auto flex max-w-7xl flex-wrap gap-2" aria-label="Móvil">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="rounded-md px-2 py-1 text-sm hover:bg-muted">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
