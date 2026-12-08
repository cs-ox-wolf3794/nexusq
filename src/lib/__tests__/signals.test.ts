import { describe, expect, it } from "vitest";
import { computeSignals, latestZ, seasonalZ } from "../signals";
import { observedCorrelation } from "../transform";
import type { Series } from "../data";

// Fixed as-of date after every fixture observation: signal output must never depend on the wall clock.
const signalsAt = (all: Map<string, Series>, asOf = "2030-01-01") => computeSignals(all, asOf);

function dailySeries(id: string, values: number[], category: Series["category"] = "energy"): Series {
  const d0 = Date.parse("2023-01-01T00:00:00Z");
  const points: [string, number][] = values.map((v, i) => [
    new Date(d0 + i * 86400000).toISOString().slice(0, 10),
    v,
  ]);
  return { id, name: id, unit: "USD", category, source: "test", lastUpdated: points[points.length - 1][0], points };
}

describe("computeSignals", () => {
  it("does not turn a distribution-only price drop into an adjusted-return dislocation", () => {
    const s = dailySeries("XLE", [...Array.from({ length: 299 }, () => 100), 90]);
    s.adjustedPoints = s.points.map(([d]) => [d, 90]);
    expect(signalsAt(new Map([[s.id, s]]))).toHaveLength(0);
  });
  it("does not call an incomplete warmup a full-year dislocation reference", () => {
    const s = dailySeries("X", [...Array.from({ length: 99 }, (_, i) => 100 + Math.sin(i)), 130]);
    expect(signalsAt(new Map([[s.id, s]])).filter((s) => s.kind === "Dislocation")).toHaveLength(0);
  });
  it("does not flag steady macro index growth as an abnormal level dislocation", () => {
    // Steady ~3.7%/yr growth with small month-to-month variation (a perfectly constant
    // YoY baseline has zero variance, for which no z-score is defined).
    const points: [string, number][] = Array.from({ length: 80 }, (_, i) => [new Date(Date.UTC(2018, i, 1)).toISOString().slice(0, 10), 100 * 1.003 ** i * (1 + 0.0004 * Math.sin(i * 2.3))]);
    const s: Series = { ...dailySeries("CPI", [100], "macro"), cadence: "monthly", points, lastUpdated: points.at(-1)![0] };
    expect(signalsAt(new Map([[s.id, s]])).filter((s) => s.kind === "Dislocation")).toHaveLength(0);
    s.points[s.points.length - 1][1] *= 1.1;
    const signal = signalsAt(new Map([[s.id, s]])).find((s) => s.kind === "Dislocation")!;
    expect(signal.detail).toContain("year-on-year growth");
  });
  it("flags a dislocation when the last value is far from its trailing norm", () => {
    // 300 obs oscillating tightly around 100, then a final value far outside
    const vals = Array.from({ length: 299 }, (_, i) => 100 + (i % 2 === 0 ? 0.5 : -0.5));
    vals.push(115); // >> 2.5σ of the trailing window
    const sigs = signalsAt(new Map([["X", dailySeries("X", vals)]]));
    const dis = sigs.find((s) => s.kind === "Dislocation");
    expect(dis).toBeDefined();
    expect(dis!.severity).toBe("extreme");
    expect(dis!.seriesIds).toEqual(["X"]);
    expect(dis!.detail).toContain("Above trailing");
  });

  it("flags a momentum regime when the 50d average is far from the 200d", () => {
    // long flat history then a sustained step up: MA50 ≫ MA200
    const vals = [...Array.from({ length: 250 }, () => 100), ...Array.from({ length: 60 }, () => 130)];
    const sigs = signalsAt(new Map([["Y", dailySeries("Y", vals)]]));
    const mom = sigs.find((s) => s.kind === "Momentum");
    expect(mom).toBeDefined();
    expect(mom!.detail).toContain("above");
    expect(mom!.seriesIds).toEqual(["Y"]);
  });

  it("stays silent on a quiet series", () => {
    const vals = Array.from({ length: 300 }, (_, i) => 100 + (i % 2 === 0 ? 0.5 : -0.5));
    const sigs = signalsAt(new Map([["Z", dailySeries("Z", vals)]]));
    expect(sigs.filter((s) => s.seriesIds.includes("Z"))).toHaveLength(0);
  });

  it("skips annual GDP series", () => {
    const gdp: Series = {
      id: "GDP_TEST", name: "GDP", unit: "% y/y", category: "macro", source: "test",
      lastUpdated: "2025-12-31",
      points: Array.from({ length: 26 }, (_, i) => [`${2000 + i}-12-31`, i === 25 ? 15 : 2]),
    };
    const sigs = signalsAt(new Map([["GDP_TEST", gdp]]));
    expect(sigs).toHaveLength(0);
  });
});

describe("latestZ baseline excludes the latest observation", () => {
  it("measures the latest value against the prior window only", () => {
    // 36 prior monthly values alternating 99/101 (mean 100, sd 1), then 102: a true +2.0σ move.
    const points: [string, number][] = Array.from({ length: 37 }, (_, i) => [new Date(Date.UTC(2020, i, 28)).toISOString().slice(0, 10), i === 36 ? 102 : i % 2 ? 101 : 99]);
    const s: Series = { id: "M", name: "M", unit: "USD", category: "energy", source: "test", cadence: "monthly", lastUpdated: points.at(-1)![0], points };
    expect(latestZ(s)!.z).toBeCloseTo(2.0, 10); // the old self-inclusive baseline read this below 2σ ("watch")
    expect(latestZ({ ...s, points: points.slice(1) })).toBeNull(); // needs win + 1 observations
  });
});

