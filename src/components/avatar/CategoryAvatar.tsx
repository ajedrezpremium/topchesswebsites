import { categoryName, categoryPiece, getCategory, type CategorySlug } from "@/lib/categories";
import type { Locale } from "@/lib/i18n/locales";
import { ChessPieceAvatar } from "./ChessPieceAvatar";

interface CategoryAvatarProps {
  categorySlug?: string | null;
  categoryId?: string | null;
  categoryMap?: Map<string, string>;
  locale?: Locale;
  size?: number;
  className?: string;
  label?: string;
}

export function CategoryAvatar({
  categorySlug,
  locale = "es",
  size = 44,
  className,
  label,
}: CategoryAvatarProps) {
  const knownSlug = getCategory(categorySlug)?.slug;
  const slug: CategorySlug | undefined = knownSlug;
  const name = label ?? (slug ? categoryName(slug, locale) : "Ajedrez");
  return <ChessPieceAvatar piece={categoryPiece(slug)} label={name} size={size} className={className} locale={locale} />;
}
