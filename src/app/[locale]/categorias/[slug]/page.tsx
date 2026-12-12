import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { RankingBoard } from "@/components/ranking/RankingBoard";
import { CATEGORIES } from "@/lib/categories";
import { getDictionary } from "@/lib/i18n";
import { isLocale, LOCALES, type Locale } from "@/lib/i18n/locales";
import { fetchRanking, normalizeDirection, normalizeSort } from "@/lib/ranking";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SITE_NAME, getSiteUrl } from "@/lib/site";
import type { Website } from "@/lib/types";

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function categoryOf(slug: string) {
  return CATEGORIES.find((category) => category.slug === slug);
}

function categoryText(slug: string, locale: Locale, field: "name" | "description"): string {
  const category = categoryOf(slug);
  if (!category) return slug;
  return category[field][locale] ?? category[field].en;
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  if (!categoryOf(slug)) return {};
  const name = categoryText(slug, locale, "name");
  const description = categoryText(slug, locale, "description");
  return {
    title: `${name} · ${SITE_NAME}`,
    description,
    alternates: {
      canonical: `/${locale}/categorias/${slug}`,
      languages: Object.fromEntries(LOCALES.map((item) => [item, `/${item}/categorias/${slug}`])),
    },
    openGraph: { title: `${name} · ${SITE_NAME}`, description, type: "website" },
  };
}

function jsonLd(slug: string, category: string, description: string, websites: Website[], locale: Locale, baseUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: category,
    description,
    url: `${baseUrl}/${locale}/categorias/${slug}`,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: websites.length,
      itemListElement: websites.slice(0, 100).map((website, index) => ({
        "@type": "ListItem",
        position: website.position ?? index + 1,
        name: website.name,
        url: website.url,
      })),
    },
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { locale: rawLocale, slug } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale: Locale = rawLocale;
  if (!categoryOf(slug)) notFound();
  const dict = getDictionary(locale);
  const sp = await searchParams;
  const sort = normalizeSort(first(sp.sort));
  const direction = normalizeDirection(first(sp.direction), sort);
  const page = Number(first(sp.page) ?? 1) || 1;
  const pageSize = 25;

  const supabase = await createSupabaseServerClient();
  const initialResult = supabase
    ? await fetchRanking(supabase, { category: slug, page, pageSize, sort, direction, locale })
    : { websites: [], total: 0, page: 1, pageSize, hasMore: false, configured: false };

  const name = categoryText(slug, locale, "name");
  const description = categoryText(slug, locale, "description");
  const baseUrl = getSiteUrl();
  const paramsForApi = { category: slug, sort, direction, pageSize: String(pageSize), page: "1" };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(slug, name, description, initialResult.websites, locale, baseUrl)) }} />
      <nav className="text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link className="hover:text-foreground" href={`/${locale}`}>{dict.nav.ranking}</Link>
        <span className="mx-2" aria-hidden="true">/</span>
        <span className="text-foreground">{name}</span>
      </nav>
      <header className="space-y-1">
        <h1 className="font-serif text-3xl font-semibold">{name}</h1>
        <p className="max-w-3xl text-sm text-muted-foreground md:text-base">{description}</p>
        <p className="text-xs text-muted-foreground">{dict.ranking.showing} {initialResult.total}</p>
      </header>
      <RankingBoard
        locale={locale}
        dict={dict}
        initialResult={initialResult}
        queryKey={JSON.stringify({ locale, slug, sort, direction, page })}
        params={paramsForApi}
        view="cards"
      />
      <div>
        <Link className="inline-flex items-center gap-1 text-sm text-primary hover:underline" href={`/${locale}`}>
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> {dict.nav.ranking}
        </Link>
      </div>
    </div>
  );
}
