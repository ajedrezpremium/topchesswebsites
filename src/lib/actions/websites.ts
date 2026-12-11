"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient, getAuthUser } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  extractDomain,
  normalizeCountry,
  normalizeLanguages,
  normalizeUrl,
  parseCheckbox,
  parseCommaList,
  sanitizePlainText,
  websiteSubmissionSchema,
} from "@/lib/validation";
import { CATEGORY_SLUGS, SECTION_SLUGS } from "@/lib/categories";
import { MAX_LIKES_PER_USER, SITE_NAME } from "@/lib/site";
import type { LikeToggleResult, Website } from "@/lib/types";
import { assertSafeExternalUrl } from "@/lib/validation";

export interface ActionResult {
  ok: boolean;
  error?: string;
  id?: string;
  message?: string;
}

function revalidateAll(locale = "es", id?: string) {
  revalidatePath(`/${locale}`);
  revalidatePath(`/${locale}/mis-webs`);
  if (id) revalidatePath(`/${locale}/websites/${id}`);
}

function cleanSections(values: string[]): string[] {
  const allowed = new Set<string>(SECTION_SLUGS);
  return [...new Set(values.map((value) => value.trim()).filter((value) => allowed.has(value)))].slice(0, 10);
}

function buildDescription(formData: FormData): Record<string, string> {
  const description: Record<string, string> = {};
  const es = sanitizePlainText(String(formData.get("descriptionEs") ?? formData.get("description_es") ?? ""), 1000).trim();
  const en = sanitizePlainText(String(formData.get("descriptionEn") ?? formData.get("description_en") ?? ""), 1000).trim();
  const fr = sanitizePlainText(String(formData.get("descriptionFr") ?? formData.get("description_fr") ?? ""), 1000).trim();
  const pt = sanitizePlainText(String(formData.get("descriptionPt") ?? formData.get("description_pt") ?? ""), 1000).trim();
  const de = sanitizePlainText(String(formData.get("descriptionDe") ?? formData.get("description_de") ?? ""), 1000).trim();
  if (es) description.es = es;
  if (en) description.en = en;
  if (fr) description.fr = fr;
  if (pt) description.pt = pt;
  if (de) description.de = de;
  if (!description.es && !description.en && !description.fr && !description.pt && !description.de) description.en = "";
  return description;
}

async function getCategoryId(categorySlug: string): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.from("categories").select("id").eq("slug", categorySlug).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

async function replaceSections(websiteId: string, sectionSlugs: string[]): Promise<string | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return "supabase_not_configured";
  const slugs = cleanSections(sectionSlugs);
  if (slugs.length === 0) {
    const { error } = await supabase.from("website_sections").delete().eq("website_id", websiteId);
    return error?.message ?? null;
  }
  const { data: sections, error: readError } = await supabase.from("sections").select("id,slug").in("slug", slugs);
  if (readError) return readError.message;
  const { error: deleteError } = await supabase.from("website_sections").delete().eq("website_id", websiteId);
  if (deleteError) return deleteError.message;
  const rows = (sections ?? []).map((section) => ({ website_id: websiteId, section_id: section.id as string }));
  if (rows.length === 0) return null;
  const { error: insertError } = await supabase.from("website_sections").insert(rows);
  return insertError?.message ?? null;
}

function formSections(formData: FormData): string[] {
  const multi = formData.getAll("sections").map(String);
  const comma = parseCommaList(formData.get("sectionsCsv"));
  const named = SECTION_SLUGS.filter((slug) => parseCheckbox(formData.get(`section_${slug}`)));
  return [...multi, ...comma, ...named];
}

function formCategory(formData: FormData): string {
  const value = String(formData.get("categorySlug") ?? formData.get("category") ?? formData.get("category_slug") ?? "informacion");
  return (CATEGORY_SLUGS as string[]).includes(value) ? value : "informacion";
}

function formLanguages(formData: FormData): string[] {
  const raw = formData.get("languages");
  const parsed = parseCommaList(raw);
  return normalizeLanguages(parsed.length > 0 ? parsed : ["en"]);
}

