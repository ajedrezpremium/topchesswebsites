import type { Locale } from "./i18n/locales";

/**
 * Popularity ("web traffic") is accredited with a mix of up to five free
 * ranking lists instead of a single source:
 * - Tranco Top 1M (open CSV; Alexa successor used by researchers)
 * - Majestic Million (open CSV)
 * - Cisco Umbrella Top 1M (open CSV)
 * - Cloudflare Radar (free API token)
 * - Open PageRank (free API key)
 *
 * The composite is the geometric mean of the ranks each list reports for a
 * domain. It is a popularity signal, not a visitor count, and it never
 * reorders the community-vote ranking unless the user sorts by traffic.
 */
export const TRAFFIC_SOURCES = ["tranco", "majestic", "umbrella", "radar", "openpagerank"] as const;
export type TrafficSource = (typeof TRAFFIC_SOURCES)[number];
export type TrafficRanks = Partial<Record<TrafficSource, number>>;
export interface TrafficMix {
  composite: number;
  ranks: TrafficRanks;
}

export const TRANCO_CSV_URL = "https://tranco-list.eu/top-1m.csv.zip";
export const TRANCO_LIST_ID_URL = "https://tranco-list.eu/top-1m-id";
export const MAJESTIC_CSV_URL = "https://downloads.majestic.com/majestic_million.csv";
export const UMBRELLA_CSV_URL = "https://s3-us-west-1.amazonaws.com/umbrella-static/top-1m.csv.zip";
export const CLOUDFLARE_RADAR_URL = "https://api.cloudflare.com/client/v4/radar/ranking/top";
export const OPEN_PAGERANK_URL = "https://openpagerank.com/api/v1.0/getPageRank";

export const TRAFFIC_SOURCE_LABELS: Record<TrafficSource, string> = {
  tranco: "Tranco",
  majestic: "Majestic Million",
  umbrella: "Cisco Umbrella",
  radar: "Cloudflare Radar",
  openpagerank: "Open PageRank",
};

/** Parses `rank,domain` CSV lines (Tranco and Cisco Umbrella share this format). */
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

/** Parses the Majestic Million CSV (header row: GlobalRank,TldRank,Domain,...). */
export function parseMajesticCsv(text: string): Map<string, number> {
  const ranks = new Map<string, number>();
  const lines = text.split(/\r?\n/);
  if (lines.length === 0) return ranks;
  const header = lines[0].toLowerCase().split(",");
  const domainColumn = Math.max(0, header.indexOf("domain"));
  for (let index = 1; index < lines.length; index++) {
    const columns = lines[index].split(",");
    const rank = Number.parseInt(columns[0], 10);
    const domain = columns[domainColumn]?.trim().toLowerCase();
    if (Number.isInteger(rank) && rank > 0 && domain) ranks.set(domain, rank);
  }
  return ranks;
}

/**
 * Merges the per-list domain ranks into one composite rank per domain.
 * Lists that do not know a domain are ignored for that domain (geometric
 * mean of the available ranks), and every individual rank is kept so the UI
 * can show which lists back the popularity figure.
 */
export function combineTrafficRanks(sources: Partial<Record<TrafficSource, Map<string, number>>>): Map<string, TrafficMix> {
  const byDomain = new Map<string, TrafficRanks>();
  for (const source of TRAFFIC_SOURCES) {
    const ranks = sources[source];
    if (!ranks) continue;
    for (const [domain, rank] of ranks) {
      if (!Number.isInteger(rank) || rank <= 0) continue;
      const entry = byDomain.get(domain) ?? {};
      entry[source] = rank;
      byDomain.set(domain, entry);
    }
  }
  const combined = new Map<string, TrafficMix>();
  for (const [domain, ranks] of byDomain) {
    const values = Object.values(ranks).filter((rank): rank is number => typeof rank === "number" && rank > 0);
    if (values.length === 0) continue;
    const logSum = values.reduce((sum, rank) => sum + Math.log(rank), 0);
    combined.set(domain, { composite: Math.round(Math.exp(logSum / values.length)), ranks });
  }
  return combined;
}

export function trafficSourceCount(ranks: TrafficRanks | null | undefined): number {
  if (!ranks) return 0;
  return TRAFFIC_SOURCES.filter((source) => typeof ranks[source] === "number").length;
}

export function trafficSourcesLabel(ranks: TrafficRanks | null | undefined): string {
  if (!ranks) return "";
  return TRAFFIC_SOURCES.filter((source) => typeof ranks[source] === "number")
    .map((source) => TRAFFIC_SOURCE_LABELS[source])
    .join(" + ");
}

const OUTSIDE_LABELS: Record<Locale, string> = {
  en: "Outside a Top 1M list",
  es: "Fuera de las listas Top 1M",
  fr: "Hors des listes Top 1M",
  pt: "Fora das listas Top 1M",
  de: "Außerhalb der Top-1M-Listen",
};
const POPULARITY_LABELS: Record<Locale, string> = {
  en: "Popularity",
  es: "Popularidad",
  fr: "Popularité",
  pt: "Popularidade",
  de: "Popularität",
};

export function formatTrafficRank(rank: number | null | undefined, locale: Locale = "en"): string {
  if (!rank) return "—";
  return `#${new Intl.NumberFormat(locale).format(rank)}`;
}

export function trafficLabel(rank: number | null | undefined, locale: Locale = "en", sourceCount?: number): string {
  if (!rank) return OUTSIDE_LABELS[locale];
  const mix = sourceCount ? ` · ${sourceCount}/${TRAFFIC_SOURCES.length}` : "";
  return `${POPULARITY_LABELS[locale]} ${formatTrafficRank(rank, locale)}${mix}`;
}

export function trafficTier(rank: number | null | undefined): "elite" | "popular" | "niche" | "unranked" {
  if (!rank) return "unranked";
  if (rank <= 1000) return "elite";
  if (rank <= 50000) return "popular";
  if (rank <= 1000000) return "niche";
  return "unranked";
}
