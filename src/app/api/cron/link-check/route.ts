import { NextRequest, NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { assertSafeExternalUrl } from "@/lib/validation";
import { SITE_NAME } from "@/lib/site";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return process.env.NODE_ENV !== "production";
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}` || request.headers.get("x-cron-secret") === secret;
}

async function checkUrl(url: string): Promise<{ reachable: boolean; status: number | null }> {
  try {
    const safeUrl = assertSafeExternalUrl(url);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    let response: Response;
    try {
      response = await fetch(safeUrl, { method: "HEAD", redirect: "follow", signal: controller.signal, headers: { "user-agent": `${SITE_NAME} link checker` } });
      if (response.status === 405 || response.status === 501) {
        response = await fetch(safeUrl, { method: "GET", redirect: "follow", signal: controller.signal, headers: { "user-agent": `${SITE_NAME} link checker` } });
      }
    } finally {
      clearTimeout(timer);
    }
    const status = response.status;
    const reachable = response.ok || status === 401 || status === 403 || status === 429;
    return { reachable, status };
  } catch {
    return { reachable: false, status: null };
  }
}

export async function GET(request: NextRequest) {
  if (!authorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const supabase = createSupabaseAdminClient();
  if (!supabase) return NextResponse.json({ error: "supabase_not_configured" }, { status: 503 });

  const batchSize = Math.min(Number(request.nextUrl.searchParams.get("limit") ?? 50) || 50, 200);
  const { data, error } = await supabase
    .from("websites")
    .select("id,url,name,is_down")
    .eq("status", "approved")
    .order("last_checked_at", { ascending: true, nullsFirst: true })
    .limit(batchSize);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  let checked = 0;
  let down = 0;
  for (const website of data ?? []) {
    const result = await checkUrl(String(website.url));
    checked += 1;
    if (!result.reachable) down += 1;
    const wasDown = Boolean(website.is_down);
    await supabase
      .from("websites")
      .update({ is_down: !result.reachable, last_checked_at: new Date().toISOString(), last_http_status: result.status })
      .eq("id", website.id);
    if (!result.reachable && wasDown !== true) {
      await supabase.from("moderation_log").insert({ website_id: website.id, action: "link_down", note: `HTTP ${result.status ?? "network_error"}` });
    }
  }

  return NextResponse.json({ ok: true, checked, down });
}
