import { describe, expect, it } from "vitest";
import { canonicalDomain, extractDomain, isPrivateHostname, normalizeCountry, normalizeLanguages, normalizeUrl, sanitizePlainText, truncate140 } from "@/lib/validation";

describe("URL and domain validation", () => {
  it("normalizes URLs and removes hash/final slash", () => { expect(normalizeUrl("Chess.com/#x")).toBe("https://Chess.com".replace("Chess.com", "chess.com")); expect(normalizeUrl("https://www.chess.com/")).toBe("https://www.chess.com"); });
  it("extracts canonical domains and removes www", () => { expect(extractDomain("https://www.chess.com/foo")).toBe("chess.com"); expect(extractDomain("lichess.org")).toBe("lichess.org"); });
  it("rejects unsafe protocols", () => { expect(() => normalizeUrl("javascript:alert(1)")).toThrow(); });
  it("normalizes country and languages", () => { expect(normalizeCountry("es")).toBe("ES"); expect(normalizeCountry("ESP")).toBeNull(); expect(normalizeLanguages("es,en,gl,es")).toEqual(["es", "en", "gl"]); });
  it("truncates to 140 chars", () => { expect(truncate140("x".repeat(200))).toHaveLength(140); });
  it("sanitizes plain text and strips tags/scripts", () => { expect(sanitizePlainText("<script>x</script><b>Hola</b>")).toBe("Hola"); });
  it("canonicalDomain strips www", () => { expect(canonicalDomain("https://www.fide.com")).toBe("fide.com"); });
  it("blocks private and reserved hosts for SSRF", () => {
    for (const host of ["localhost", "127.0.0.1", "10.1.2.3", "192.168.1.1", "172.20.0.1", "169.254.169.254", "100.64.0.1", "198.18.0.1", "203.0.113.5", "224.0.0.1", "::1", "fd00::1", "fe80::1", "ff02::1", "::ffff:127.0.0.1"]) {
      expect(isPrivateHostname(host), host).toBe(true);
    }
    for (const host of ["8.8.8.8", "142.250.1.1", "chess.com", "example.org"]) {
      expect(isPrivateHostname(host), host).toBe(false);
    }
  });
});
