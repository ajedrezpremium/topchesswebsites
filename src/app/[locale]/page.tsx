import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Crown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FiltersBar } from "@/components/ranking/FiltersBar";
import { RankingBoard } from "@/components/ranking/RankingBoard";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import { fetchRanking, normalizeDirection, normalizeSort } from "@/lib/ranking";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import type { Website } from "@/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function boolParam(value: string | string[] | undefined): boolean {
  const raw = first(value);
  return raw === "true" || raw === "1" || raw === "on";
}

function jsonLdItemList(websites: Website[], locale: Locale) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${SITE_NAME} · ${SITE_TAGLINE}`,
    numberOfItems: websites.length,
    itemListElement: websites.slice(0, 100).map((website, index) => ({
      "@type": "ListItem",
      position: website.position ?? index + 1,
      name: website.name,
      url: website.url,
      image: website.logo_url,
      description: website.description_i18n?.[locale] ?? website.description_i18n?.es ?? website.description_i18n?.en ?? "",
      item: {
        "@type": "WebSite",
        name: website.name,
        url: website.url,
        inLanguage: website.languages ?? [],
      },
    })),
  };
}

function jsonLdWebsite(locale: Locale, baseUrl = "") {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: SITE_TAGLINE,
    url: `${baseUrl}/${locale}`,
    inLanguage: ["es", "en", "gl"],
    potentialAction: {
      "@type": "SearchAction",
      target: `${baseUrl}/${locale}?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };
}

export default async function RankingPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<SearchParams> }) {
  const { locale: rawLocale } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;
  const dict = getDictionary(locale);
  const sp = await searchParams;

  const filters = {
    query: first(sp.q) ?? first(sp.query),
    category: first(sp.category),
    section: first(sp.section),
    language: first(sp.language),
    country: first(sp.country)?.toUpperCase(),
    novedades: boolParam(sp.novedades),
    weekly: boolParam(sp.weekly),
    sort: normalizeSort(first(sp.sort)),
    direction: normalizeDirection(first(sp.direction), normalizeSort(first(sp.sort))),
    page: Number(first(sp.page) ?? 1) || 1,
    pageSize: Number(first(sp.pageSize) ?? first(sp.page_size) ?? 25) || 25,
  };

  const supabase = await createSupabaseServerClient();
  const initialResult = supabase
    ? await fetchRanking(supabase, { ...filters, locale })
    : { websites: [], total: 0, page: 1, pageSize: 25, hasMore: false, configured: false };

  const featured = initialResult.websites.slice(0, 10);
  const view = first(sp.view) === "cards" ? "cards" : "table";
  const queryKey = JSON.stringify({ locale, filters, view });
  const paramsForApi: Record<string, string> = {};
  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === "" || value === false || key === "page") return;
    paramsForApi[key === "query" ? "query" : key] = value === true ? "true" : String(value);
  });
  paramsForApi.pageSize = String(filters.pageSize);
  paramsForApi.page = "1";

  const heroSearch = first(sp.q) ?? "";
  const formValues = {
    q: first(sp.q),
    category: first(sp.category),
    section: first(sp.section),
    language: first(sp.language),
    country: first(sp.country),
    novedades: filters.novedades,
    weekly: filters.weekly,
    sort: filters.sort,
    direction: filters.direction,
    view,
  };

  return (
    <div>
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 chessboard opacity-[0.045]" aria-hidden="true" />
        <div className="relative mx-auto max-w-7xl px-4 py-12 md:py-16">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border bg-background/80 px-3 py-1 text-xs text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> {dict.hero.kicker}
          </div>
          <h1 className="max-w-4xl font-serif text-4xl font-semibold leading-tight md:text-6xl">{SITE_TAGLINE}</h1>
          <p className="mt-4 max-w-3xl text-lg text-muted-foreground">{dict.hero.subtitle}</p>
          <form method="GET" action={`/${locale}`} className="mt-7 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <input name="q" defaultValue={heroSearch} placeholder={dict.hero.searchPlaceholder} className="h-11 flex-1 rounded-md border bg-background px-3" />
            <Button type="submit" size="lg" className="gap-2"><Crown className="h-4 w-4" /> {dict.hero.ctaExplore}</Button>
          </form>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="outline"><Link href={`/${locale}/mis-webs/nueva`} className="gap-2">{dict.hero.ctaSubmit}<ArrowRight className="h-4 w-4" /></Link></Button>
            <Button asChild size="lg" variant="ghost"><Link href={`/${locale}/avatares`}>{dict.nav.avatares}</Link></Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-8">
        {!initialResult.configured ? (
          <div className="rounded-lg border border-dashed bg-card p-4 text-sm text-muted-foreground">
            Supabase no está configurado. La demo se renderiza vacía; configura `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y aplica migraciones + seed.
          </div>
        ) : null}

        <section aria-labelledby="top10" className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div><h2 id="top10" className="font-serif text-2xl font-semibold">{dict.ranking.top10}</h2><p className="text-sm text-muted-foreground">{dict.meta.description}</p></div>
          </div>
          {featured.length > 0 ? <RankingBoard locale={locale} dict={dict} initialResult={{ ...initialResult, websites: featured, total: Math.min(10, initialResult.total), hasMore: false }} queryKey={`top-${queryKey}`} params={{ ...paramsForApi, pageSize: "10" }} view="cards" /> : null}
        </section>

        <FiltersBar locale={locale} dict={dict} values={formValues} />

        <section id="ranking" aria-labelledby="full-ranking" className="space-y-4">
          <h2 id="full-ranking" className="font-serif text-2xl font-semibold">{dict.ranking.title}</h2>
          <RankingBoard locale={locale} dict={dict} initialResult={initialResult} queryKey={queryKey} params={paramsForApi} view={view} />
        </section>
      </div>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdItemList(initialResult.websites, locale)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdWebsite(locale, process.env.NEXT_PUBLIC_SITE_URL ?? "")) }} />
    </div>
  );
}