export async function createWebsite(formData: FormData, locale = "es"): Promise<ActionResult> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return { ok: false, error: "login_required" };

  const parsed = websiteSubmissionSchema.safeParse({
    name: sanitizePlainText(String(formData.get("name") ?? ""), 120),
    url: String(formData.get("url") ?? ""),
    categorySlug: formCategory(formData),
    sections: formSections(formData),
    country: normalizeCountry(String(formData.get("country") ?? "")) ?? undefined,
    languages: formLanguages(formData),
    descriptionEs: String(formData.get("descriptionEs") ?? formData.get("description_es") ?? ""),
    descriptionEn: String(formData.get("descriptionEn") ?? formData.get("description_en") ?? ""),
    descriptionFr: String(formData.get("descriptionFr") ?? formData.get("description_fr") ?? ""),
    descriptionPt: String(formData.get("descriptionPt") ?? formData.get("description_pt") ?? ""),
    descriptionDe: String(formData.get("descriptionDe") ?? formData.get("description_de") ?? ""),
  });

  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "invalid" };

  let domain = "";
  let canonicalUrl = "";
  try {
    canonicalUrl = normalizeUrl(parsed.data.url);
    domain = extractDomain(canonicalUrl);
  } catch {
    return { ok: false, error: "invalid_url" };
  }

  const categoryId = await getCategoryId(parsed.data.categorySlug);
  const description = buildDescription(formData);
  const row = {
    owner_id: user.id,
    name: parsed.data.name,
    url: canonicalUrl,
    domain,
    description_i18n: description,
    logo_url: null,
    category_id: categoryId,
    country: normalizeCountry(parsed.data.country),
    languages: parsed.data.languages,
    status: "pending",
    verified: false,
  };

  const { data, error } = await supabase.from("websites").insert(row).select("id").single();
  if (error) {
    if (error.code === "23505" || error.message.toLowerCase().includes("duplicate")) return { ok: false, error: "duplicate_domain" };
    return { ok: false, error: error.message };
  }

  const id = String(data.id);
  const sectionError = await replaceSections(id, parsed.data.sections);
  if (sectionError) return { ok: false, error: sectionError, id };

  // Best-effort AI enrichment happens in /api/ai/suggest; submissions are never blocked by AI.
  revalidateAll(locale, id);
  return { ok: true, id };
}

