import type { Locale } from "./i18n/locales";

export const CHESS_PIECES = ["pawn", "knight", "bishop", "rook", "queen", "king"] as const;
export type ChessPiece = (typeof CHESS_PIECES)[number];

export type CategorySlug =
  | "informacion"
  | "jugar"
  | "aprender"
  | "entrenar"
  | "comprar"
  | "competir"
  | "organizar"
  | "analizar-ia"
  | "ninos";

export type SectionSlug =
  | "novedades"
  | "base-datos"
  | "aperturas"
  | "ranking"
  | "torneos"
  | "partidas-en-vivo"
  | "estudios-finales"
  | "comunidad-foros"
  | "tv-streaming"
  | "noticias";

export interface NameI18n {
  es: string;
  en: string;
  fr?: string;
  pt?: string;
  de?: string;
}

export interface CategoryDefinition {
  slug: CategorySlug;
  name: NameI18n;
  piece: ChessPiece;
  description: NameI18n;
}

export interface SectionDefinition {
  slug: SectionSlug;
  name: NameI18n;
  piece: ChessPiece;
  description: NameI18n;
}

export const CATEGORIES: CategoryDefinition[] = [
  {
    slug: "informacion",
    name: { es: "Información", en: "Information" },
    piece: "pawn",
    description: {
      es: "Webs que explican, documentan, agregan noticias o reúnen conocimiento ajedrecístico.",
      en: "Sites that explain, document, aggregate news or gather chess knowledge.",
    },
  },
  {
    slug: "jugar",
    name: { es: "Jugar", en: "Play" },
    piece: "knight",
    description: {
      es: "Plataformas para jugar online, por correspondencia, en club, contra IA o contra personas.",
      en: "Platforms for online, correspondence, club, AI or human games.",
    },
  },
  {
    slug: "aprender",
    name: { es: "Aprender", en: "Learn" },
    piece: "bishop",
    description: {
      es: "Cursos, vídeos, libros, aperturas, ejercicios y recursos para mejorar.",
      en: "Courses, videos, books, openings, exercises and improvement resources.",
    },
  },
  {
    slug: "entrenar",
    name: { es: "Entrenar", en: "Train" },
    piece: "rook",
    description: {
      es: "Entrenadores, apps, táctica, repetición espaciada, análisis y preparación.",
      en: "Coaches, apps, tactics, spaced repetition, analysis and preparation.",
    },
  },
  {
    slug: "comprar",
    name: { es: "Comprar", en: "Buy" },
    piece: "queen",
    description: {
      es: "Tiendas, libros físicos, relojes, tableros, piezas, software y material.",
      en: "Shops, physical books, clocks, boards, pieces, software and equipment.",
    },
  },
  {
    slug: "competir",
    name: { es: "Competir", en: "Compete" },
    piece: "king",
    description: {
      es: "Federaciones, clubes, torneos, ratings, clasificaciones, ligas y competición.",
      en: "Federations, clubs, tournaments, ratings, standings, leagues and competition.",
    },
  },
  {
    slug: "organizar",
    name: { es: "Organizar", en: "Organize" },
    piece: "knight",
    description: {
      es: "Herramientas para arbitrar, emparejar, inscribir, administrar y publicar torneos.",
      en: "Tools for arbitration, pairings, registration, administration and tournament publishing.",
    },
  },
  {
    slug: "analizar-ia",
    name: { es: "Analizar con IA", en: "Analyze with AI" },
    piece: "queen",
    description: {
      es: "Motores, análisis asistido, revisión de partidas, coaching IA y herramientas inteligentes.",
      en: "Engines, assisted analysis, game review, AI coaching and intelligent tools.",
    },
  },
  {
    slug: "ninos",
    name: { es: "Niños", en: "Kids" },
    piece: "pawn",
    description: {
      es: "Ajedrez infantil, apps didácticas, contenidos seguros, clubes y aprendizaje gradual.",
      en: "Kids chess, educational apps, safe content, clubs and gradual learning.",
    },
  },
];

