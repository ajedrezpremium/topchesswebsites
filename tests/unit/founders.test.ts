import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalDomain, truncate140, type FounderWebsite } from "../../scripts/seed-founders";

describe("Founders List seed", () => {
  const founders = JSON.parse(readFileSync(new URL("../../seed/founders.json", import.meta.url), "utf8")) as FounderWebsite[];
  it("contains exactly 100 real candidate entries without duplicate domains", () => { expect(founders).toHaveLength(100); const domains = founders.map((website) => canonicalDomain(website.url)); expect(new Set(domains).size).toBe(100); });
  it("has complete bilingual 140-character descriptions", () => { founders.forEach((website) => { expect(website.name).toBeTruthy(); expect(website.url).toMatch(/^https?:\/\//); expect(website.descriptionEs.length).toBeLessThanOrEqual(140); expect(website.descriptionEn.length).toBeLessThanOrEqual(140); expect(website.categorySlug).toBeTruthy(); expect(website.sections.length).toBeGreaterThan(0); }); });
  it("truncation helper enforces 140", () => { expect(truncate140("x".repeat(150))).toHaveLength(140); });
});
