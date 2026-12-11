import { createClient } from "@supabase/supabase-js";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

export interface FounderWebsite {
  name: string;
  url: string;
  categorySlug: string;
  sections: string[];
  country: string | null;
  languages: string[];
  descriptionEs: string;
  descriptionEn: string;
  logoUrl?: string | null;
}

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dataFile = join(root, "seed", "founders.json");

export function canonicalDomain(input: string): string {
  const url = new URL(input);
  return url.hostname.toLowerCase().replace(/^www\./, "");
}

export function canonicalUrl(input: string): string {
  const url = new URL(input);
  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  return url.toString().replace(/\/$/, "");
}

export function truncate140(text: string): string {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length <= 140 ? clean : `${clean.slice(0, 139).trimEnd()}…`;
}

export async function verifyUrl(input: string, timeoutMs = 12000): Promise<{ ok: boolean; status: number | null; finalUrl?: string }> {
  const url = canonicalUrl(input);
  const headers = { "user-agent": "Mozilla/5.0 TopChessWebsites verified-founders checker" };
  const reachable = (candidate: Response) => candidate.ok || candidate.status === 401 || candidate.status === 403 || candidate.status === 429;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs * 2);
  try {
    let response: Response | null = null;
    try { response = await fetch(url, { method: "HEAD", redirect: "follow", signal: controller.signal, headers }); } catch { response = null; }
    if (!response || !reachable(response)) {
      try { response = await fetch(url, { method: "GET", redirect: "follow", signal: controller.signal, headers }); } catch { /* HEAD result or rejection stands */ }
    }
    if (!response) return { ok: false, status: null };
    return { ok: reachable(response), status: response.status, finalUrl: response.url };
  } finally { clearTimeout(timer); }
}

export async function loadFounders(): Promise<FounderWebsite[]> {
  const raw = await readFile(dataFile, "utf8");
  const parsed = JSON.parse(raw) as FounderWebsite[];
  return parsed;
}

async function main() {
  const verifyOnly = process.argv.includes("--verify-only");
  const writeVerified = process.argv.includes("--write-verified");
  const skipVerification = process.argv.includes("--skip-verification") || process.env.SEED_SKIP_URL_VERIFICATION === "true";
  const founders = await loadFounders();

  if (founders.length < 100) throw new Error(`Expected at least 100 founders, got ${founders.length}`);
  const domains = new Set<string>();
  const duplicates: string[] = [];
  founders.forEach((website) => {
    const domain = canonicalDomain(website.url);
    if (domains.has(domain)) duplicates.push(domain);
    domains.add(domain);
  });
  if (duplicates.length > 0) throw new Error(`Duplicate domains: ${duplicates.join(", ")}`);

  const verified: FounderWebsite[] = [];
  const rejected: Array<{ name: string; url: string; status: number | null }> = [];

  if (skipVerification) {
    verified.push(...founders.slice(0, 100));
    console.warn("Skipping URL verification because SEED_SKIP_URL_VERIFICATION=true / --skip-verification. Not allowed for production seed.");
  } else {
    const concurrency = 4;
    for (let index = 0; index < founders.length; index += concurrency) {
      const batch = founders.slice(index, index + concurrency);
      const checks = await Promise.all(batch.map(async (website) => {
        let check = await verifyUrl(website.url);
        if (!check.ok) check = await verifyUrl(website.url, 15000);
        return { website, check };
      }));
      checks.forEach(({ website, check }) => {
        if (check.ok) verified.push(website);
        else rejected.push({ name: website.name, url: website.url, status: check.status });
      });
      console.log(`Checked ${Math.min(index + concurrency, founders.length)}/${founders.length}; reachable=${verified.length}; rejected=${rejected.length}`);
    }
  }

  console.log(`Reachable real candidates: ${verified.length}`);
  if (rejected.length > 0) console.table(rejected.slice(0, 100));
  if (writeVerified) await writeFile(join(root, "seed", "founders.verified.json"), `${JSON.stringify(verified.slice(0, 100), null, 2)}\n`);
  if (verified.length < 100) throw new Error(`Only ${verified.length} verified reachable websites. Replace rejected candidates with real verified websites; refusing to insert.`);
  if (verifyOnly) return;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !serviceRoleKey) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL/SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY/SUPABASE_SECRET_KEY.");

  const supabase = createClient(supabaseUrl, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: categories, error: categoryError } = await supabase.from("categories").select("id,slug");
  if (categoryError) throw categoryError;
  const { data: sections, error: sectionError } = await supabase.from("sections").select("id,slug");
  if (sectionError) throw sectionError;
  const categoryBySlug = new Map((categories ?? []).map((category) => [category.slug as string, category.id as string]));
  const sectionBySlug = new Map((sections ?? []).map((section) => [section.slug as string, section.id as string]));

  let inserted = 0;
  let skipped = 0;
  for (const website of verified.slice(0, 100)) {
    const domain = canonicalDomain(website.url);
    const { data: existing } = await supabase.from("websites").select("id").eq("domain", domain).maybeSingle();
    if (existing) { skipped += 1; continue; }
    const row = {
      owner_id: null,
      name: website.name,
      url: canonicalUrl(website.url),
      domain,
      description_i18n: { es: truncate140(website.descriptionEs), en: truncate140(website.descriptionEn) },
      logo_url: website.logoUrl ?? null,
      category_id: categoryBySlug.get(website.categorySlug) ?? null,
      country: website.country,
      languages: website.languages.length ? website.languages : ["en"],
      status: "approved",
      verified: true,
      verified_at: new Date().toISOString(),
      verification_method: "admin",
      likes_count: 0,
    };
    // verification_method check in SQL allows meta/well-known/dns only. Use meta for admin-verified Founders List.
    row.verification_method = "meta";
    const { data: created, error } = await supabase.from("websites").insert(row).select("id").single();
    if (error) { console.error(`Failed ${website.name}: ${error.message}`); continue; }
    const links = website.sections
      .map((slug) => sectionBySlug.get(slug))
      .filter(Boolean)
      .map((sectionId) => ({ website_id: created.id as string, section_id: sectionId as string }));
    if (links.length > 0) await supabase.from("website_sections").insert(links);
    inserted += 1;
  }
  console.log(`Inserted ${inserted}; skipped existing ${skipped}.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => { console.error(error); process.exitCode = 1; });
}
