import type { BacktestFile, BacktestStats } from "./data";

/** Per-family trust badge, derived ONLY from the published event-study backtest.
 *
 *  Rules (descriptive, never tuned to make a family look good):
 *   - "above":    the 95% hit-rate interval at the family's main horizon lies above
 *                 its historical baseline, or a severity cut's interval does.
 *   - "mixed":    no interval clears the baseline, but a severity cut with ≥ 10
 *                 episodes beats it by ≥ 10 pp — shown as a small-sample observation.
 *   - "none":     no demonstrated edge at the main horizon (published null).
 *   - "untested": the family is not in the backtest (e.g. Inventory divergence).
 *   - "pending":  no backtest for the current engine/snapshot is published yet.
 *  The badge links to the full table; it is context, not a performance claim. */
export type TrustLevel = "above" | "mixed" | "none" | "untested" | "pending";
export interface TrustBadge {
  family: string;
  level: TrustLevel;
  label: string;
  detail: string;
  n: number | null;
}

const SEVERITY_CUTS = ["extreme", "elevated", "watch"] as const;
const pct = (x: number) => `${(x * 100).toFixed(0)}%`;
export function mainHorizon(bt: BacktestFile, family: string): string {
  return family === "Correlation regime" ? String(bt.method.options.corrEvalObs) : "20";
}
const clearsBaseline = (s: BacktestStats | null | undefined): s is BacktestStats & { hitCI: [number, number] } =>
  !!s && !!s.hitCI && s.hitCI[0] > s.baselineHit;

export function familyTrust(bt: BacktestFile | null | undefined, family: string): TrustBadge {
  if (!bt) return { family, level: "pending", label: "Track record pending", detail: "The backtest for the current signal engine has not been published yet. Earlier results are not shown as evidence for a changed engine.", n: null };
  const f = bt.families[family];
  if (!f) return { family, level: "untested", label: "Not yet backtested", detail: "This family has no validated historical replay yet. Its firings are recorded in the daily ledger for future evaluation.", n: null };
  const horizon = mainHorizon(bt, family);
  const main = f.horizons[horizon];
  if (!main) return { family, level: "none", label: "Insufficient history", detail: `Too few completed episodes at ${horizon} observations to compare with a baseline.`, n: null };
  const reading = (s: BacktestStats) => `${pct(s.hitRate)} hit rate vs ${pct(s.baselineHit)} baseline, n=${s.n}`;
  if (clearsBaseline(main)) return { family, level: "above", label: `Above baseline · n=${main.n}`, detail: `${reading(main)} at ${horizon} observations; the 95% interval lies above the baseline.`, n: main.n };
  for (const cut of SEVERITY_CUTS) {
    const s = f.bySeverity[cut];
    if (clearsBaseline(s)) return { family, level: "above", label: `Above baseline at ${cut} · n=${s.n}`, detail: `${reading(s)} for ${cut} signals at ${horizon} observations; the 95% interval lies above the baseline. All signals together: ${reading(main)}.`, n: s.n };
  }
  for (const cut of SEVERITY_CUTS) {
    const s = f.bySeverity[cut];
    if (s && s.n >= 10 && s.hitRate - s.baselineHit >= 0.1) return { family, level: "mixed", label: `Higher at ${cut}, small sample · n=${s.n}`, detail: `${reading(s)} for ${cut} signals, too few episodes for a reliable interval. All signals together: ${reading(main)} — no demonstrated edge.`, n: s.n };
  }
  return { family, level: "none", label: `No demonstrated edge · n=${main.n}`, detail: `${reading(main)} at ${horizon} observations. The signal describes a condition; it has not shown forecasting power.`, n: main.n };
}

export const TRUST_META: Record<TrustLevel, { icon: string; tone: "good" | "warning" | "neutral" }> = {
  above: { icon: "✓", tone: "good" },
  mixed: { icon: "◐", tone: "warning" },
  none: { icon: "○", tone: "neutral" },
  untested: { icon: "?", tone: "neutral" },
  pending: { icon: "…", tone: "neutral" },
};
