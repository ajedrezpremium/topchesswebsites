import type { MetadataRoute } from "next";
import { LOCALES } from "@/lib/i18n/locales";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  const privateRoutes = ["mis-webs", "auth", "admin"].flatMap((route) => LOCALES.map((locale) => `/${locale}/${route}`));
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", ...privateRoutes] }, sitemap: `${base}/sitemap.xml` };
}
