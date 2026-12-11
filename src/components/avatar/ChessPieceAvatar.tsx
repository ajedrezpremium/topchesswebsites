import { PIECE_SYMBOLS, type ChessPiece } from "@/lib/categories";
import type { Locale } from "@/lib/i18n/locales";
import { cn } from "@/lib/utils";

interface ChessPieceAvatarProps {
  piece: ChessPiece;
  label?: string;
  size?: number;
  className?: string;
  locale?: Locale;
  variant?: "light" | "dark" | "auto";
  decorative?: boolean;
}

export function ChessPieceAvatar({
  piece,
  label,
  size = 44,
  className,
  locale = "es",
  variant = "auto",
  decorative = false,
}: ChessPieceAvatarProps) {
  const pieceInfo = PIECE_SYMBOLS[piece] ?? PIECE_SYMBOLS.pawn;
  const pieceName = pieceInfo.name[locale] ?? pieceInfo.name.es;
  const title = label ?? pieceName;
  const checker = variant === "dark" ? "#1f1a15" : variant === "light" ? "#f7f1e3" : undefined;
  const checkerAlt = variant === "dark" ? "#3a3128" : variant === "light" ? "#d9c8a9" : undefined;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role={decorative ? "presentation" : "img"}
      aria-label={decorative ? undefined : title}
      aria-hidden={decorative ? true : undefined}
      className={cn("shrink-0 rounded-md text-[color:var(--foreground)]", className)}
    >
      <title>{title}</title>
      <rect width="48" height="48" rx="8" fill={checker ?? "var(--muted)"} />
      <rect x="0" y="0" width="24" height="24" fill={checkerAlt ?? "var(--border)"} opacity="0.55" />
      <rect x="24" y="24" width="24" height="24" fill={checkerAlt ?? "var(--border)"} opacity="0.55" />
      <circle cx="24" cy="24" r="18" fill="var(--background)" opacity="0.72" />
      <text
        x="24"
        y="32"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="28"
        fill="currentColor"
      >
        {pieceInfo.white}
      </text>
    </svg>
  );
}

export function ChessPieceGallery({ locale = "es" }: { locale?: Locale }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {Object.entries(PIECE_SYMBOLS).map(([piece, info]) => {
        const pieceName = info.name[locale] ?? info.name.es;
        return (
          <div key={piece} className="flex items-center gap-3 rounded-lg border bg-card p-3">
            <ChessPieceAvatar piece={piece as ChessPiece} locale={locale} size={52} />
            <div>
              <div className="font-serif font-semibold">{pieceName}</div>
              <div className="text-xs text-muted-foreground">{info.white} / {info.black}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
