import { describe, expect, it } from "vitest";
import { canonicalDomain, extractDomain, normalizeCountry, normalizeLanguages, normalizeUrl, sanitizePlainText, truncate140 } from "@/lib/validation";

describe("URL and domain validation", () => {
  it("normalizes URLs and removes hash/final slash", () => { expect(normalizeUrl("Chess.com/#x")).toBe("https://Chess.com".replace("Chess.com", "chess.com")); expect(normalizeUrl("https://www.chess.com/")).toBe("https://www.chess.com"); });
  it("extracts canonical domains and removes www", () => { expect(extractDomain("https://www.chess.com/foo")).toBe("chess.com"); expect(extractDomain("lichess.org")).toBe("lichess.org"); });
  it("rejects unsafe protocols", () => { expect(() => normalizeUrl("javascript:alert(1)")).toThrow(); });
  it("normalizes country and languages", () => { expect(normalizeCountry("es")).toBe("ES"); expect(normalizeCountry("ESP")).toBeNull(); expect(normalizeLanguages("es,en,gl,es")).toEqual(["es", "en", "gl"]); });
  it("truncates to 140 chars", () => { expect(truncate140("x".repeat(200))).toHaveLength(140); });
  it("sanitizes plain text and strips tags/scripts", () => { expect(sanitizePlainText("<script>x</script><b>Hola</b>")).toBe("Hola"); });
  it("canonicalDomain strips www", () => { expect(canonicalDomain("https://www.fide.com")).toBe("fide.com"); });
});
