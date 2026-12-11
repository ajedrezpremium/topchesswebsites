import { notFound } from "next/navigation";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { isLocale } from "@/lib/i18n/locales";
import { getDictionary } from "@/lib/i18n";

export default async function CookiesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const en = locale === "en";
  const es = locale === "es";
  return (
    <LegalDocument
      title={dict.legal.cookies}
      intro={en ? "This demo uses no advertising or tracking cookies." : es ? "Esta demo no usa cookies publicitarias ni de tracking." : "Esta demo non usa cookies publicitarias nin de tracking."}
      sections={[
        { title: en ? "Strictly necessary authentication" : es ? "Autenticación necesaria" : "Autenticación necesaria", body: [en ? "Supabase may set session cookies to keep you signed in, refresh tokens and secure OAuth/magic-link callbacks." : es ? "Supabase puede usar cookies de sesión para mantener acceso, renovar tokens y asegurar callbacks OAuth/magic link." : "Supabase pode usar cookies de sesión."] },
        { title: en ? "Preferences" : es ? "Preferencias" : "Preferencias", body: [en ? "Light/dark theme, agent minimized/open state, agent session history and locale navigation use browser localStorage/sessionStorage; no profiling." : es ? "Tema claro/oscuro, estado del agente, historial de sesión e idioma usan localStorage/sessionStorage; no hay perfilado." : "Tema, estado do axente e idioma usan localStorage/sessionStorage."] },
        { title: en ? "Analytics & visits" : es ? "Analítica y visitas" : "Analítica e visitas", body: [en ? "No third-party ads. Website profile visits are aggregated in `visits` with hashed session, not advertising trackers." : es ? "No hay publicidad. Las visitas a fichas se agregan en `visits` con sesión hasheada, no trackers publicitarios." : "Non hai publicidade. As visitas usan sesión hasheada."] },
        { title: en ? "Management" : es ? "Gestión" : "Xestión", body: [en ? "Remove browser cookies/site data or sign out. Essential authentication cookies may need consent under your local rules; no banner blocks this demo." : es ? "Borra cookies/datos del sitio o cierra sesión. Según tu jurisdicción, las cookies necesarias pueden no requerir consentimiento." : "Borra datos do sitio ou pecha sesión."] },
      ]}
    />
  );
}
