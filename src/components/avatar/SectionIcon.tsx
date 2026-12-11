import { sectionName, sectionPiece } from "@/lib/categories";
import type { Locale } from "@/lib/i18n/locales";
import { ChessPieceAvatar } from "./ChessPieceAvatar";

interface SectionIconProps {
  sectionSlug?: string | null;
  locale?: Locale;
  size?: number;
  className?: string;
}

export function SectionIcon({ sectionSlug, locale = "es", size = 32, className }: SectionIconProps) {
  const name = sectionSlug ? sectionName(sectionSlug, locale) : "Sección";
  return <ChessPieceAvatar piece={sectionPiece(sectionSlug)} label={name} size={size} className={className} locale={locale} />;
}
