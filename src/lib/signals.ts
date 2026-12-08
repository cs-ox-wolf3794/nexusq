import type { Series } from "./data";
import { observationEnd } from "./quality";
import { observedCorrelation, daysBetween, seriesCadence, isRateSeries, toYoY } from "./transform";

export const ENGINE_VERSION = "2026-12-08.1"; // latestZ excludes latest point; seasonalZ elapsed-time peers; shared Δρ basis

export type Severity = "info" | "watch" | "elevated" | "extreme";

export interface Signal {
  asOf: string;
  kind: string;
  subject: string;
  detail: string;
  value: string;
  severity: Severity;
  score: number; // for sorting, higher = stronger
  seriesIds: string[]; // catalog series behind the signal — the "view in overlay" CTA
  metric: number; // the raw statistic (z / spread % / Δρ) — used by the backtest engine
  aux?: { cShort: number; cLong: number }; // correlation-regime context for persistence evaluation
}

export const SEVERITY_META: Record<Severity, { label: string; icon: string; cssVar: string }> = {
  info: { label: "Info", icon: "ℹ", cssVar: "--status-good" },
  watch: { label: "Watch", icon: "◔", cssVar: "--status-warning" },
  elevated: { label: "Elevated", icon: "▲", cssVar: "--status-serious" },
  extreme: { label: "Extreme", icon: "‼", cssVar: "--status-critical" },
};

function sevFromAbs(x: number, t1: number, t2: number, t3: number): Severity {
  if (x >= t3) return "extreme";
  if (x >= t2) return "elevated";
  if (x >= t1) return "watch";
  return "info";
}

/** Z-score of the latest value vs the trailing window (~1 trading year for dailies).
 *  The baseline is the `win` observations BEFORE the latest one: including the
 *  latest point in its own mean/sd shrinks |z| (a true 2.0σ move read as 1.87σ on
 *  the 36-obs monthly window). Changed 2026-12 — see Methodology change log. */
export function latestZ(s: Series): { z: number; last: number } | null {
  const n = s.points.length;
  const cadence = seriesCadence(s);
  if (cadence !== "daily" && cadence !== "monthly") return null;
  const win = cadence === "daily" ? 252 : 36;
  if (n < win + 1) return null;
  const vals = s.points.slice(n - win - 1, n - 1).map((p) => p[1]);
  const last = s.points[n - 1][1];
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const sd = Math.sqrt(vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length);
  if (sd <= 1e-10 * Math.max(1, Math.abs(mean))) return null;
  return { z: (last - mean) / sd, last };
}

/** Moving-average momentum state for daily series. */
function momentum(s: Series): { fast: number; slow: number; spreadPct: number } | null {
  const n = s.points.length;
  if (isRateSeries(s) || seriesCadence(s) !== "daily") return null;
  if (n < 220) return null;
  if (daysBetween(s.points[n - 200][0], s.points[n - 1][0]) > 400) return null; // not daily
  const avg = (k: number) => s.points.slice(n - k).reduce((a, p) => a + p[1], 0) / k;
  const fast = avg(50), slow = avg(200);
  if (!slow) return null;
  return { fast, slow, spreadPct: ((fast - slow) / Math.abs(slow)) * 100 };
}

