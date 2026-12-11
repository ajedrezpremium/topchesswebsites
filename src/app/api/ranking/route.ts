import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { emptyRanking, fetchRanking, normalizeSort } from "@/lib/ranking";
import { normalizeLocale } from "@/lib/i18n/locales";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json(emptyRanking({}, false, "supabase_not_configured"));

  const result = await fetchRanking(supabase, {
    locale: normalizeLocale(params.get("locale")),
    query: params.get("q") ?? params.get("query") ?? undefined,
    category: params.get("category") ?? undefined,
    section: params.get("section") ?? undefined,
    language: params.get("language") ?? undefined,
    country: params.get("country") ?? undefined,
    novedades: params.get("novedades") === "true" || params.get("novedades") === "1",
    weekly: params.get("weekly") === "true" || params.get("weekly") === "1",
    sort: normalizeSort(params.get("sort") ?? undefined),
    direction: params.get("direction") === "desc" ? "desc" : params.get("direction") === "asc" ? "asc" : undefined,
    page: Number(params.get("page") ?? 1),
    pageSize: Number(params.get("pageSize") ?? params.get("page_size") ?? 25),
  });
  return NextResponse.json(result);
}
