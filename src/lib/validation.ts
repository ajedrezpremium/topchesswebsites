import { z } from "zod";
import { CATEGORY_SLUGS, SECTION_SLUGS } from "./categories";

export const WEBSITE_STATUSES = ["pending", "approved", "rejected", "spam", "archived"] as const;

export function normalizeUrl(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return "";
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const url = new URL(withProtocol);
  url.hash = "";
  url.hostname = url.hostname.toLowerCase();
  if ((url.protocol === "https:" && url.port === "443") || (url.protocol === "http:" && url.port === "80")) {
    url.port = "";
  }
  return url.toString().replace(/\/$/, "");
}

export function isValidHttpUrl(input: string): boolean {
  try {
    const url = new URL(input);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export function extractDomain(input: string): string {
  const url = new URL(normalizeUrl(input));
  return url.hostname.toLowerCase().replace(/^www\./, "");
}

export function canonicalDomain(input: string): string {
  return extractDomain(input);
}

export function isPrivateHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
  if (host === "::" || host === "::1" || host === "0.0.0.0") return true;
  if (/^0\./.test(host)) return true;
  if (/^127\./.test(host)) return true;
  if (/^10\./.test(host)) return true;
  if (/^192\.168\./.test(host)) return true;
  if (/^169\.254\./.test(host)) return true;
  if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host)) return true;
  if (/^192\.0\.0\./.test(host) || /^192\.0\.2\./.test(host)) return true;
  if (/^198\.(1[89])\./.test(host) || /^198\.51\.100\./.test(host)) return true;
  if (/^203\.0\.113\./.test(host)) return true;
  const firstOctet = /^(\d{1,3})\./.exec(host);
  if (firstOctet && Number(firstOctet[1]) >= 224) return true;
  const private172 = /^172\.(\d{1,2})\./.exec(host);
  if (private172) {
    const second = Number(private172[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (/^fc[0-9a-f]{2}:/i.test(host) || /^fd[0-9a-f]{2}:/i.test(host) || /^fe[89ab][0-9a-f]:/i.test(host) || /^ff[0-9a-f]{2}:/i.test(host)) return true;
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(host);
  if (mapped) return isPrivateHostname(mapped[1]);
  return false;
}

export function assertSafeExternalUrl(input: string): URL {
  const normalized = normalizeUrl(input);
  const url = new URL(normalized);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("unsafe_protocol");
  if (isPrivateHostname(url.hostname)) throw new Error("unsafe_hostname");
  return url;
}

export function normalizeCountry(input: string | null | undefined): string | null {
  const value = (input ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(value) ? value : null;
}

export function normalizeLanguages(input: string[] | string | null | undefined): string[] {
  const raw = Array.isArray(input) ? input : (input ?? "").split(",");
  const languages = raw
    .map((lang) => lang.trim().toLowerCase())
    .filter(Boolean)
    .map((lang) => lang.slice(0, 12))
    .filter((lang) => /^[a-z]{2,3}(-[a-z0-9]{2,8})?$/i.test(lang));
  return [...new Set(languages)].slice(0, 20);
}

export function clampText(input: string, max: number): string {
  return input.trim().replace(/\s+/g, " ").slice(0, max);
}

export function truncate140(input: string, suffix = ""): string {
  const text = clampText(input, 140 + suffix.length);
  if (text.length <= 140) return text;
  return `${text.slice(0, 139 - suffix.length).trimEnd()}${suffix || "…"}`.slice(0, 140);
}

export function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function parseCheckbox(value: FormDataEntryValue | null): boolean {
  return value === "on" || value === "true" || value === "1" || value === "yes";
}

export function parseCommaList(value: FormDataEntryValue | string | null | undefined): string[] {
  if (!value) return [];
  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export const websiteSubmissionSchema = z.object({
  name: z.string().trim().min(1).max(120),
  url: z.string().trim().min(1).max(500).transform(normalizeUrl).refine(isValidHttpUrl, "URL no válida"),
  categorySlug: z.string().trim().refine((slug) => (CATEGORY_SLUGS as string[]).includes(slug), "Categoría no válida"),
  sections: z.array(z.string().trim().refine((slug) => (SECTION_SLUGS as string[]).includes(slug), "Sección no válida")).max(10),
  country: z.string().trim().max(2).optional().nullable(),
  languages: z.array(z.string()).default(["en"]),
  descriptionEs: z.string().trim().max(1000).default(""),
  descriptionEn: z.string().trim().max(1000).default(""),
  descriptionFr: z.string().trim().max(1000).default(""),
  descriptionPt: z.string().trim().max(1000).default(""),
  descriptionDe: z.string().trim().max(1000).default(""),
});

export type WebsiteSubmission = z.infer<typeof websiteSubmissionSchema>;

export function sanitizePlainText(input: string, max = 4000): string {
  return input
    .replace(/\u0000/g, "")
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]*>/g, "")
    .slice(0, max);
}
