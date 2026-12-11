import { createClient } from "@supabase/supabase-js";
import { inflateRawSync } from "node:zlib";
import { pathToFileURL } from "node:url";
import { readFileSync } from "node:fs";
import {
  CLOUDFLARE_RADAR_URL,
  MAJESTIC_CSV_URL,
  OPEN_PAGERANK_URL,
  TRANCO_CSV_URL,
  TRANCO_LIST_ID_URL,
  TRAFFIC_SOURCES,
  UMBRELLA_CSV_URL,
  combineTrafficRanks,
  parseMajesticCsv,
  parseTrancoCsv,
  type TrafficSource,
} from "../src/lib/traffic";

/** Minimal single/multi-entry ZIP reader (stored + deflate, no zip64). */
export function unzipFirstEntry(buffer: Buffer): string {
  // End of central directory record.
  let eocd = -1;
  for (let i = buffer.length - 22; i >= 0; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error("ZIP end-of-central-directory not found");
  const entries = buffer.readUInt16LE(eocd + 10);
  const directoryOffset = buffer.readUInt32LE(eocd + 16);
  let offset = directoryOffset;
  for (let entryIndex = 0; entryIndex < entries; entryIndex++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) throw new Error("Invalid ZIP central directory");
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.subarray(offset + 46, offset + 46 + nameLength).toString("utf8");
    if (buffer.readUInt32LE(localOffset) !== 0x04034b50) throw new Error("Invalid ZIP local header");
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = buffer.subarray(dataStart, dataStart + compressedSize);
    const data = method === 8 ? inflateRawSync(compressed) : method === 0 ? Buffer.from(compressed) : null;
    if (data && name.toLowerCase().endsWith(".csv")) return data.toString("utf8");
    offset += 46 + nameLength + extraLength + commentLength;
  }
  throw new Error("No CSV entry found in ZIP");
}

const USER_AGENT = "TopChessWebsites traffic updater";

async function fetchBuffer(url: string, timeoutMs = 120000): Promise<Buffer> {
  const response = await fetch(url, { headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) throw new Error(`Fetch failed ${response.status} ${url}`);
  return Buffer.from(await response.arrayBuffer());
}

async function fetchJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  const response = await fetch(url, { headers: { "user-agent": USER_AGENT, ...headers }, signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`Fetch failed ${response.status} ${url}`);
  return response.json();
}

/** Cloudflare Radar ranking/top payload: result.top_0 = [{ rank, domain }]. */
export function parseRadarTop(payload: unknown): Map<string, number> {
  const ranks = new Map<string, number>();
  const top = (payload as { result?: { top_0?: Array<{ domain?: string; rank?: number }> } } | null)?.result?.top_0;
  if (!Array.isArray(top)) return ranks;
  for (const item of top) {
    const rank = Number(item?.rank);
    const domain = item?.domain?.toLowerCase();
    if (domain && Number.isInteger(rank) && rank > 0) ranks.set(domain, rank);
  }
  return ranks;
}

async function loadList(source: TrafficSource): Promise<Map<string, number> | null> {
  switch (source) {
    case "tranco":
      return parseTrancoCsv(unzipFirstEntry(await fetchBuffer(TRANCO_CSV_URL)));
    case "majestic":
      return parseMajesticCsv((await fetchBuffer(MAJESTIC_CSV_URL)).toString("utf8"));
    case "umbrella":
      return parseTrancoCsv(unzipFirstEntry(await fetchBuffer(UMBRELLA_CSV_URL)));
    case "radar": {
      const token = process.env.CLOUDFLARE_RADAR_TOKEN;
      if (!token) return null;
      return parseRadarTop(await fetchJson(`${CLOUDFLARE_RADAR_URL}?limit=100&location=WORLD`, { Authorization: `Bearer ${token}` }));
    }
    case "openpagerank":
      return null; // Needs the directory domains; handled in main().
  }
}

/** Open PageRank free API: global rank per domain, batches of up to 100. */
async function loadOpenPageRank(key: string, domains: string[]): Promise<Map<string, number>> {
  const ranks = new Map<string, number>();
  for (let index = 0; index < domains.length; index += 100) {
    const batch = domains.slice(index, index + 100);
    const url = new URL(OPEN_PAGERANK_URL);
    for (const domain of batch) url.searchParams.append("domains[]", domain);
    const payload = await fetchJson(url.toString(), { "API-OPR-KEY": key });
    const response = (payload as { response?: Array<{ domain?: string; rank?: number | string | null }> } | null)?.response ?? [];
    for (const item of response) {
      const rank = Number(item.rank);
      const domain = item.domain?.toLowerCase();
      if (domain && Number.isInteger(rank) && rank > 0) ranks.set(domain, rank);
    }
  }
  return ranks;
}

function seedDomains(): string[] {
  for (const file of ["seed/founders.verified.json", "seed/founders.json"]) {
    try {
      const entries = JSON.parse(readFileSync(file, "utf8")) as Array<{ url?: string }>;
      if (Array.isArray(entries)) {
        return entries
          .map((entry) => entry.url ?? "")
          .map((url) => { try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } })
          .filter(Boolean);
      }
    } catch {
      // Try the next file.
    }
  }
  return [];
}

