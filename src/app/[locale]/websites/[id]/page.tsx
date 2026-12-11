import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { createHash } from "node:crypto";
import { ExternalLink, ShieldCheck, ShieldQuestion } from "lucide-react";
import { CategoryAvatar } from "@/components/avatar/CategoryAvatar";
import { SectionIcon } from "@/components/avatar/SectionIcon";
import { LikeButton } from "@/components/ranking/LikeButton";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { categoryName, sectionName } from "@/lib/categories";
import { getDictionary, type Dictionary } from "@/lib/i18n";
import { isLocale, LOCALES, type Locale } from "@/lib/i18n/locales";
import { formatPositionChange, rankingDescription } from "@/lib/ranking";
import { formatTrafficRank } from "@/lib/traffic";
import { createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import { SITE_NAME } from "@/lib/site";
import type { Website } from "@/lib/types";

export const dynamic = "force-dynamic";

interface WebsiteFichaPageProps {
  params: Promise<{ locale: string; id: string }>;
}

function localeOf(raw: string): Locale {
  return isLocale(raw) ? raw : "es";
}

async function getWebsite(id: string, userId: string | null, isAdmin: boolean): Promise<Website | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.from("ranking").select("*").eq("id", id).maybeSingle();
  if (data) return data as unknown as Website;
  if (userId) {
    const { data: own } = await supabase.from("websites").select("*").eq("id", id).eq("owner_id", userId).maybeSingle();
    if (own) return own as unknown as Website;
  }
  if (isAdmin) {
    const { data: admin } = await supabase.from("websites").select("*").eq("id", id).maybeSingle();
    if (admin) return admin as unknown as Website;
  }
  return null;
}

async function getSections(id: string): Promise<string[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase.from("website_sections").select("sections(slug)").eq("website_id", id);
  return ((data ?? []) as Array<{ sections?: { slug?: string } | null }>).map((row) => row.sections?.slug ?? "").filter(Boolean);
}

async function getSnapshots(id: string): Promise<Array<{ snapshot_date: string; position: number; likes: number }>> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase.rpc("get_rank_snapshots", { target_website_id: id, days: 30 });
  return ((data ?? []) as Array<{ snapshot_date: string; position: number; likes: number }>).reverse();
}

async function getCategorySlug(categoryId: string | null): Promise<string> {
  if (!categoryId) return "";
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "";
  const { data } = await supabase.from("categories").select("slug").eq("id", categoryId).maybeSingle();
  return (data?.slug as string | undefined) ?? "";
}

async function getCurrentlyLiked(websiteId: string, userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;
  const { data } = await supabase.from("likes").select("website_id").eq("user_id", userId).eq("website_id", websiteId).maybeSingle();
  return Boolean(data);
}

async function recordVisit(websiteId: string, locale: Locale, referrer: string | null): Promise<void> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  const headerList = await headers();
  const ip = headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const userAgent = headerList.get("user-agent") ?? "";
  const day = new Date().toISOString().slice(0, 10);
  const sessionHash = createHash("sha256").update(`${ip}|${userAgent}|${day}`).digest("hex").slice(0, 32);
  await supabase.from("visits").insert({ website_id: websiteId, session_hash: sessionHash, referrer, locale });
}

function jsonLd(website: Website, locale: Locale, canonical: string, categorySlug: string, sections: string[], description: string) {
  const breadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: SITE_NAME, item: `/${locale}` },
      { "@type": "ListItem", position: 2, name: website.name, item: canonical },
    ],
  };
  const page = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: website.name,
    description,
    url: canonical,
    inLanguage: website.languages ?? [locale],
    isPartOf: { "@type": "WebSite", name: SITE_NAME },
    about: { "@type": "WebSite", name: website.name, url: website.url },
  };
  const listedSite = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: website.name,
    url: website.url,
    description,
    inLanguage: website.languages ?? [],
    keywords: [categorySlug, ...sections].filter(Boolean),
  };
  return [breadcrumb, page, listedSite];
}

