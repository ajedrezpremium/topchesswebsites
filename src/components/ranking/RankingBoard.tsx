"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, LayoutGrid, TableIcon, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CategoryAvatar } from "@/components/avatar/CategoryAvatar";
import { SectionIcon } from "@/components/avatar/SectionIcon";
import { categoryName, sectionName } from "@/lib/categories";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { formatPositionChange, positionChangeLabel, rankingDescription } from "@/lib/ranking";
import { formatTrafficRank, trafficLabel, trafficSourceCount, trafficSourcesLabel } from "@/lib/traffic";
import type { RankingResult, Website } from "@/lib/types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { LikeButton } from "./LikeButton";

interface RankingBoardProps {
  locale: Locale;
  dict: Dictionary;
  initialResult: RankingResult;
  queryKey: string;
  params: Record<string, string>;
  view?: "table" | "cards";
}

function websiteCategory(website: Website): string {
  return website.category_slug ?? "";
}

function websiteSections(website: Website): string[] {
  return website.section_slugs ?? website.sections ?? [];
}

function countryLabel(country: string | null | undefined, locale: Locale): string {
  if (!country) return "–";
  try {
    const display = new Intl.DisplayNames([locale], { type: "region" });
    return display.of(country) ?? country;
  } catch {
    return country;
  }
}

function WebsiteLogo({ website, locale, size = 44 }: { website: Website; locale: Locale; size?: number }) {
  if (website.logo_url) {
    return <Image src={website.logo_url} alt={`${website.name} logo`} width={size} height={size} className="rounded-md object-contain" />;
  }
  return <CategoryAvatar categorySlug={websiteCategory(website)} locale={locale} size={size} />;
}