export async function updateWebsite(websiteId: string, formData: FormData, locale = "es"): Promise<ActionResult> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return { ok: false, error: "login_required" };

  const { data: existing } = await supabase.from("websites").select("*").eq("id", websiteId).maybeSingle();
  if (!existing) return { ok: false, error: "not_found" };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isAdmin = profile?.role === "admin";
  if (existing.owner_id !== user.id && !isAdmin) return { ok: false, error: "forbidden" };

  const parsed = websiteSubmissionSchema.safeParse({
    name: sanitizePlainText(String(formData.get("name") ?? ""), 120),
    url: String(formData.get("url") ?? ""),
    categorySlug: formCategory(formData),
    sections: formSections(formData),
    country: normalizeCountry(String(formData.get("country") ?? "")) ?? undefined,
    languages: formLanguages(formData),
    descriptionEs: String(formData.get("descriptionEs") ?? formData.get("description_es") ?? ""),
    descriptionEn: String(formData.get("descriptionEn") ?? formData.get("description_en") ?? ""),
    descriptionFr: String(formData.get("descriptionFr") ?? formData.get("description_fr") ?? ""),
    descriptionPt: String(formData.get("descriptionPt") ?? formData.get("description_pt") ?? ""),
    descriptionDe: String(formData.get("descriptionDe") ?? formData.get("description_de") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "invalid" };

  let canonicalUrl = "";
  let domain = "";
  try {
    canonicalUrl = normalizeUrl(parsed.data.url);
    domain = extractDomain(canonicalUrl);
  } catch {
    return { ok: false, error: "invalid_url" };
  }

  const categoryId = await getCategoryId(parsed.data.categorySlug);
  const update = {
    name: parsed.data.name,
    url: canonicalUrl,
    domain,
    description_i18n: buildDescription(formData),
    category_id: categoryId,
    country: normalizeCountry(parsed.data.country),
    languages: parsed.data.languages,
  };
  const { error } = await supabase.from("websites").update(update).eq("id", websiteId);
  if (error) {
    if (error.code === "23505") return { ok: false, error: "duplicate_domain" };
    return { ok: false, error: error.message };
  }
  const sectionError = await replaceSections(websiteId, parsed.data.sections);
  if (sectionError) return { ok: false, error: sectionError };
  revalidateAll(locale, websiteId);
  return { ok: true, id: websiteId };
}

export async function toggleLike(websiteId: string, locale = "es"): Promise<LikeToggleResult> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return { ok: false, error: "login_required", message: "login_required" };

  const { data: website } = await supabase.from("websites").select("id,name,likes_count").eq("id", websiteId).maybeSingle();
  if (!website) return { ok: false, error: "not_found", message: "not_found" };

  const { data: existing } = await supabase
    .from("likes")
    .select("website_id")
    .eq("user_id", user.id)
    .eq("website_id", websiteId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("likes").delete().eq("user_id", user.id).eq("website_id", websiteId);
    if (error) return { ok: false, error: "unknown", message: error.message };
    revalidateAll(locale, websiteId);
    return { ok: true, liked: false, likesCount: Math.max((website.likes_count as number) - 1, 0) };
  }

  const { count } = await supabase.from("likes").select("*", { count: "exact", head: true }).eq("user_id", user.id);
  if ((count ?? 0) >= MAX_LIKES_PER_USER) {
    return { ok: false, error: "max_likes", message: `MAX_LIKES_REACHED:${MAX_LIKES_PER_USER}` };
  }

  const { error } = await supabase.from("likes").insert({ user_id: user.id, website_id: websiteId });
  if (error) {
    const message = error.message || "";
    if (message.includes("MAX_LIKES_REACHED")) return { ok: false, error: "max_likes", message };
    if (error.code === "23505" || message.includes("ALREADY_LIKED")) return { ok: false, error: "unknown", message: "already_liked" };
    if (message.includes("RATE_LIMITED")) return { ok: false, error: "rate_limited", message };
    return { ok: false, error: "unknown", message };
  }
  revalidateAll(locale, websiteId);
  return { ok: true, liked: true, likesCount: ((website.likes_count as number) ?? 0) + 1 };
}

export async function verifyWebsiteOwnership(websiteId: string, locale = "es"): Promise<ActionResult> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return { ok: false, error: "login_required" };

  const { data: website } = await supabase
    .from("websites")
    .select("id,url,domain,verification_token,owner_id")
    .eq("id", websiteId)
    .maybeSingle();
  if (!website) return { ok: false, error: "not_found" };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (website.owner_id !== user.id && profile?.role !== "admin") return { ok: false, error: "forbidden" };

  const token = String(website.verification_token ?? "");
  const domain = String(website.domain ?? extractDomain(String(website.url)));
  const method = await detectVerification(String(website.url), domain, token);
  if (!method) {
    return {
      ok: false,
      error: "verification_not_found",
      message: `No se encontró el token en meta tag, /.well-known/topchesswebsites.txt ni DNS TXT. Token: ${token}`,
    };
  }

  const admin = createSupabaseAdminClient();
  const verificationClient = admin ?? supabase;
  const { error } = await verificationClient
    .from("websites")
    .update({ verified: true, verified_at: new Date().toISOString(), verification_method: method })
    .eq("id", websiteId);
  if (error) return { ok: false, error: error.message };

  if (admin) {
    await admin.from("moderation_log").insert({ website_id: websiteId, admin_id: user.id, action: "verify", note: method });
  }
  revalidateAll(locale, websiteId);
  return { ok: true, message: method };
}

