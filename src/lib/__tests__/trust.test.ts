import { describe, expect, it } from "vitest";
import { familyTrust } from "../trust";
import type { BacktestFile, BacktestStats } from "../data";

const stats = (n: number, hitRate: number, baselineHit: number, hitCI: [number, number] | null): BacktestStats =>
  ({ n, hitRate, baselineHit, hitCI, meanMove: 0, moveCI: null });
function file(families: BacktestFile["families"]): BacktestFile {
  return { generated: "2026-12-08", engineVersion: "x", method: { frame: "", options: { start: "2015-01-01", visibilityLagDays: 1, cooldownDays: 20, horizons: [5, 20, 60], corrEvalObs: 60 }, hypotheses: {} }, families };
}
const family = (main: BacktestStats | null, sev: Record<string, BacktestStats | null> = {}, horizon = "20") =>
  ({ episodes: main?.n ?? 0, horizons: { [horizon]: main }, bySeverity: { watch: null, elevated: null, extreme: null, ...sev }, byPeriod: { pre2020: null, post2020: null } });

describe("signal-family trust badges come only from the published backtest", () => {
  it("reports a published null as no demonstrated edge, with its sample size", () => {
    const b = familyTrust(file({ Momentum: family(stats(191, 0.445, 0.511, [0.366, 0.524])) }), "Momentum");
    expect(b.level).toBe("none");
    expect(b.label).toBe("No demonstrated edge · n=191");
    expect(b.detail).toContain("45% hit rate vs 51% baseline");
  });
  it("credits a family only when the 95% interval clears the baseline", () => {
    expect(familyTrust(file({ Dislocation: family(stats(500, 0.6, 0.45, [0.5, 0.7])) }), "Dislocation").level).toBe("above");
    // Point estimate above baseline but interval overlapping it: not credited.
    expect(familyTrust(file({ Dislocation: family(stats(500, 0.5, 0.45, [0.44, 0.56])) }), "Dislocation").level).toBe("none");
  });
  it("names the severity cut that clears the baseline", () => {
    const b = familyTrust(file({ Dislocation: family(stats(573, 0.452, 0.462, [0.41, 0.496]), { elevated: stats(35, 0.7, 0.5, [0.55, 0.85]) }) }), "Dislocation");
    expect(b).toMatchObject({ level: "above", label: "Above baseline at elevated · n=35", n: 35 });
  });
  it("labels a large but interval-less severity gap as a small-sample observation, not an edge", () => {
    const b = familyTrust(file({ Dislocation: family(stats(573, 0.452, 0.462, [0.41, 0.496]), { extreme: stats(13, 0.692, 0.49, null) }) }), "Dislocation");
    expect(b.level).toBe("mixed");
    expect(b.label).toBe("Higher at extreme, small sample · n=13");
    expect(b.detail).toContain("no demonstrated edge");
    // Fewer than 10 episodes is not even a small-sample observation.
    expect(familyTrust(file({ Momentum: family(stats(191, 0.445, 0.511, [0.366, 0.524]), { extreme: stats(3, 1, 0.5, null) }) }), "Momentum").level).toBe("none");
  });
  it("uses the correlation family's own evaluation horizon", () => {
    const b = familyTrust(file({ "Correlation regime": family(stats(160, 0.438, 0.438, [0.35, 0.513]), {}, "60") }), "Correlation regime");
    expect(b.label).toBe("No demonstrated edge · n=160");
  });
  it("separates untested families and unpublished backtests from nulls", () => {
    expect(familyTrust(file({}), "Inventory divergence").level).toBe("untested");
    expect(familyTrust(null, "Dislocation").level).toBe("pending");
    expect(familyTrust(undefined, "Dislocation").label).toBe("Track record pending");
  });
});
