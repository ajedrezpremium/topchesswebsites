import { describe, expect, it } from "vitest";
import {
  combineTrafficRanks,
  formatTrafficRank,
  parseMajesticCsv,
  parseTrancoCsv,
  trafficLabel,
  trafficSourceCount,
  trafficSourcesLabel,
  trafficTier,
} from "@/lib/traffic";
import { parseRadarTop, unzipFirstEntry } from "../../scripts/update-traffic";

describe("traffic lists", () => {
  it("parses rank,domain CSV (Tranco and Cisco Umbrella format)", () => {
    const ranks = parseTrancoCsv("763,chess.com\n1114,lichess.org\nbad-line\n18393,fide.com\n");
    expect(ranks.get("chess.com")).toBe(763);
    expect(ranks.get("lichess.org")).toBe(1114);
    expect(ranks.size).toBe(3);
  });
  it("parses the Majestic Million CSV header", () => {
    const csv = "GlobalRank,TldRank,Domain,TLD,RefSubNets\n763,1,chess.com,com,100\n1114,2,Lichess.org,org,50\n";
    const ranks = parseMajesticCsv(csv);
    expect(ranks.get("chess.com")).toBe(763);
    expect(ranks.get("lichess.org")).toBe(1114);
    expect(ranks.size).toBe(2);
  });
  it("parses the Cloudflare Radar top payload", () => {
    const ranks = parseRadarTop({ result: { top_0: [{ rank: 5, domain: "Chess.com" }, { rank: 10, domain: "lichess.org" }] } });
    expect(ranks.get("chess.com")).toBe(5);
    expect(ranks.get("lichess.org")).toBe(10);
    expect(parseRadarTop(null).size).toBe(0);
  });
});

describe("traffic mix", () => {
  it("combines lists with a geometric mean ignoring missing sources", () => {
    const mixes = combineTrafficRanks({
      tranco: new Map([["a.com", 100], ["b.com", 500]]),
      majestic: new Map([["a.com", 400]]),
      umbrella: new Map([["b.com", 125]]),
    });
    expect(mixes.get("a.com")?.composite).toBe(200);
    expect(mixes.get("a.com")?.ranks).toEqual({ tranco: 100, majestic: 400 });
    expect(mixes.get("b.com")?.composite).toBe(250);
    expect(trafficSourceCount(mixes.get("a.com")?.ranks)).toBe(2);
    expect(mixes.has("c.com")).toBe(false);
  });
  it("labels the sources that back a domain", () => {
    expect(trafficSourcesLabel({ tranco: 1, umbrella: 2 })).toBe("Tranco + Cisco Umbrella");
    expect(trafficSourcesLabel(null)).toBe("");
  });
  it("formats ranks, labels and tiers", () => {
    expect(formatTrafficRank(763)).toBe("#763");
    expect(formatTrafficRank(null)).toBe("—");
    expect(trafficLabel(1114).replace(/\D/g, "")).toContain("1114");
    expect(trafficLabel(1114, "en", 3)).toContain("3/5");
    expect(trafficTier(763)).toBe("elite");
    expect(trafficTier(60000)).toBe("niche");
    expect(trafficTier(null)).toBe("unranked");
  });
});

describe("ZIP reader", () => {
  it("rejects invalid ZIP input with a clear error", () => {
    expect(() => unzipFirstEntry(Buffer.from("not a zip"))).toThrow("ZIP end-of-central-directory");
  });
});