async function detectVerification(url: string, domain: string, token: string): Promise<"meta" | "well-known" | "dns" | null> {
  if (!token) return null;
  const checks = await Promise.allSettled([checkMeta(url, token), checkWellKnown(url, token), checkDns(domain, token)]);
  const names = ["meta", "well-known", "dns"] as const;
  for (let i = 0; i < checks.length; i += 1) {
    const check = checks[i];
    if (check.status === "fulfilled" && check.value) return names[i];
  }
  return null;
}

async function fetchSafeText(url: string, maxBytes = 512_000): Promise<string> {
  const safeUrl = assertSafeExternalUrl(url);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(safeUrl, {
      redirect: "follow",
      signal: controller.signal,
      headers: { "user-agent": `${SITE_NAME} verification`, accept: "text/html,text/plain,*/*" },
    });
    if (!response.ok) return "";
    const text = await response.text();
    return text.slice(0, maxBytes);
  } finally {
    clearTimeout(timer);
  }
}

function attr(tag: string, name: string): string | null {
  const match = new RegExp(`${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, "i").exec(tag);
  return match?.[2] ?? match?.[3] ?? match?.[4] ?? null;
}

async function checkMeta(url: string, token: string): Promise<boolean> {
  const html = await fetchSafeText(url);
  const tags = html.match(/<meta\s+[^>]*>/gi) ?? [];
  return tags.some((tag) => {
    const name = attr(tag, "name") ?? attr(tag, "property") ?? "";
    const content = attr(tag, "content") ?? "";
    return name.toLowerCase() === SITE_NAME.toLowerCase() || name.toLowerCase() === "topchesswebsites"
      ? content === token
      : false;
  });
}

async function checkWellKnown(url: string, token: string): Promise<boolean> {
  const safeUrl = assertSafeExternalUrl(url);
  const wellKnownUrl = new URL("/.well-known/topchesswebsites.txt", safeUrl.origin).toString();
  const body = await fetchSafeText(wellKnownUrl, 16_384);
  return body.trim() === token || body.includes(token);
}

async function checkDns(domain: string, token: string): Promise<boolean> {
  const { resolveTxt } = await import("node:dns/promises");
  const cleanDomain = domain.toLowerCase().replace(/^www\./, "");
  const records = await resolveTxt(`_topchesswebsites.${cleanDomain}`);
  const flat = records.map((parts) => parts.join("")).join("\n");
  return flat.includes(token) || flat.includes(`topchesswebsites-verification=${token}`);
}

export async function uploadWebsiteLogo(websiteId: string, formData: FormData, locale = "es"): Promise<ActionResult> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return { ok: false, error: "login_required" };

  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "missing_file" };
  if (file.size > 1_048_576) return { ok: false, error: "file_too_large" };
  const allowed = new Set(["image/png", "image/jpeg", "image/webp", "image/svg+xml"]);
  if (!allowed.has(file.type)) return { ok: false, error: "unsupported_file_type" };

  const { data: website } = await supabase.from("websites").select("id,owner_id").eq("id", websiteId).maybeSingle();
  if (!website || website.owner_id !== user.id) return { ok: false, error: "forbidden" };

  const extension = file.type === "image/svg+xml" ? "svg" : file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${user.id}/${websiteId}-${Date.now()}.${extension}`;
  const bytes = await file.arrayBuffer();
  const { error: uploadError } = await supabase.storage.from("logos").upload(path, bytes, { contentType: file.type, upsert: true });
  if (uploadError) return { ok: false, error: uploadError.message };
  const { data } = supabase.storage.from("logos").getPublicUrl(path);
  const { error } = await supabase.from("websites").update({ logo_url: data.publicUrl }).eq("id", websiteId);
  if (error) return { ok: false, error: error.message };
  revalidateAll(locale, websiteId);
  return { ok: true };
}

export async function getMyWebsites(): Promise<Website[]> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return [];
  const { data } = await supabase
    .from("websites")
    .select("*, categories(slug)")
    .eq("owner_id", user.id)
    .neq("status", "archived")
    .order("created_at", { ascending: false });
  const websites = (data ?? []) as unknown as Website[];
  if (websites.length === 0) return [];
  const ids = websites.map((website) => website.id);
  const { data: links } = await supabase
    .from("website_sections")
    .select("website_id,sections(slug)")
    .in("website_id", ids);
  const sectionsByWebsite = new Map<string, string[]>();
  (links ?? []).forEach((link) => {
    const websiteId = String((link as { website_id: string }).website_id);
    const section = (link as { sections?: { slug?: string } | null }).sections?.slug;
    if (!section) return;
    const current = sectionsByWebsite.get(websiteId) ?? [];
    current.push(section);
    sectionsByWebsite.set(websiteId, current);
  });
  return websites.map((website) => ({
    ...website,
    category_slug: (website as unknown as { categories?: { slug?: string } | null }).categories?.slug ?? website.category_slug ?? null,
    sections: sectionsByWebsite.get(website.id) ?? [],
  }));
}

