import { describe, expect, it } from "vitest";
import { MARKET_GROUPS, assetRow, betaToOil, groupRows, trailingYear, windowRange } from "../markets";
import { CATEGORY_LABELS, type Category, type QualityFile, type Series } from "../data";

function daily(id: string, category: Category, values: number[], start = Date.parse("2026-01-01T00:00:00Z")): Series {
  const points = values.map((v, i) => [new Date(start + i * 86400000).toISOString().slice(0, 10), v] as [string, number]);
  return { id, name: id, unit: "USD", category, source: "Test", lastUpdated: points.at(-1)![0], points };
}
const quality = (ids: string[], generated: string): QualityFile => ({ generated, series: Object.fromEntries(ids.map((id) => [id, { cadence: "daily", staleDays: 0, flags: [] }])), summary: { ok: ids.length, flagged: 0, failed: [] } });

describe("markets list", () => {
  it("places every catalog category in exactly one group", () => {
    const placed = MARKET_GROUPS.flatMap((g) => g.categories);
    expect(placed.sort()).toEqual((Object.keys(CATEGORY_LABELS) as Category[]).sort());
    expect(new Set(placed).size).toBe(placed.length);
  });
  it("groups rows in display order and drops empty groups", () => {
    const rows = [daily("EURUSD", "fx", [1, 1.1]), daily("BRENT", "energy", [80, 81]), daily("XLE", "equity", [90, 91])].map((s) => assetRow(s, null, Date.now()));
    expect(groupRows(rows).map((g) => g.id)).toEqual(["energy", "equities", "fx"]);
  });
  it("reports a daily change only for eligible inputs, with its start date", () => {
    const s = daily("BRENT", "energy", [80, 84]);
    const now = Date.parse(s.lastUpdated + "T12:00:00Z");
    const row = assetRow(s, quality(["BRENT"], new Date(now).toISOString()), now);
    expect(row.change).toBeCloseTo(5);
    expect(row.changeFrom).toBe(s.points[0][0]);
    expect(assetRow(s, null, now).change).toBeNull(); // no QC verdict → no comparison
  });
  it("computes the observed range inside the window", () => {
    const s = daily("BRENT", "energy", [70, 90, 60, 80]);
    expect(windowRange(s, s.points[1][0])).toEqual({ low: 60, high: 90, from: s.points[1][0], to: s.points[3][0] });
    expect(windowRange(s, "2999-01-01")).toBeNull();
  });
  it("gives one-year context: range position and change in the right unit", () => {
    const price = daily("BRENT", "energy", [100, ...Array(400).fill(50), 80, 60, 70]);
    const y = trailingYear(price)!;
    expect([y.low, y.high, y.unit]).toEqual([50, 80, "%"]); // the 100 is older than a year
    expect(y.pos).toBeCloseTo(2 / 3);
    expect(y.change).toBeCloseTo(40);
    const rate = trailingYear(daily("UST10Y", "macro", [4, 4.5]))!;
    expect([rate.unit, rate.change]).toEqual(["pp", 0.5]);
    expect(trailingYear(daily("SPREAD", "macro", [-1, 2]))!.unit).toBe("");
    expect(trailingYear(daily("BRENT", "energy", [80]))).toBeNull();
  });
  it("withholds β to oil for oil itself and for rate series", () => {
    const oil = daily("BRENT", "energy", Array.from({ length: 200 }, (_, i) => 80 * Math.exp(0.01 * Math.sin(i))));
    const xle = daily("XLE", "equity", oil.points.map(([, v]) => v * 1.1));
    expect(betaToOil(oil, oil)).toBeNull();
    expect(betaToOil(daily("UST10Y", "macro", oil.points.map(([, v]) => v / 20)), oil)).toBeNull();
    expect(betaToOil(xle, oil)?.current.beta).toBeCloseTo(1, 6);
  });
});
