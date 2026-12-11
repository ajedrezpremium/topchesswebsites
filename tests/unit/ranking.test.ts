import { describe, expect, it } from "vitest";
import { clampPage, clampPageSize, formatPositionChange, normalizeDirection, normalizeSort, positionChangeLabel, sanitizeCountryFilter, sanitizeSearchFilter } from "@/lib/ranking";

describe("ranking", () => {
  it("only allows whitelisted sorts", () => { expect(normalizeSort("likes")).toBe("likes"); expect(normalizeSort("DROP TABLE")).toBe("position"); });
  it("chooses sensible direction", () => { expect(normalizeDirection(undefined, "likes")).toBe("desc"); expect(normalizeDirection(undefined, "name")).toBe("asc"); expect(normalizeDirection("asc", "likes")).toBe("asc"); });
  it("clamps page and page size", () => { expect(clampPage(-4)).toBe(1); expect(clampPage(2.8)).toBe(2); expect(clampPageSize(999)).toBe(100); expect(clampPageSize(0)).toBe(25); });
  it("formats ▲/▼/no snapshot", () => { expect(formatPositionChange(3)).toBe("▲ 3"); expect(formatPositionChange(-2)).toBe("▼ 2"); expect(formatPositionChange(0)).toBe("– 0"); expect(formatPositionChange(null)).toBe("–"); expect(positionChangeLabel(undefined)).toBe("new"); });
  it("sanitizes filters", () => { expect(sanitizeCountryFilter("es")).toBe("ES"); expect(sanitizeCountryFilter("Spain")).toBeUndefined(); expect(sanitizeSearchFilter("%_chess")).toBe("chess"); });
});
