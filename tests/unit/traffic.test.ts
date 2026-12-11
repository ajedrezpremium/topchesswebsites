import { describe, expect, it } from "vitest";
import { formatTrafficRank, parseTrancoCsv, trafficLabel, trafficTier } from "@/lib/traffic";
import { unzipFirstEntry } from "../../scripts/update-traffic";

describe("Tranco traffic signal", () => {
  it("parses rank,domain CSV like the former Alexa format", () => {
    const ranks = parseTrancoCsv("763,chess.com\n1114,lichess.org\nbad-line\n18393,fide.com\n");
    expect(ranks.get("chess.com")).toBe(763);
    expect(ranks.get("lichess.org")).toBe(1114);
    expect(ranks.size).toBe(3);
  });
  it("formats ranks and tiers", () => {
    expect(formatTrafficRank(763)).toBe("#763");
    expect(formatTrafficRank(null)).toBe("—");
    expect(trafficLabel(1114)).toContain("1114");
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
