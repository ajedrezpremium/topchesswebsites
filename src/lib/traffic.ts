import type { Locale } from "./i18n/locales";

export const TRANCO_CSV_URL = "https://tranco-list.eu/top-1m.csv.zip";
export const TRANCO_LIST_ID_URL = "https://tranco-list.eu/top-1m-id";
export const TRANCO_SOURCE = "tranco";

/**
 * Alexa was discontinued in 2022. Tranco is the reproducible successor used
 * by researchers: same `rank,domain` CSV format, aggregated from CrUX,
 * Cloudflare Radar, Cisco Umbrella, Majestic and Farsight. The rank is a
 * popularity signal, not a visitor count, and it never reorders the
 * community-vote ranking by itself.
 */
export function parseTrancoCsv(text: string): Map<string, number> {
  const ranks = new Map<string, number>();
  for (const line of text.split(/\r?\n/)) {
    const comma = line.indexOf(",");
    if (comma <= 0) continue;
    const rank = Number.parseInt(line.slice(0, comma), 10);
    const domain = line.slice(comma + 1).trim().toLowerCase();
    if (Number.isInteger(rank) && rank > 0 && domain) ranks.set(domain, rank);
  }
  return ranks;
}

export function formatTrafficRank(rank: number | null | undefined, locale: Locale = "es"): string {
  if (!rank) return "—";
  return `#${new Intl.NumberFormat(locale).format(rank)}`;
}

export function trafficLabel(rank: number | null | undefined, locale: Locale = "es"): string {
  if (!rank) {
    if (locale === "en") return "Outside Tranco Top 1M";
    if (locale === "gl") return "Fóra do Top 1M de Tranco";
    return "Fuera del Top 1M de Tranco";
  }
  return `Tranco ${formatTrafficRank(rank, locale)}`;
}

export function trafficTier(rank: number | null | undefined): "elite" | "popular" | "niche" | "unranked" {
  if (!rank) return "unranked";
  if (rank <= 1000) return "elite";
  if (rank <= 50000) return "popular";
  if (rank <= 1000000) return "niche";
  return "unranked";
}