export async function generateMetadata({ params }: WebsiteFichaPageProps): Promise<Metadata> {
  const { locale: rawLocale, id } = await params;
  const locale = localeOf(rawLocale);
  const website = await getWebsite(id, null, false);
  if (!website) return { title: "No encontrada" };
  const description = rankingDescription(website, locale) || rankingDescription(website, "es") || `Web de ajedrez en ${SITE_NAME}`;
  const title = website.name;
  const canonical = `/${locale}/websites/${id}`;
  return {
    title,
    description,
    alternates: { canonical, languages: Object.fromEntries(LOCALES.map((item) => [item, `/${item}/websites/${id}`])) },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      images: website.logo_url ? [{ url: website.logo_url }] : undefined,
      locale: ({ en: "en_US", es: "es_ES", fr: "fr_FR", pt: "pt_PT", de: "de_DE" } as const)[locale],
    },
    twitter: { card: "summary", title, description, images: website.logo_url ? [website.logo_url] : undefined },
  };
}

export default async function WebsiteFichaPage({ params }: WebsiteFichaPageProps) {
  const { locale: rawLocale, id } = await params;
  if (!isLocale(rawLocale)) notFound();
  const locale = rawLocale;
  const dict: Dictionary = getDictionary(locale);
  const { user } = await getAuthUser();
  let isAdmin = false;
  if (user) {
    const supabase = await createSupabaseServerClient();
    const profile = supabase ? (await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle()).data : null;
    isAdmin = profile?.role === "admin";
  }

  const website = await getWebsite(id, user?.id ?? null, isAdmin);
  if (!website) notFound();

  const [sectionSlugsFromDb, snapshots, inferredCategory, liked] = await Promise.all([
    getSections(id),
    getSnapshots(id),
    website.category_slug ? Promise.resolve(website.category_slug) : getCategorySlug(website.category_id),
    getCurrentlyLiked(id, user?.id ?? null),
  ]);
  const sections = website.section_slugs ?? website.sections ?? sectionSlugsFromDb;
  const categorySlug = website.category_slug ?? inferredCategory;
  const description = rankingDescription(website, locale) || rankingDescription(website, "es") || rankingDescription(website, "en");
  const canonical = `/${locale}/websites/${id}`;
  await recordVisit(id, locale, null);

  return (
    <article className="mx-auto max-w-6xl px-4 py-8">
      <nav className="mb-4 text-sm text-muted-foreground"><Link href={`/${locale}`}>{dict.nav.home}</Link> / {website.name}</nav>
      <header className="rounded-2xl border bg-card p-5 md:p-8">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
          <div className="flex items-start gap-4">
            {website.logo_url ? (
              <Image src={website.logo_url} alt={`${website.name} logo`} width={72} height={72} className="rounded-lg object-contain" />
            ) : (
              <CategoryAvatar categorySlug={categorySlug} locale={locale} size={72} />
            )}
            <div>
              <h1 className="font-serif text-3xl font-semibold md:text-4xl">{website.name}</h1>
              <a href={website.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-primary hover:underline">
                {website.url}<ExternalLink className="h-4 w-4" />
              </a>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge variant="secondary">{categoryName(categorySlug, locale)}</Badge>
                {website.country ? <Badge variant="outline">{website.country}</Badge> : null}
                {(website.languages ?? []).map((lang) => <Badge key={lang} variant="outline">{lang}</Badge>)}
                {website.verified ? <Badge className="gap-1"><ShieldCheck className="h-3 w-3" />{dict.ranking.verified}</Badge> : <Badge variant="outline" className="gap-1"><ShieldQuestion className="h-3 w-3" />{dict.ranking.pending}</Badge>}
              </div>
            </div>
          </div>
          <div className="rounded-lg border bg-background p-3 text-center">
            <div className="font-serif text-3xl font-semibold">{website.position ? `#${website.position}` : "–"}</div>
            <div className="text-xs text-muted-foreground">{dict.ranking.position}</div>
            <div className="mt-1 text-sm">{formatPositionChange(website.position_change)}</div>
          </div>
        </div>
      </header>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <section className="space-y-6">
          <Card>
            <CardHeader><CardTitle>{dict.ranking.description}</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <p className="leading-7">{description || "Sin descripción verificada."}</p>
              {website.description_i18n?.es && locale !== "es" ? <p className="text-sm text-muted-foreground"><strong>ES:</strong> {website.description_i18n.es}</p> : null}
              {website.description_i18n?.en && locale !== "en" ? <p className="text-sm text-muted-foreground"><strong>EN:</strong> {website.description_i18n.en}</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{dict.avatares.section}</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {(sections as string[]).map((slug) => (
                <div key={slug} className="flex items-center gap-3 rounded-md border p-2">
                  <SectionIcon sectionSlug={slug} locale={locale} size={32} />
                  <span className="text-sm">{sectionName(slug, locale)}</span>
                </div>
              ))}
              {(sections as string[]).length === 0 ? <p className="text-sm text-muted-foreground">Sin secciones.</p> : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>{dict.owner.positionEvolution}</CardTitle></CardHeader>
            <CardContent>
              {snapshots.length === 0 ? <p className="text-sm text-muted-foreground">Sin snapshots todavía.</p> : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead><tr className="border-b"><th className="py-2 text-left">Fecha</th><th className="text-left">Posición</th><th className="text-left">Likes</th></tr></thead>
                    <tbody>{snapshots.map((row) => <tr key={row.snapshot_date} className="border-b"><td className="py-2">{row.snapshot_date}</td><td>{row.position}</td><td>{row.likes}</td></tr>)}</tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <aside className="space-y-4">
          <Card>
            <CardContent className="space-y-4 p-4">
              <div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{dict.ranking.likes}</span><strong>{website.likes_count}</strong></div>
              <LikeButton websiteId={website.id} locale={locale} dict={dict} />
              <p className="text-xs text-muted-foreground">{dict.likes.maxReachedHelp.replace("10", String(process.env.MAX_LIKES_PER_USER ?? 10))}</p>
              <p className="text-xs text-muted-foreground">{dict.likes.onePerWebsite}</p>
              {liked ? <Badge variant="secondary">{dict.ranking.liked}</Badge> : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>{dict.ranking.status}</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex justify-between"><span>{dict.ranking.createdAt}</span><span>{new Date(website.created_at).toLocaleDateString(locale)}</span></div>
              <div className="flex justify-between"><span>{dict.ranking.change}</span><span>{formatPositionChange(website.position_change)}</span></div>
              <div className="flex justify-between"><span>{dict.filters.weekly}</span><span>{website.likes_week ?? 0}</span></div>
              <div className="flex justify-between"><span>{dict.owner.visits}</span><span>{website.visits_count ?? 0}</span></div>
              <div className="flex justify-between"><span>{dict.ranking.traffic}</span><span>{website.traffic_rank ? formatTrafficRank(website.traffic_rank, locale) : dict.ranking.trafficUnranked}</span></div>
              {website.traffic_visits_monthly ? <div className="flex justify-between"><span>{dict.ranking.traffic}</span><span>{new Intl.NumberFormat(locale).format(website.traffic_visits_monthly)}</span></div> : null}
              <p className="pt-1 text-xs text-muted-foreground">{dict.ranking.trafficNote}</p>
              {website.is_down ? <Badge variant="destructive">{dict.moderation.down}</Badge> : null}
            </CardContent>
          </Card>
        </aside>
      </div>

      {jsonLd(website, locale, canonical, categorySlug, sections as string[], description).map((item, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }} />
      ))}
    </article>
  );
}