export const SECTIONS: SectionDefinition[] = [
  {
    slug: "novedades",
    name: { es: "Novedades", en: "New" },
    piece: "pawn",
    description: { es: "Lo último publicado.", en: "Latest published." },
  },
  {
    slug: "base-datos",
    name: { es: "Base de datos", en: "Database" },
    piece: "rook",
    description: { es: "Partidas, jugadores, posiciones y archivos.", en: "Games, players, positions and archives." },
  },
  {
    slug: "aperturas",
    name: { es: "Aperturas", en: "Openings" },
    piece: "knight",
    description: { es: "Repertorio, teoría y exploradores.", en: "Repertoire, theory and explorers." },
  },
  {
    slug: "ranking",
    name: { es: "Ranking", en: "Ranking" },
    piece: "queen",
    description: { es: "Clasificaciones y estadísticas.", en: "Standings and statistics." },
  },
  {
    slug: "torneos",
    name: { es: "Torneos", en: "Tournaments" },
    piece: "king",
    description: { es: "Competiciones, calendarios y resultados.", en: "Competitions, calendars and results." },
  },
  {
    slug: "partidas-en-vivo",
    name: { es: "Partidas en vivo", en: "Live games" },
    piece: "bishop",
    description: { es: "Relay, emisiones y tableros en tiempo real.", en: "Relays, broadcasts and realtime boards." },
  },
  {
    slug: "estudios-finales",
    name: { es: "Estudios/finales", en: "Studies/endgames" },
    piece: "rook",
    description: { es: "Estudios, composiciones y finales.", en: "Studies, compositions and endgames." },
  },
  {
    slug: "comunidad-foros",
    name: { es: "Comunidad/foros", en: "Community/forums" },
    piece: "pawn",
    description: { es: "Foros, chat, redes y comunidades.", en: "Forums, chat, social and communities." },
  },
  {
    slug: "tv-streaming",
    name: { es: "TV/streaming", en: "TV/streaming" },
    piece: "knight",
    description: { es: "Vídeo, streams y canales.", en: "Video, streams and channels." },
  },
  {
    slug: "noticias",
    name: { es: "Noticias", en: "News" },
    piece: "bishop",
    description: { es: "Información periodística y análisis.", en: "Journalism and analysis." },
  },
];

export const CATEGORY_SLUGS = CATEGORIES.map((category) => category.slug);
export const SECTION_SLUGS = SECTIONS.map((section) => section.slug);

export function getCategory(slug: string | null | undefined): CategoryDefinition | undefined {
  return CATEGORIES.find((category) => category.slug === slug);
}

export function getSection(slug: string | null | undefined): SectionDefinition | undefined {
  return SECTIONS.find((section) => section.slug === slug);
}

export function categoryName(slug: string | null | undefined, locale: Locale = "es"): string {
  const category = getCategory(slug);
  if (!category) return slug ?? "";
  return category.name[locale] ?? category.name.es;
}

export function sectionName(slug: string | null | undefined, locale: Locale = "es"): string {
  const section = getSection(slug);
  if (!section) return slug ?? "";
  return section.name[locale] ?? section.name.es;
}

export function categoryPiece(slug: string | null | undefined): ChessPiece {
  return getCategory(slug)?.piece ?? "pawn";
}

export function sectionPiece(slug: string | null | undefined): ChessPiece {
  return getSection(slug)?.piece ?? "pawn";
}

export const PIECE_SYMBOLS: Record<ChessPiece, { white: string; black: string; name: NameI18n }> = {
  pawn: { white: "♙", black: "♟", name: { es: "Peón", en: "Pawn" } },
  knight: { white: "♘", black: "♞", name: { es: "Caballo", en: "Knight" } },
  bishop: { white: "♗", black: "♝", name: { es: "Alfil", en: "Bishop" } },
  rook: { white: "♖", black: "♜", name: { es: "Torre", en: "Rook" } },
  queen: { white: "♕", black: "♛", name: { es: "Dama", en: "Queen" } },
  king: { white: "♔", black: "♚", name: { es: "Rey", en: "King" } },
};
