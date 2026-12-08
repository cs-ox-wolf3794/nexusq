import type { Category, QualityFile, Series } from "./data";
import { analysisEligibility, observationEnd } from "./quality";
import { observedDailyChange } from "./nexsum";
import { rollingBeta, type RollingBeta } from "./beta";
import { clampRange, isRateSeries, seriesCadence } from "./transform";

/** Markets list grouping (3.0 information architecture). Every catalog category maps
 *  to exactly one group; a test guards that no category is left out. */
export const MARKET_GROUPS: { id: string; label: string; categories: Category[] }[] = [
  { id: "energy", label: "Energy", categories: ["energy", "fundamentals"] },
  { id: "commodities", label: "Commodities", categories: ["commodity"] },
  { id: "equities", label: "Equities", categories: ["equity", "renewables"] },
  { id: "fx", label: "FX", categories: ["fx"] },
  { id: "macro", label: "Macro", categories: ["macro"] },
];

/** Energy benchmarks with a market-state reading and exposure boards. */
export const STATE_MARKETS: Record<string, string> = { BRENT: "Brent crude", WTI: "WTI crude", HENRYHUB: "Henry Hub" };
export const OIL_DRIVER = "BRENT";

export interface AssetRow {
  id: string;
  name: string;
  unit: string;
  category: Category;
  last: number | null;
  /** Observation date of `last` (period end for monthly/annual sources). */
  date: string | null;
  change: number | null;
  changeFrom: string | null;
  eligible: boolean;
  reason: string;
  spark: number[];
  /** Trailing one-year context (3.1.1 wide rows): observed low/high, where `last` sits
   *  in that range (0–1), and the change over the year: percent for positive levels,
   *  percentage points for rates, the series' own unit when it can be ≤ 0.
   *  Null with < 2 points in the year. */
  year: { low: number; high: number; pos: number; change: number; unit: "%" | "pp" | "" } | null;
}

/** One-year window ending at the latest observation (same calendar day, prior year). */
export function trailingYear(series: Series): AssetRow["year"] {
  const end = series.points.at(-1)?.[0];
  if (!end) return null;
  const from = `${Number(end.slice(0, 4)) - 1}${end.slice(4)}`;
  const pts = clampRange(series.points, from);
  if (pts.length < 2) return null;
  let low = Infinity, high = -Infinity;
  for (const [, v] of pts) { if (v < low) low = v; if (v > high) high = v; }
  const first = pts[0][1], last = pts.at(-1)![1];
  const levels = !isRateSeries(series) && low > 0;
  return {
    low, high,
    pos: high > low ? (last - low) / (high - low) : 0.5,
    change: levels ? (last / first - 1) * 100 : last - first,
    unit: levels ? "%" : isRateSeries(series) ? "pp" : "",
  };
}

export function assetRow(series: Series, quality: QualityFile | null, now: number): AssetRow {
  const last = series.points.at(-1);
  const verdict = analysisEligibility(series, quality, now);
  const move = verdict.eligible ? observedDailyChange(series) : null;
  return {
    id: series.id, name: series.name, unit: series.unit, category: series.category,
    last: last?.[1] ?? null, date: last ? observationEnd(series.id, last[0]) : null,
    change: move?.pct ?? null, changeFrom: move?.start ?? null,
    eligible: verdict.eligible, reason: verdict.reason,
    spark: series.points.slice(-60).map((p) => p[1]),
    year: trailingYear(series),
  };
}

export function groupRows(rows: AssetRow[]) {
  return MARKET_GROUPS.map((g) => ({ ...g, rows: rows.filter((r) => g.categories.includes(r.category)) })).filter((g) => g.rows.length);
}

/** Low/high of the observed values inside the selected window. */
export function windowRange(series: Series, from: string): { low: number; high: number; from: string; to: string } | null {
  const pts = clampRange(series.points, from);
  if (pts.length < 2) return null;
  let low = Infinity, high = -Infinity;
  for (const [, v] of pts) { if (v < low) low = v; if (v > high) high = v; }
  return { low, high, from: pts[0][0], to: pts.at(-1)![0] };
}

/** Rolling 90-observation β of a daily price series to Brent on log-returns (same
 *  estimator as the Energy Beta board). Withheld for rates, non-daily series and Brent
 *  itself — a β of a level series, or of oil to oil, would be meaningless. */
export function betaToOil(series: Series, oil: Series | undefined): RollingBeta | null {
  if (!oil || series.id === oil.id || isRateSeries(series) || seriesCadence(series) !== "daily" || seriesCadence(oil) !== "daily") return null;
  return rollingBeta(series.adjustedPoints ?? series.points, oil.points);
}
