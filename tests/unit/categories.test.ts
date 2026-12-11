import { describe, expect, it } from "vitest";
import { CATEGORIES, CHESS_PIECES, SECTIONS, categoryPiece, sectionPiece } from "@/lib/categories";

describe("chess avatars", () => {
  it("defines all megaprompt categories", () => { expect(CATEGORIES.map((category) => category.slug)).toEqual(expect.arrayContaining(["informacion", "jugar", "aprender", "entrenar", "comprar", "competir", "organizar", "analizar-ia", "ninos"])); });
  it("defines all megaprompt sections", () => { expect(SECTIONS.map((section) => section.slug)).toEqual(expect.arrayContaining(["novedades", "base-datos", "aperturas", "ranking", "torneos", "partidas-en-vivo", "estudios-finales", "comunidad-foros", "tv-streaming", "noticias"])); });
  it("maps categories/sections to chess pieces", () => { CATEGORIES.forEach((category) => expect(CHESS_PIECES).toContain(category.piece)); SECTIONS.forEach((section) => expect(CHESS_PIECES).toContain(section.piece)); expect(categoryPiece("aprender")).toBe("bishop"); expect(sectionPiece("ranking")).toBe("queen"); });
});
