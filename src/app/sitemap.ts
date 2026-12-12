import type { MetadataRoute } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LOCALES } from "@/lib/i18n/locales";
import { CATEGORIES } from "@/lib/categories";
import { getSiteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

const STATIC_ROUTES = ["", "/mis-webs", "/mis-webs/nueva", "/auth", "/avatares", "/legal", "/privacy", "/cookies", "/terms"];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getSiteUrl();
  const entries: MetadataRoute.Sitemap = [];
  LOCALES.forEach((locale) => {
    STATIC_ROUTES.forEach((route) => {
      entries.push({
        url: `${base}/${locale}${route}`,
        lastModified: new Date(),
        changeFrequency: route === "" ? "hourly" : "monthly",
        priority: route === "" ? 1 : route === "/mis-webs/nueva" ? 0.8 : 0.4,
        alternates: { languages: Object.fromEntries(LOCALES.map((item) => [item, `${base}/${item}${route}`])) },
      });
    });
    CATEGORIES.forEach((category) => {
      entries.push({
        url: `${base}/${locale}/categorias/${category.slug}`,
        lastModified: new Date(),
        changeFrequency: "daily",
        priority: 0.6,
        alternates: { languages: Object.fromEntries(LOCALES.map((item) => [item, `${base}/${item}/categorias/${category.slug}`])) },
      });
    });
  });

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const { data } = await supabase.from("websites").select("id,updated_at").eq("status", "approved").limit(1000);
    (data ?? []).forEach((website) => {
      LOCALES.forEach((locale) => {
        entries.push({
          url: `${base}/${locale}/websites/${website.id}`,
          lastModified: website.updated_at ? new Date(website.updated_at as string) : new Date(),
          changeFrequency: "daily",
          priority: 0.7,
          alternates: { languages: Object.fromEntries(LOCALES.map((item) => [item, `${base}/${item}/websites/${website.id}`])) },
        });
      });
    });
  }
  return entries;
}
