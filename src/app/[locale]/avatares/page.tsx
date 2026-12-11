import { notFound } from "next/navigation";
import { ChessPieceAvatar, ChessPieceGallery } from "@/components/avatar/ChessPieceAvatar";
import { CategoryAvatar } from "@/components/avatar/CategoryAvatar";
import { SectionIcon } from "@/components/avatar/SectionIcon";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CATEGORIES, PIECE_SYMBOLS, SECTIONS, type ChessPiece } from "@/lib/categories";
import { getDictionary } from "@/lib/i18n";
import { isLocale } from "@/lib/i18n/locales";

export default async function AvataresPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="font-serif text-3xl font-semibold">{dict.avatares.title}</h1>
      <p className="mt-2 mb-8 max-w-3xl text-muted-foreground">{dict.avatares.subtitle}</p>

      <section className="mb-10 grid gap-4 md:grid-cols-2">
        <Card className="border bg-white text-black"><CardHeader><CardTitle>{dict.avatares.light}</CardTitle></CardHeader><CardContent><ChessPieceGallery locale={locale} /></CardContent></Card>
        <Card className="dark border bg-[#1f1a15] text-[#f7f1e3]"><CardHeader><CardTitle>{dict.avatares.dark}</CardTitle></CardHeader><CardContent><ChessPieceGallery locale={locale} /></CardContent></Card>
      </section>

      <section className="mb-10 space-y-4">
        <h2 className="font-serif text-2xl font-semibold">{dict.avatares.category}</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {CATEGORIES.map((category) => {
            const pieceName = PIECE_SYMBOLS[category.piece as ChessPiece].name[locale] ?? PIECE_SYMBOLS[category.piece as ChessPiece].name.es;
            return (
              <div key={category.slug} className="rounded-lg border bg-card p-4">
                <div className="flex items-center gap-3"><CategoryAvatar categorySlug={category.slug} locale={locale} size={52} /><div><div className="font-serif font-semibold">{category.name[locale] ?? category.name.es}</div><div className="text-xs text-muted-foreground">{dict.avatares.piece}: {pieceName}</div></div></div>
                <p className="mt-3 text-sm text-muted-foreground">{category.description[locale] ?? category.description.es}</p>
                <p className="mt-2 text-xs text-muted-foreground"><strong>{dict.avatares.description}:</strong> {dict.avatares.subtitle}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-semibold">{dict.avatares.section}</h2>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {SECTIONS.map((section) => {
            const pieceName = PIECE_SYMBOLS[section.piece].name[locale] ?? PIECE_SYMBOLS[section.piece].name.es;
            return (
              <div key={section.slug} className="rounded-lg border bg-card p-4">
                <div className="flex items-center gap-3"><SectionIcon sectionSlug={section.slug} locale={locale} size={44} /><div><div className="font-serif font-semibold">{section.name[locale] ?? section.name.es}</div><div className="text-xs text-muted-foreground">{pieceName}</div></div></div>
                <p className="mt-3 text-sm text-muted-foreground">{section.description[locale] ?? section.description.es}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-10 rounded-lg border p-4 text-sm text-muted-foreground">
        <strong>Mapping:</strong> peón/caballo/alfil/torre/dama/rey (pawn/knight/bishop/rook/queen/king) se reutilizan de forma coherente entre 9 categorías y 10 secciones. Cada web sin logo muestra el avatar de su categoría.
      </section>
      <div className="sr-only"><ChessPieceAvatar piece="king" /></div>
    </div>
  );
}
