import type { Locale } from "./i18n/locales";

export type UserRole = "visitor" | "user" | "owner" | "admin";
export type WebsiteStatus = "pending" | "approved" | "rejected" | "spam" | "archived";
export type ModerationStatus = Exclude<WebsiteStatus, "archived">;

export interface Profile {
  id: string;
  role: UserRole;
  display_name: string | null;
  avatar_url: string | null;
  created_at?: string;
}

export interface Website {
  id: string;
  owner_id: string | null;
  name: string;
  url: string;
  domain: string;
  description_i18n: Record<string, string>;
  logo_url: string | null;
  category_id: string | null;
  category_slug?: string | null;
  category_name?: Record<string, string> | null;
  country: string | null;
  languages: string[];
  status: WebsiteStatus;
  verified: boolean;
  likes_count: number;
  created_at: string;
  updated_at?: string;
  verification_token?: string;
  verification_method?: string | null;
  verified_at?: string | null;
  sections?: string[];
  section_slugs?: string[];
  // ranking view fields
  position?: number;
  previous_position?: number | null;
  position_change?: number | null;
  likes_week?: number;
  likes_month?: number;
  visits_count?: number;
  traffic_rank?: number | null;
  traffic_sources?: Record<string, number> | null;
  traffic_source?: string | null;
  traffic_checked_at?: string | null;
  traffic_visits_monthly?: number | null;
  is_down?: boolean;
  last_checked_at?: string | null;
  last_http_status?: number | null;
}

export interface Category {
  id: string;
  slug: string;
  name_i18n: Record<string, string>;
  piece: string;
}

export interface Section {
  id: string;
  slug: string;
  name_i18n: Record<string, string>;
  piece: string;
}

export interface RankingFilters {
  locale?: Locale;
  query?: string;
  category?: string;
  section?: string;
  language?: string;
  country?: string;
  novedades?: boolean;
  weekly?: boolean;
  sort?: string;
  direction?: "asc" | "desc";
  page?: number;
  pageSize?: number;
  status?: WebsiteStatus;
}

export interface RankingResult {
  websites: Website[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
  configured: boolean;
  error?: string;
}

export interface LikeToggleResult {
  ok: boolean;
  liked?: boolean;
  likesCount?: number;
  error?: "login_required" | "max_likes" | "not_found" | "rate_limited" | "email_not_confirmed" | "unknown";
  message?: string;
}

export interface AiConfirmation {
  type: "like" | "unlike" | "open_ficha" | "submit_website" | "filter";
  websiteId?: string;
  websiteName?: string;
  href?: string;
  params?: Record<string, string>;
  message: string;
}

export interface AiResponse {
  answer: string;
  actions?: AiConfirmation[];
  sources?: Array<{ id: string; name: string; url: string; href: string }>;
  provider?: string;
  requiresConfirmation?: boolean;
  error?: string;
}
