"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site";
import { isLocale, type Locale } from "@/lib/i18n/locales";

function localeOf(value: string | undefined): Locale {
  return isLocale(value) ? value : "es";
}

function safeNext(value: string | undefined, locale: Locale): string {
  if (value?.startsWith(`/${locale}/`) || value === `/${locale}`) return value;
  return `/${locale}`;
}

export async function signInWithMagicLink(formData: FormData, localeParam = "es"): Promise<{ ok: boolean; error?: string }> {
  const locale = localeOf(localeParam);
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "invalid_email" };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { ok: false, error: "supabase_not_configured" };
  const next = safeNext(String(formData.get("next") ?? ""), locale);
  const emailRedirectTo = `${getSiteUrl()}/${locale}/auth/callback?next=${encodeURIComponent(next)}`;
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo, data: { locale } },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function signInWithOAuth(provider: "google" | "github", localeParam = "en", next = "/"): Promise<void> {
  const locale = localeOf(localeParam);
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect(`/${locale}/auth?error=supabase_not_configured`);
  const redirectTo = `${getSiteUrl()}/${locale}/auth/callback?next=${encodeURIComponent(safeNext(next, locale))}`;
  const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo } });
  if (error || !data.url) redirect(`/${locale}/auth?error=oauth`);
  redirect(data.url);
}

export async function signOut(localeParam = "es"): Promise<void> {
  const locale = localeOf(localeParam);
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect(`/${locale}`);
}
