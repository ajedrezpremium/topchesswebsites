import { createClient } from "@supabase/supabase-js";
import { inflateRawSync } from "node:zlib";
import { parseTrancoCsv, TRANCO_CSV_URL, TRANCO_LIST_ID_URL, TRANCO_SOURCE } from "../src/lib/traffic";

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

async function fetchText(url: string): Promise<string> {
  const response = await fetch(url, { headers: { "user-agent": "TopChessWebsites traffic updater" }, signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw new Error(`Fetch failed ${response.status} ${url}`);
  return response.text();
}

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const csvBuffer = Buffer.from(await (await fetch(TRANCO_CSV_URL, { signal: AbortSignal.timeout(120000) })).arrayBuffer());
  const csvText = unzipFirstEntry(csvBuffer);
  const ranks = parseTrancoCsv(csvText);
  let listId = "latest";
  try { listId = (await fetchText(TRANCO_LIST_ID_URL)).trim() || "latest"; } catch { /* keep latest */ }
  const source = `${TRANCO_SOURCE}:${listId}`;
  const checkedAt = new Date().toISOString();
  console.log(`Tranco domains=${ranks.size} list=${source}`);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !serviceRoleKey) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL/SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to update the database (or use --dry-run with founders fallback).");

  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: websites, error } = await supabase.from("websites").select("id,domain,name").order("domain");
  if (error) throw error;
  const rows = websites ?? [];
  let matched = 0;
  for (const website of rows) {
    const domain = String(website.domain).toLowerCase();
    const rank = ranks.get(domain) ?? null;
    if (rank) matched += 1;
    if (dryRun) {
      if (rank) console.log(rank, domain, website.name);
      continue;
    }
    const { error: updateError } = await supabase
      .from("websites")
      .update({ traffic_rank: rank, traffic_source: source, traffic_checked_at: checkedAt })
      .eq("id", website.id);
    if (updateError) throw updateError;
  }
  console.log(`Websites=${rows.length} matchedTop1M=${matched} dryRun=${dryRun} source=${source}`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
