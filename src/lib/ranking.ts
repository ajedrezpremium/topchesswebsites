import type { SupabaseClient } from "@supabase/supabase-js";
import type { Locale } from "./i18n/locales";
import type { RankingFilters, RankingResult, Website } from "./types";

export const RANKING_SORTS = [
  "position",
  "change",
  "name",
  "url",
  "category",
  "sections",
  "country",
  "language",
  "description",
  "likes",
  "likes_week",
  "traffic",
  "created_at",
  "status",
] as const;

export type RankingSort = (typeof RANKING_SORTS)[number];

export const DEFAULT_PAGE_SIZE = 25;
export const MAX_PAGE_SIZE = 100;

const SORT_COLUMNS: Record<RankingSort, string> = {
  position: "position",
  change: "position_change",
  name: "name",
  url: "url",
  category: "category_slug",
  sections: "sections_sort",
  country: "country",
  language: "language_sort",
  description: "description_sort",
  likes: "likes_count",
  likes_week: "likes_week",
  traffic: "traffic_rank",
  created_at: "created_at",
  status: "status",
};

export function normalizeSort(input: string | undefined): RankingSort {
  return (RANKING_SORTS as readonly string[]).includes(input ?? "") ? (input as RankingSort) : "position";
}

export function normalizeDirection(input: string | undefined, sort: RankingSort): "asc" | "desc" {
  if (input === "asc" || input === "desc") return input;
  if (sort === "name" || sort === "url" || sort === "category" || sort === "country" || sort === "created_at") return "asc";
  if (sort === "likes" || sort === "likes_week" || sort === "change") return "desc";
  return "asc";
}

export function clampPage(input: number | undefined): number {
  if (!Number.isFinite(input) || !input || input < 1) return 1;
  return Math.floor(input);
}

export function clampPageSize(input: number | undefined): number {
  if (!Number.isFinite(input) || !input || input < 1) return DEFAULT_PAGE_SIZE;
  return Math.min(Math.floor(input), MAX_PAGE_SIZE);
}

export function sanitizeCountryFilter(input: string | undefined): string | undefined {
  const value = (input ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(value) ? value : undefined;
}

export function sanitizeLanguageFilter(input: string | undefined): string | undefined {
  const value = (input ?? "").trim().toLowerCase();
  return /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(value) ? value : undefined;
}

export function sanitizeSearchFilter(input: string | undefined): string | undefined {
  const value = (input ?? "").trim().replace(/[%_]/g, "").slice(0, 120);
  return value.length > 0 ? value : undefined;
}

export function emptyRanking(filters: RankingFilters = {}, configured = false, error?: string): RankingResult {
  const page = clampPage(filters.page);
  const pageSize = clampPageSize(filters.pageSize);
  return { websites: [], total: 0, page, pageSize, hasMore: false, configured, error };
}

export async function fetchRanking(supabase: SupabaseClient, filters: RankingFilters = {}): Promise<RankingResult> {
  const page = clampPage(filters.page);
  const pageSize = clampPageSize(filters.pageSize);
  const sort = normalizeSort(filters.sort);
  const direction = normalizeDirection(filters.direction, sort);
  const query = sanitizeSearchFilter(filters.query);
  const category = (filters.category ?? "").trim();
  const section = (filters.section ?? "").trim();
  const language = sanitizeLanguageFilter(filters.language);
  const country = sanitizeCountryFilter(filters.country);

  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let request = supabase
    .from("ranking")
    .select("*", { count: "exact" })
    .eq("status", filters.status ?? "approved");

  if (query) {
    const pattern = `%${query}%`;
    request = request.or(
      [
        `name.ilike.${pattern}`,
        `domain.ilike.${pattern}`,
        `url.ilike.${pattern}`,
        `country.ilike.${pattern}`,
        `description_sort.ilike.${pattern}`,
        `sections_sort.ilike.${pattern}`,
        `category_slug.ilike.${pattern}`,
        `language_sort.ilike.${pattern}`,
      ].join(","),
    );
  }
  if (category) request = request.eq("category_slug", category);
  if (language) request = request.contains("languages", [language]);
  if (country) request = request.eq("country", country);
  if (filters.novedades) {
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    request = request.gte("created_at", since);
  }

  if (section) {
    const { data: sectionRow, error: sectionError } = await supabase
      .from("sections")
      .select("id")
      .eq("slug", section)
      .maybeSingle();
    if (sectionError) return emptyRanking(filters, true, sectionError.message);
    if (!sectionRow?.id) return emptyRanking(filters, true);
    const { data: links, error: linksError } = await supabase
      .from("website_sections")
      .select("website_id")
      .eq("section_id", sectionRow.id);
    if (linksError) return emptyRanking(filters, true, linksError.message);
    const ids = (links ?? []).map((link) => String(link.website_id));
    if (ids.length === 0) return emptyRanking(filters, true);
    request = request.in("id", ids);
  }

  const sortColumn = filters.weekly ? "likes_week" : SORT_COLUMNS[sort];
  const effectiveDirection = filters.weekly ? "desc" : direction;
  request = request.order(sortColumn, { ascending: effectiveDirection === "asc", nullsFirst: false });
  if (sort !== "position") request = request.order("position", { ascending: true });
  request = request.order("created_at", { ascending: true });

  const { data, count, error } = await request.range(from, to);
  if (error) return emptyRanking(filters, true, error.message);

  const total = count ?? data?.length ?? 0;
  return {
    websites: ((data ?? []) as unknown as Website[]).map((website) => ({
      ...website,
      sections: website.section_slugs ?? website.sections ?? [],
    })),
    total,
    page,
    pageSize,
    hasMore: from + (data?.length ?? 0) < total,
    configured: true,
  };
}

export function rankingDescription(website: Website, locale: Locale): string {
  const i18n = website.description_i18n ?? {};
  return i18n[locale] ?? i18n.es ?? i18n.en ?? i18n.gl ?? "";
}

export function positionChangeLabel(change: number | null | undefined): "up" | "down" | "same" | "new" {
  if (change === null || change === undefined) return "new";
  if (change > 0) return "up";
  if (change < 0) return "down";
  return "same";
}

export function formatPositionChange(change: number | null | undefined): string {
  if (change === null || change === undefined) return "–";
  if (change > 0) return `▲ ${change}`;
  if (change < 0) return `▼ ${Math.abs(change)}`;
  return "– 0";
}

export function buildRankingHref(locale: Locale, params: Record<string, string | number | boolean | undefined>, page?: number): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === "" || value === false) return;
    search.set(key, String(value));
  });
  if (page && page > 1) search.set("page", String(page));
  const qs = search.toString();
  return `/${locale}${qs ? `?${qs}` : ""}`;
}
