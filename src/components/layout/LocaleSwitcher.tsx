"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LOCALES, LOCALE_NAMES, switchLocalePath, type Locale } from "@/lib/i18n/locales";

export function LocaleSwitcher({ locale, label = "Idioma" }: { locale: Locale; label?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="sr-only">{label}</span>
      <select
        aria-label={label}
        value={locale}
        onChange={(event) => {
          const next = event.target.value as Locale;
          const target = switchLocalePath(pathname || `/${locale}`, next);
          const query = typeof window === "undefined" ? "" : window.location.search.replace(/^\?/, "");
          router.push(`${target}${query ? `?${query}` : ""}`);
        }}
        className="h-9 rounded-md border bg-background px-2 text-sm"
      >
        {LOCALES.map((item) => (
          <option key={item} value={item}>
            {LOCALE_NAMES[item]}
          </option>
        ))}
      </select>
    </label>
  );
}

export function LocaleLinks({ locale }: { locale: Locale }) {
  return (
    <div className="flex gap-2">
      {LOCALES.map((item) => (
        <Link key={item} href={`/${item}`} className={item === locale ? "font-semibold" : "text-muted-foreground"}>
          {item.toUpperCase()}
        </Link>
      ))}
    </div>
  );
}