function PositionChange({ website }: { website: Website }) {
  const change = website.position_change;
  const kind = positionChangeLabel(change);
  const Icon = kind === "up" ? ArrowUp : kind === "down" ? ArrowDown : undefined;
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${kind === "up" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : kind === "down" ? "bg-red-500/15 text-red-700 dark:text-red-300" : "bg-muted text-muted-foreground"}`}
      title={kind === "new" ? "Sin snapshot de hace 7 días" : `Variación vs. hace 7 días`}
    >
      {Icon ? <Icon className="mr-0.5 h-3 w-3" aria-hidden="true" /> : null}
      {formatPositionChange(change)}
    </span>
  );
}

export function RankingBoard({ locale, dict, initialResult, queryKey, params, view = "table" }: RankingBoardProps) {
  const [items, setItems] = useState<Website[]>(initialResult.websites);
  const [total, setTotal] = useState(initialResult.total);
  const [page, setPage] = useState(initialResult.page);
  const [hasMore, setHasMore] = useState(initialResult.hasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [mode, setMode] = useState<"table" | "cards">(view);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- synchronize with newly rendered server results
    setItems(initialResult.websites);
     
    setTotal(initialResult.total);
     
    setPage(initialResult.page);
     
    setHasMore(initialResult.hasMore);
  }, [initialResult, queryKey]);

  const queryString = useMemo(() => {
    const search = new URLSearchParams(params);
    search.set("locale", locale);
    return search.toString();
  }, [locale, params]);

  const refresh = useCallback(async () => {
    const response = await fetch(`/api/ranking?${queryString}`);
    if (!response.ok) return;
    const result = (await response.json()) as RankingResult;
    setItems(result.websites);
    setTotal(result.total);
    setPage(result.page);
    setHasMore(result.hasMore);
  }, [queryString]);

  const instanceId = useId().replace(/[^a-zA-Z0-9_-]/g, "");

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const scheduleRefresh = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => void refresh(), 300);
    };
    // Unique channel per board instance: the home renders a featured Top 10
    // board plus the full ranking board, and Supabase reuses a channel with
    // the same name, which throws when adding callbacks after subscribe().
    const channel = supabase
      .channel(`topchesswebsites-ranking-live-${instanceId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "websites" }, scheduleRefresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "likes" }, scheduleRefresh)
      .subscribe();
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      void supabase.removeChannel(channel);
    };
  }, [refresh, instanceId]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const search = new URLSearchParams(queryString);
      search.set("page", String(page + 1));
      const response = await fetch(`/api/ranking?${search.toString()}`);
      if (!response.ok) return;
      const result = (await response.json()) as RankingResult;
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...result.websites.filter((item) => !seen.has(item.id))];
      });
      setPage(result.page);
      setHasMore(result.hasMore);
    } finally {
      setLoadingMore(false);
    }
  }

  const description = (website: Website) => rankingDescription(website, locale);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted-foreground">
          {dict.ranking.showing} {items.length} {dict.ranking.of} {total}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant={mode === "table" ? "default" : "outline"} size="sm" onClick={() => setMode("table")} className="gap-2">
            <TableIcon className="h-4 w-4" /> {dict.ranking.tableView}
          </Button>
          <Button type="button" variant={mode === "cards" ? "default" : "outline"} size="sm" onClick={() => setMode("cards")} className="gap-2">
            <LayoutGrid className="h-4 w-4" /> {dict.ranking.cardsView}
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">{dict.ranking.noResults}</div>
      ) : mode === "table" ? (
        <div className="overflow-x-auto rounded-2xl border bg-card shadow-sm">
          <table className="w-full min-w-[980px] text-[13px]">
            <thead className="bg-muted text-left text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="px-2.5 py-2.5">{dict.ranking.position}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.change}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.avatar}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.name}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.url}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.category}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.sections}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.country}</th>
                <th className="hidden px-2.5 py-2.5 2xl:table-cell">{dict.ranking.language}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.description}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.likes}</th>
                <th className="px-2.5 py-2.5" title={dict.ranking.trafficNote}>{dict.ranking.traffic}</th>
                <th className="hidden px-2.5 py-2.5 2xl:table-cell">{dict.ranking.createdAt}</th>
                <th className="px-2.5 py-2.5">{dict.ranking.status}</th>
              </tr>
            </thead>
            <tbody>
              {items.map((website, index) => (
                <tr key={website.id} className={`border-t align-top transition-colors hover:bg-primary/5 ${index % 2 === 1 ? "bg-muted/25" : ""}`}>
                  <td className="px-2.5 py-2.5">
                    {(() => { const pos = website.position ?? index + 1; const medal = pos === 1 ? "bg-amber-400 text-amber-950" : pos === 2 ? "bg-slate-300 text-slate-900" : pos === 3 ? "bg-[#cd7f32] text-white" : ""; return medal ? <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-serif text-xs font-bold tabular-nums shadow-sm ${medal}`} aria-label={`#${pos}`}>{pos}</span> : <span className="pl-1 font-serif text-sm font-semibold tabular-nums text-muted-foreground">{pos}</span>; })()}
                  </td>
                  <td className="px-2.5 py-2.5 text-xs"><PositionChange website={website} /></td>
                  <td className="px-2.5 py-2.5"><WebsiteLogo website={website} locale={locale} /></td>
                  <td className="px-2.5 py-2.5">
                    <Link href={`/${locale}/websites/${website.id}`} className="line-clamp-2 max-w-40 font-semibold hover:underline" title={website.name}>{website.name}</Link>
                    {website.is_down ? <Badge variant="destructive" className="ml-2">down</Badge> : null}
                  </td>
                  <td className="px-2.5 py-2.5">
                    <a href={website.url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-36 items-center gap-1 truncate text-primary hover:underline" title={website.url}>
                      <span className="truncate">{website.domain}</span><ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  </td>
                  <td className="px-2.5 py-2.5"><Link href={`/${locale}/categorias/${websiteCategory(website)}`}><Badge variant="secondary" className="whitespace-nowrap hover:underline">{categoryName(websiteCategory(website), locale)}</Badge></Link></td>
                  <td className="px-2.5 py-2.5">
                    {(() => {
                      const slugs = websiteSections(website);
                      if (slugs.length === 0) return <span className="text-muted-foreground">–</span>;
                      return (
                        <div className="flex max-w-44 flex-wrap items-center gap-1" title={slugs.map((slug) => sectionName(slug, locale)).join(" · ")}>
                          {slugs.slice(0, 2).map((slug) => (
                            <span key={slug} className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[11px]">
                              <SectionIcon sectionSlug={slug} locale={locale} size={14} />
                              <span className="max-w-20 truncate">{sectionName(slug, locale)}</span>
                            </span>
                          ))}
                          {slugs.length > 2 ? <span className="rounded-full border px-1.5 py-0.5 text-[11px] text-muted-foreground">+{slugs.length - 2}</span> : null}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-2.5 py-2.5 whitespace-nowrap">{countryLabel(website.country, locale)}</td>
                  <td className="hidden px-2.5 py-2.5 2xl:table-cell">{(website.languages ?? []).join(", ") || "–"}</td>
                  <td className="max-w-56 px-2.5 py-2.5 text-muted-foreground" title={description(website)}>
                    <span className="line-clamp-2">{description(website).slice(0, 140)}</span>
                  </td>
                  <td className="px-2.5 py-2.5">
                    <div className="mb-1.5 font-semibold tabular-nums">{website.likes_count}</div>
                    <LikeButton websiteId={website.id} locale={locale} dict={dict} compact />
                  </td>
                  <td className="px-2.5 py-2.5 whitespace-nowrap" title={website.traffic_rank ? `${dict.ranking.trafficNote}${website.traffic_sources ? ` (${trafficSourcesLabel(website.traffic_sources)})` : ""}` : dict.ranking.trafficUnranked}>
                    {website.traffic_rank ? <span className="inline-flex items-center gap-1 font-medium"><TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />{formatTrafficRank(website.traffic_rank, locale)}{website.traffic_sources ? <span className="text-[10px] font-normal text-muted-foreground">{trafficSourceCount(website.traffic_sources)}/5</span> : null}</span> : <span className="text-muted-foreground">—</span>}
                  </td>
                  <td className="hidden px-2.5 py-2.5 whitespace-nowrap 2xl:table-cell">{new Date(website.created_at).toLocaleDateString(locale)}</td>
                  <td className="px-2.5 py-2.5">
                    <Badge variant={website.verified ? "default" : "outline"} className="whitespace-nowrap">{website.verified ? dict.ranking.verified : dict.ranking.pending}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((website, index) => (
            <Card key={website.id} className="flex h-full flex-col">
              <CardHeader className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <WebsiteLogo website={website} locale={locale} />
                    <div>
                      <div className="text-xs text-muted-foreground">#{website.position ?? index + 1} · <PositionChange website={website} /></div>
                      <CardTitle className="mt-1 font-serif text-lg">
                        <Link href={`/${locale}/websites/${website.id}`} className="hover:underline">{website.name}</Link>
                      </CardTitle>
                    </div>
                  </div>
                  <Badge variant={website.verified ? "default" : "outline"}>{website.verified ? dict.ranking.verified : dict.ranking.pending}</Badge>
                </div>
                <div className="flex flex-wrap gap-1">
                  <Link href={`/${locale}/categorias/${websiteCategory(website)}`}><Badge variant="secondary" className="hover:underline">{categoryName(websiteCategory(website), locale)}</Badge></Link>
                  {website.country ? <Badge variant="outline">{website.country}</Badge> : null}
                  {(website.languages ?? []).slice(0, 3).map((lang) => <Badge key={lang} variant="outline">{lang}</Badge>)}
                  {website.traffic_rank ? <Badge variant="outline" className="gap-1" title={`${dict.ranking.trafficNote}${website.traffic_sources ? ` (${trafficSourcesLabel(website.traffic_sources)})` : ""}`}><TrendingUp className="h-3 w-3" aria-hidden="true" />{trafficLabel(website.traffic_rank, locale, trafficSourceCount(website.traffic_sources))}</Badge> : null}
                </div>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col justify-between gap-4">
                <p className="text-sm text-muted-foreground">{description(website).slice(0, 180)}</p>
                <div className="flex flex-wrap gap-1">
                  {websiteSections(website).slice(0, 5).map((slug) => <span key={slug} className="text-xs text-muted-foreground">{sectionName(slug, locale)}</span>)}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <a href={website.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
                    {dict.ranking.visit}<ExternalLink className="h-3 w-3" />
                  </a>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{website.likes_count}</span>
                    <LikeButton websiteId={website.id} locale={locale} dict={dict} compact />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {hasMore ? (
        <div className="flex justify-center">
          <Button type="button" variant="outline" onClick={() => void loadMore()} disabled={loadingMore}>
            {loadingMore ? dict.ranking.loading : dict.ranking.loadMore}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