function fmt(v: number, digits = 2): string {
  return v.toLocaleString("en-US", { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

/**
 * Seasonal z-score for strongly seasonal weekly series (inventories, storage):
 * the latest value vs same-season (±15 days) observations from each of the
 * prior `yearsBack` years. A plain trailing z would flag every summer.
 *
 * Peers are selected by ELAPSED time (k·365.25 ± 15 days, k = 1..yearsBack), not
 * by calendar year: a calendar-year test treated the last weeks of December as
 * "prior-year" peers of an early-January reading, pulling its z toward zero.
 */
export function seasonalZ(points: [string, number][], yearsBack = 5): { z: number; last: number; n: number } | null {
  const n = points.length;
  if (n < 150) return null;
  const [lastDate, lastVal] = points[n - 1];
  const peers: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    const elapsed = daysBetween(points[i][0], lastDate);
    const k = Math.round(elapsed / 365.25);
    if (k < 1 || k > yearsBack) continue;
    if (Math.abs(elapsed - k * 365.25) <= 15) peers.push(points[i][1]);
  }
  if (peers.length < 10) return null;
  const mean = peers.reduce((a, b) => a + b, 0) / peers.length;
  const sd = Math.sqrt(peers.reduce((a, b) => a + (b - mean) ** 2, 0) / peers.length);
  if (!sd) return null;
  return { z: (lastVal - mean) / sd, last: lastVal, n: peers.length };
}

/**
 * The MVP signal set: dislocation z-scores, momentum regime, and rolling
 * correlation-regime shifts between energy and cross-asset pairs.
 *
 * `asOf` (YYYY-MM-DD) anchors the correlation windows and truncates every series
 * to observations ≤ asOf. It is required: an implicit wall-clock default made the
 * correlation-regime family non-deterministic in tests and replays.
 */
export function computeSignals(all: Map<string, Series>, asOf: string): Signal[] {
  const signals: Signal[] = [];
  all = new Map([...all].map(([id, s]) => {
    const points = s.points.filter(([d]) => d <= asOf);
    return [id, { ...s, points, adjustedPoints: s.adjustedPoints?.filter(([d]) => d <= asOf), lastUpdated: points.at(-1)?.[0] ?? "" }];
  }));

  for (const s of all.values()) {
    if (s.category === "fundamentals") continue; // inventories require seasonal, not generic level, normalization
    if (s.category === "macro" && s.id.startsWith("GDP_")) continue; // annual, too sparse
    const analytical = s.adjustedPoints ? { ...s, points: s.adjustedPoints } : s;
    const growthBasis = ["CPI", "INDPRO"].includes(s.id);
    const z = latestZ(growthBasis ? { ...s, points: toYoY(s.points) } : analytical);
    if (z && Math.abs(z.z) >= 1.5) {
      signals.push({
        asOf: observationEnd(s.id, s.points.at(-1)![0]),
        kind: "Dislocation",
        subject: s.name,
        detail: `${z.z > 0 ? "Above" : "Below"} trailing ${seriesCadence(s) === "daily" ? "252-observation" : "36-observation"} norm (latest ${growthBasis ? `${fmt(z.last)}% year-on-year growth` : s.unit === "index" ? `index level ${fmt(z.last)}` : `${fmt(z.last)} ${s.unit}`}${s.adjustedPoints ? "; adjusted-close basis" : ""})`,
        value: `z = ${z.z >= 0 ? "+" : ""}${z.z.toFixed(1)}σ`,
        severity: sevFromAbs(Math.abs(z.z), 1.5, 2, 2.5),
        score: Math.abs(z.z),
        seriesIds: [s.id],
        metric: z.z,
      });
    }
    const m = momentum(analytical);
    if (m && Math.abs(m.spreadPct) >= 2) {
      signals.push({
        asOf: observationEnd(s.id, s.points.at(-1)![0]),
        kind: "Momentum",
        subject: s.name,
        detail: `50-observation average ${m.spreadPct > 0 ? "above" : "below"} 200-observation (${fmt(m.fast)} vs ${fmt(m.slow)})${s.adjustedPoints ? "; adjusted-close basis" : ""}`,
        value: `${m.spreadPct >= 0 ? "+" : ""}${m.spreadPct.toFixed(1)}%`,
        severity: sevFromAbs(Math.abs(m.spreadPct), 2, 6, 12),
        score: Math.abs(m.spreadPct) / 4,
        seriesIds: [s.id],
        metric: m.spreadPct,
      });
    }
  }

  // Correlation-regime shifts on curated energy↔cross-asset pairs (the "beta" family).
  const PAIRS: [string, string, string][] = [
    ["BRENT", "XLE", "Energy Beta (equities)"],
    ["BRENT", "SP500", "Energy Beta (index)"],
    ["BRENT", "EURUSD", "Energy–FX link"],
    ["BRENT", "BREAKEVEN10Y", "Energy–inflation link"],
    ["HENRYHUB", "ICLN", "Gas–renewables link"],
    ["BRENT", "GOLD", "Oil–gold link"],
  ];
  const shift = (d: number) => {
    const t = new Date(`${asOf}T00:00:00Z`);
    t.setUTCDate(t.getUTCDate() - d);
    return t.toISOString().slice(0, 10);
  };
  for (const [aId, bId, label] of PAIRS) {
    const a = all.get(aId), b = all.get(bId);
    if (!a || !b) continue;
    // One return basis for both windows so Δρ compares like with like.
    const long = observedCorrelation(a, b, shift(365));
    const short = observedCorrelation(a, b, shift(120), shift(365));
    const cLong = long?.rho;
    const cShort = short?.rho;
    if (cLong == null || cShort == null) continue;
    const delta = cShort - cLong;
    if (Math.abs(delta) >= 0.15) {
      signals.push({
        asOf: short!.asOf,
        kind: "Correlation regime",
        subject: label,
        detail: `${a.name} vs ${b.name}: 120d correlation ${cShort.toFixed(2)} (n=${short!.n}) vs 1y ${cLong.toFixed(2)} (n=${long!.n}); matched observations through ${short!.asOf}`,
        value: `Δρ = ${delta >= 0 ? "+" : ""}${delta.toFixed(2)}`,
        severity: sevFromAbs(Math.abs(delta), 0.15, 0.3, 0.45),
        score: Math.abs(delta) * 6,
        seriesIds: [aId, bId],
        metric: delta,
        aux: { cShort, cLong },
      });
    }
  }

  // Inventory divergence: reported fundamentals vs seasonal norm, crossed with
  // price positioning — fires only when the fundamentals DISAGREE with price
  // (glut priced richly / tightness priced cheaply). Active once the EIA weekly
  // series are in the catalog; excluded from the event-study backtest until
  // enough weekly history accrues in the ledger.
  const INVENTORY_PAIRS: [string, string, string][] = [
    ["USCRUDESTOCKS", "WTI", "US crude stocks vs WTI"],
    ["USGASSTORAGE", "HENRYHUB", "US gas storage vs Henry Hub"],
  ];
  for (const [invId, pxId, label] of INVENTORY_PAIRS) {
    const inv = all.get(invId);
    const px = all.get(pxId);
    if (!inv || !px) continue;
    const sz = seasonalZ(inv.points);
    const pz = latestZ(px);
    if (!sz || !pz) continue;
    const bearTension = sz.z >= 1.5 && pz.z >= 1; // glut + rich price
    const bullTension = sz.z <= -1.5 && pz.z <= -1; // tightness + cheap price
    if (!bearTension && !bullTension) continue;
    signals.push({
      asOf: [inv.lastUpdated, px.lastUpdated].sort()[0],
      kind: "Inventory divergence",
      subject: label,
      detail: `${inv.name} ${sz.z >= 0 ? "+" : ""}${sz.z.toFixed(1)}σ vs prior-five-year seasonal sample (${fmt(sz.last)} ${inv.unit}, n=${sz.n}, period ${inv.lastUpdated}); ${px.name} is ${pz.z > 0 ? "above" : "below"} its trailing norm (z ${pz.z >= 0 ? "+" : ""}${pz.z.toFixed(1)}, ${px.lastUpdated}). ${bearTension ? "High inventories and high price" : "Low inventories and low price"}; supply balance and price direction are not established by this comparison.`,
      value: `inv z = ${sz.z >= 0 ? "+" : ""}${sz.z.toFixed(1)}σ`,
      severity: sevFromAbs(Math.abs(sz.z), 1.5, 2, 2.5),
      score: Math.abs(sz.z) + Math.abs(pz.z) / 2,
      seriesIds: [invId, pxId],
      metric: sz.z,
    });
  }

  return signals.sort((x, y) => y.score - x.score);
}
