import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Crown, Sparkles, TrendingUp, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FiltersBar } from "@/components/ranking/FiltersBar";
import { RankingBoard } from "@/components/ranking/RankingBoard";
import { getDictionary } from "@/lib/i18n";
import { isLocale, type Locale } from "@/lib/i18n/locales";
import { fetchRanking, normalizeDirection, normalizeSort } from "@/lib/ranking";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SITE_NAME, SITE_TAGLINE } from "@/lib/site";
import { trafficLabel, trafficSourceCount } from "@/lib/traffic";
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
    inLanguage: ["en", "es", "fr", "pt", "de"],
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
        <div className="relative mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 md:py-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border bg-background/80 px-2.5 py-0.5 text-[11px] text-muted-foreground">
              <Sparkles className="h-3 w-3" aria-hidden="true" /> {dict.hero.kicker}
            </div>
            <h1 className="font-serif text-3xl font-semibold leading-tight md:text-4xl">{SITE_TAGLINE}</h1>
            <p className="mt-1.5 max-w-xl text-sm text-muted-foreground md:text-base">{dict.hero.subtitle}</p>
          </div>
          <div className="flex w-full max-w-xl flex-col gap-2 lg:shrink-0">
            <form method="GET" action={`/${locale}`} className="flex gap-2">
              <input name="q" defaultValue={heroSearch} placeholder={dict.hero.searchPlaceholder} className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm" />
              <Button type="submit" className="gap-2"><Crown className="h-4 w-4" /> {dict.hero.ctaExplore}</Button>
            </form>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm"><Link href={`/${locale}/mis-webs/nueva`} className="gap-1.5">{dict.hero.ctaSubmit}<ArrowRight className="h-3.5 w-3.5" /></Link></Button>
              <Button asChild variant="ghost" size="sm"><Link href={`/${locale}/avatares`}>{dict.nav.avatares}</Link></Button>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-5 px-4 py-5">
        {!initialResult.configured ? (
          <div className="rounded-lg border border-dashed bg-card p-4 text-sm text-muted-foreground">
            Supabase no está configurado. La demo se renderiza vacía; configura `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` y aplica migraciones + seed.
          </div>
        ) : null}

        {featured.length > 0 ? (
          <section aria-labelledby="top10" className="grid gap-3 sm:grid-cols-3">
            <h2 id="top10" className="sr-only">{dict.ranking.top10}</h2>
            {featured.slice(0, 3).map((website, index) => (
              <Link key={website.id} href={`/${locale}/websites/${website.id}`} className="group flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm transition hover:shadow-md">
                <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-sm font-bold ${index === 0 ? "bg-amber-400 text-amber-950" : index === 1 ? "bg-slate-300 text-slate-900" : "bg-[#cd7f32] text-white"}`} aria-hidden="true">
                  <Trophy className="mr-0.5 h-3.5 w-3.5" />{index + 1}
                </span>
                <span className="min-w-0">
                  <span className="block truncate font-serif font-semibold group-hover:underline">{website.name}</span>
                  <span className="block text-xs tabular-nums text-muted-foreground">
                    {website.likes_count} {dict.ranking.likes}
                    {website.traffic_rank ? <span className="ml-2 inline-flex items-center gap-1"><TrendingUp className="h-3 w-3" aria-hidden="true" />{trafficLabel(website.traffic_rank, locale, trafficSourceCount(website.traffic_sources))}</span> : null}
                  </span>
                </span>
              </Link>
            ))}
          </section>
        ) : null}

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