describe("seasonalZ year-end peers", () => {
  // Weekly, ~100 for six prior years; the latest week (early January) is 200.
  const weekly = () => {
    const pts: [string, number][] = [];
    for (let d = Date.UTC(2019, 0, 2); d <= Date.UTC(2026, 0, 7); d += 7 * 86400000) pts.push([new Date(d).toISOString().slice(0, 10), 100 + (pts.length % 3)]);
    pts[pts.length - 1][1] = 200;
    return pts;
  };
  it("does not treat the preceding December weeks as prior-year seasonal peers", () => {
    const quiet = seasonalZ(weekly())!;
    const surge = weekly();
    surge[surge.length - 2][1] = 200; surge[surge.length - 3][1] = 200; // late-December weeks also high
    const withSurge = seasonalZ(surge)!;
    // Calendar-year peer selection pulled this to z ≈ 3.2; recent weeks are not seasonal peers.
    expect(withSurge.z).toBeCloseTo(quiet.z, 6);
    expect(withSurge.z).toBeGreaterThan(50);
    expect(withSurge.n).toBe(quiet.n);
  });
  it("draws peers from each of the prior five years around the same season", () => {
    const z = seasonalZ(weekly())!;
    expect(z.n).toBeGreaterThanOrEqual(5 * 4); // ~4–5 weekly obs within ±15d, per year
    expect(z.n).toBeLessThanOrEqual(5 * 5);
  });
});

describe("correlation-regime family", () => {
  // Two daily series; returns are perfectly co-moving for the first 245 days, then anti-moving.
  const pair = (flipAt: number, length = 400) => {
    const d0 = Date.UTC(2024, 0, 1);
    const a: [string, number][] = [], b: [string, number][] = [];
    let pa = 100, pb = 100;
    for (let i = 0; i < length; i++) {
      const date = new Date(d0 + i * 86400000).toISOString().slice(0, 10);
      const r = 0.01 * Math.sin(i * 1.7) + 0.004 * Math.cos(i * 0.31);
      pa *= Math.exp(r); pb *= Math.exp(i < flipAt ? r : -r);
      a.push([date, pa]); b.push([date, pb]);
    }
    const mk = (id: string, points: [string, number][]): Series => ({ id, name: id, unit: "USD", category: id === "BRENT" ? "energy" : "equity", source: "test", lastUpdated: points.at(-1)![0], points });
    return new Map([["BRENT", mk("BRENT", a)], ["XLE", mk("XLE", b)]]);
  };
  it("flags a shift when the 120d correlation departs from the 1y correlation", () => {
    const asOf = "2025-02-03"; // day 399
    const sig = signalsAt(pair(300), asOf).find((s) => s.kind === "Correlation regime")!;
    expect(sig).toBeDefined();
    expect(sig.subject).toBe("Energy Beta (equities)");
    expect(sig.aux!.cShort).toBeLessThan(sig.aux!.cLong);
    expect(sig.metric).toBeCloseTo(sig.aux!.cShort - sig.aux!.cLong, 10);
    expect(sig.severity).toBe("extreme"); // |Δρ| ≥ 0.45
    expect(sig.detail).toMatch(/n=\d+\).*n=\d+\)/);
  });
  it("stays silent when the relationship is stable", () => {
    expect(signalsAt(pair(10_000), "2025-02-03").filter((s) => s.kind === "Correlation regime")).toHaveLength(0);
  });
  it("is deterministic for a given asOf and ignores later observations", () => {
    const all = pair(300, 500);
    const early = signalsAt(all, "2024-08-01").filter((s) => s.kind === "Correlation regime");
    expect(early).toHaveLength(0); // the flip at day 300 (2024-10-27) is not yet visible
    expect(signalsAt(all, "2024-08-01")).toEqual(signalsAt(all, "2024-08-01"));
  });
});

describe("observedCorrelation shared return basis", () => {
  it("uses the wider window's basis so windows are comparable", () => {
    const d0 = Date.UTC(2020, 0, 1);
    const pts = (f: (i: number) => number): [string, number][] => Array.from({ length: 300 }, (_, i) => [new Date(d0 + i * 86400000).toISOString().slice(0, 10), f(i)]);
    const wti = pts((i) => (i === 50 ? -36.98 : 50 + Math.sin(i)));
    const other = pts((i) => 50 + Math.sin(i) + 0.1 * Math.cos(i * 3));
    const mk = (id: string, points: [string, number][]): Series => ({ id, name: id, unit: "USD", category: "energy", source: "test", lastUpdated: points.at(-1)![0], points });
    const from = wti[200][0], basisFrom = wti[0][0];
    expect(observedCorrelation(mk("WTI", wti), mk("B", other), from)!.basis).toMatch(/^log returns/);
    expect(observedCorrelation(mk("WTI", wti), mk("B", other), from, basisFrom)!.basis).toMatch(/^differences/);
  });
});
