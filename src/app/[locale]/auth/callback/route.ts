import { NextRequest, NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site";
import { isLocale } from "@/lib/i18n/locales";

export async function GET(request: NextRequest, context: { params: Promise<{ locale: string }> }) {
  const { locale: rawLocale } = await context.params;
  const locale = isLocale(rawLocale) ? rawLocale : "en";
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const nextParam = url.searchParams.get("next") ?? `/${locale}`;
  const next = nextParam.startsWith(`/${locale}`) ? nextParam : `/${locale}`;
  const siteUrl = getSiteUrl();

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(new URL(next, siteUrl));
}