export async function getWebsiteForEdit(websiteId: string): Promise<Website | null> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return null;
  const { data } = await supabase.from("websites").select("*, categories(slug)").eq("id", websiteId).maybeSingle();
  if (!data) return null;
  if (data.owner_id !== user.id) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") return null;
  }
  const { data: links } = await supabase.from("website_sections").select("sections(slug)").eq("website_id", websiteId);
  const sections = (links ?? [])
    .map((link) => (link as { sections?: { slug?: string } | null }).sections?.slug)
    .filter(Boolean) as string[];
  const categorySlug = (data as { categories?: { slug?: string } | null }).categories?.slug ?? null;
  return { ...(data as unknown as Website), category_slug: categorySlug, sections };
}

export async function getWebsiteStats(websiteId: string): Promise<{
  votes: number;
  visits: number;
  positionEvolution: Array<{ snapshot_date: string; position: number; likes: number }>;
}> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return { votes: 0, visits: 0, positionEvolution: [] };
  const [votes, visits, evolution] = await Promise.all([
    supabase.from("websites").select("likes_count").eq("id", websiteId).maybeSingle(),
    supabase.from("visits").select("*", { count: "exact", head: true }).eq("website_id", websiteId),
    supabase.rpc("get_rank_snapshots", { target_website_id: websiteId, days: 30 }),
  ]);
  return {
    votes: (votes.data?.likes_count as number | undefined) ?? 0,
    visits: visits.count ?? 0,
    positionEvolution: ((evolution.data ?? []) as Array<{ snapshot_date: string; position: number; likes: number }>).reverse(),
  };
}

export async function getCategories() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase.from("categories").select("id,slug,name_i18n,piece").order("slug");
  return data ?? [];
}

export async function getSections() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];
  const { data } = await supabase.from("sections").select("id,slug,name_i18n,piece").order("slug");
  return data ?? [];
}

export type ModerationAction = "approve" | "reject" | "spam" | "restore" | "archive";

export async function moderateWebsite(websiteId: string, action: ModerationAction, locale = "es"): Promise<ActionResult> {
  const { supabase, user } = await getAuthUser();
  if (!supabase || !user) return { ok: false, error: "login_required" };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") return { ok: false, error: "forbidden" };

  const status = action === "approve" ? "approved" : action === "reject" ? "rejected" : action === "spam" ? "spam" : action === "archive" ? "archived" : "pending";
  const { error } = await supabase.from("websites").update({ status }).eq("id", websiteId);
  if (error) return { ok: false, error: error.message };

  const logAction = action === "restore" ? "restore" : action === "archive" ? "archive" : action;
  await supabase.from("moderation_log").insert({ website_id: websiteId, admin_id: user.id, action: logAction });
  revalidateAll(locale, websiteId);
  return { ok: true };
}

export async function findDuplicateDomains(): Promise<Array<{ domain: string; count: number }>> {
  const { supabase } = await getAuthUser();
  if (!supabase) return [];
  const { data } = await supabase.from("websites").select("domain").order("domain");
  const counts = new Map<string, number>();
  (data ?? []).forEach((row) => {
    const domain = String(row.domain ?? "");
    counts.set(domain, (counts.get(domain) ?? 0) + 1);
  });
  return [...counts.entries()].filter(([, count]) => count > 1).map(([domain, count]) => ({ domain, count }));
}
