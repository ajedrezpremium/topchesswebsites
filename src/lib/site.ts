export const SITE_NAME = "TopChessWebsites";
export const SITE_TAGLINE = "Chess websites for Chess lovers";
export const SITE_DESCRIPTION =
  "Directorio votable de las mejores webs de ajedrez del mundo, creado por la comunidad, con agente IA 360.";
export const PROJECT_LABEL = "TopChessWebsites · Web Agéntica 360 · Proyecto Demo V1.0 Gratuito";
export const MAX_LIKES_PER_USER = Number(process.env.MAX_LIKES_PER_USER ?? 10) || 10;

export function getSiteUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_SITE_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    process.env.VERCEL_URL ??
    "http://localhost:3000";
  if (url.startsWith("http://") || url.startsWith("https://")) return url.replace(/\/$/, "");
  return `https://${url}`.replace(/\/$/, "");
}

export function getSupabaseUrl(): string | null {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || null;
}

export function getSupabaseAnonKey(): string | null {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || null;
}

export function getSupabaseServiceRoleKey(): string | null {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || null;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseAnonKey());
}

export function isSupabaseAdminConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabaseServiceRoleKey());
}