export async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  const hasDb = Boolean(supabaseUrl && serviceRoleKey);
  if (!hasDb && !dryRun) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL/SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to update the database (or run with --dry-run).");

  const supabase = hasDb ? createClient(supabaseUrl!, serviceRoleKey!, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  let websites: Array<{ id: string; domain: string; name: string }> = [];
  let domains: string[] = [];
  if (supabase) {
    const { data, error } = await supabase.from("websites").select("id,domain,name").order("domain");
    if (error) throw error;
    websites = data ?? [];
    domains = websites.map((website) => String(website.domain).toLowerCase());
  } else {
    domains = seedDomains();
  }

  const lists: Partial<Record<TrafficSource, Map<string, number>>> = {};
  for (const source of TRAFFIC_SOURCES) {
    if (source === "openpagerank") continue;
    try {
      const ranks = await loadList(source);
      if (ranks && ranks.size > 0) {
        lists[source] = ranks;
        console.log(`${source}: ${ranks.size} domains`);
      } else {
        console.log(`${source}: skipped (no data or no token)`);
      }
    } catch (error) {
      console.warn(`${source}: skipped (${error instanceof Error ? error.message : error})`);
    }
  }
  const openPageRankKey = process.env.OPEN_PAGERANK_KEY;
  if (openPageRankKey && domains.length > 0) {
    try {
      const ranks = await loadOpenPageRank(openPageRankKey, domains);
      if (ranks.size > 0) {
        lists.openpagerank = ranks;
        console.log(`openpagerank: ${ranks.size} domains`);
      }
    } catch (error) {
      console.warn(`openpagerank: skipped (${error instanceof Error ? error.message : error})`);
    }
  }

  const usedSources = TRAFFIC_SOURCES.filter((source) => lists[source]);
  if (usedSources.length === 0) throw new Error("No traffic list could be loaded");
  let trancoListId = "";
  if (lists.tranco) {
    try {
      const response = await fetch(TRANCO_LIST_ID_URL, { signal: AbortSignal.timeout(30000) });
      if (response.ok) trancoListId = (await response.text()).trim();
    } catch {
      // The list id is informational; keep the mix label without it.
    }
  }
  const sourceLabel = `mix:${usedSources.join("+")}${trancoListId ? `@tranco:${trancoListId}` : ""}`;
  const checkedAt = new Date().toISOString();
  const mixes = combineTrafficRanks(lists);
  console.log(`lists=${usedSources.length}/${TRAFFIC_SOURCES.length} domains=${mixes.size} source=${sourceLabel}`);

  if (!hasDb) {
    for (const domain of domains) {
      const mix = mixes.get(domain);
      if (mix) console.log(mix.composite, domain, JSON.stringify(mix.ranks));
    }
    console.log(`dryRun=true websites=${domains.length}`);
    return;
  }

  let matched = 0;
  for (const website of websites) {
    const mix = mixes.get(String(website.domain).toLowerCase()) ?? null;
    if (mix) matched += 1;
    const { error } = await supabase!
      .from("websites")
      .update({
        traffic_rank: mix?.composite ?? null,
        traffic_sources: mix?.ranks ?? null,
        traffic_source: sourceLabel,
        traffic_checked_at: checkedAt,
      })
      .eq("id", website.id);
    if (error) throw error;
  }
  console.log(`Websites=${websites.length} matched=${matched} sources=${usedSources.join(",")}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => { console.error(error); process.exitCode = 1; });
}
