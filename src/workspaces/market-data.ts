/** Shared market-data hooks and constants for the Today, Markets and Alerts workspaces. */
import { useMemo } from "react";
import type { Series } from "../lib/data";
import { observationEnd, recentTimestamp } from "../lib/quality";
import { externalForecastCurrent } from "../lib/forecast";
import { overlayPoints, type Transform } from "../lib/transform";
import { displayAmount } from "../lib/fx";
import { usePreferences } from "../lib/preferences";
import { computeMarketState, type MarketState } from "../lib/state";
import { STATE_MARKETS } from "../lib/markets";
import { useSnapshot } from "../app/snapshot-context";
import type { OverlaySeries, Projection } from "../components/OverlayChart";

export const SIGNAL_FAMILIES = ["Dislocation", "Momentum", "Correlation regime", "Inventory divergence"];
/** URL token for a signal family (Alerts filter). */
export const familySlug = (family: string) => family.toLowerCase().replace(/[^a-z]+/g, "-");

export const BAND_META = {
  constructive: { icon: "▲", tone: "good", label: "Constructive" },
  mixed: { icon: "◆", tone: "warning", label: "Mixed" },
  headwinds: { icon: "▼", tone: "serious", label: "Headwinds" },
} as const;

export function useMarketStates(): MarketState[] | null {
  const { snapshot, analyticalMap, cot } = useSnapshot();
  return useMemo(() => {
    if (!snapshot) return null;
    const dxy = analyticalMap.get("DXY");
    return Object.entries(STATE_MARKETS).flatMap(([id, name]) => {
      const price = analyticalMap.get(id);
      const state = price ? computeMarketState({ id, name }, price, dxy, cot?.markets[id]) : null;
      return state ? [state] : [];
    });
  }, [snapshot, analyticalMap, cot]);
}

export const RANGES: { label: string; years: number | null }[] = [
  { label: "1Y", years: 1 },
  { label: "3Y", years: 3 },
  { label: "5Y", years: 5 },
  { label: "10Y", years: 10 },
  { label: "All", years: null },
];
export function rangeStart(years: number | null, now = Date.now()): string {
  if (years == null) return "1900-01-01";
  const d = new Date(now);
  d.setUTCFullYear(d.getUTCFullYear() - years);
  return d.toISOString().slice(0, 10);
}

/** Projection fans for the selected series, already scaled to the overlay's transform.
 *  Shared by Compare and the asset sheet so both apply identical currency/QC gates. */
export function useProjections(
  selectedSeries: Series[],
  from: string,
  effectiveTransform: Transform,
  enabled: boolean,
  colorOf: (id: string) => string,
): Projection[] {
  const { snapshot, analyticalMap, now, fxActive } = useSnapshot();
  const prefs = usePreferences();
  const forecasts = snapshot?.forecasts ?? null,
    fx = snapshot?.fx ?? null;
  const projectionAllowed = effectiveTransform === "raw" || effectiveTransform === "index";
  const currentForecastKey = forecasts
    ? selectedSeries
        .filter((s) => {
          const fc = forecasts.series[s.id];
          if (!fc) return false;
          return fc.kind === "model"
            ? recentTimestamp(fc.issuedAt, 72 * 3600000, now)
            : externalForecastCurrent(fc, now);
        })
        .map((s) => s.id)
        .join(",")
    : "";
  const colorKey = selectedSeries.map((s) => colorOf(s.id)).join(",");
  return useMemo(() => {
    void colorKey;
    if (!enabled || !projectionAllowed || !forecasts) return [];
    const current = new Set(currentForecastKey.split(","));
    const out: Projection[] = [];
    for (const s of selectedSeries) {
      const fc = forecasts.series[s.id];
      if (!fc || !analyticalMap.has(s.id) || !current.has(s.id)) continue;
      if (fc.kind === "model" && fc.asOf !== s.lastUpdated) continue;
      const base = overlayPoints(s, "raw", from)[0]?.[1];
      if (effectiveTransform === "index" && !(base > 0)) continue;
      const scale = (v: number) =>
        effectiveTransform === "index"
          ? (v / base) * 100
          : displayAmount(v, s.unit, prefs.currency, fxActive ? fx : null).value;
      const color = colorOf(s.id);
      if (fc.kind === "model") {
        out.push({
          name: s.name,
          color,
          sourceLabel: "model P50",
          fan: fc.points.map((p) => [p[0], scale(p[1]), scale(p[2]), scale(p[3]), scale(p[4]), scale(p[5])]),
        });
      } else {
        // Period-average external forecasts are not a continuation of the latest daily spot.
        const last = s.points[s.points.length - 1];
        out.push({
          name: s.name,
          color,
          sourceLabel: `${fc.retained ? "retained " : ""}${fc.source.split(" (")[0]}`,
          note: `${s.name}: ${fc.source}${fc.sourceVintage ? `, source version ${fc.sourceVintage}` : ""}. ${fc.periodBasis ?? ""}`,
          external: fc.points
            .filter((p) => p[0] > observationEnd(s.id, last[0]))
            .map((p) => [p[0], scale(p[1])] as [string, number]),
        });
      }
    }
    return out;
    // colorOf is read through colorKey (slot assignments); including it would rebuild every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    enabled,
    projectionAllowed,
    forecasts,
    selectedSeries,
    analyticalMap,
    currentForecastKey,
    from,
    effectiveTransform,
    prefs.currency,
    fx,
    fxActive,
    colorKey,
  ]);
}

/** Overlay points in the display currency for raw monetary series (indicative NOK). */
export function useOverlayItems(
  selectedSeries: Series[],
  from: string,
  effectiveTransform: Transform,
  colorOf: (id: string) => string,
): OverlaySeries[] {
  const { snapshot, fxActive } = useSnapshot();
  const prefs = usePreferences();
  const fx = snapshot?.fx ?? null;
  const colorKey = selectedSeries.map((s) => colorOf(s.id)).join(",");
  return useMemo(() => {
    void colorKey;
    return selectedSeries.map((s) => ({
      series:
        effectiveTransform === "raw"
          ? { ...s, unit: displayAmount(1, s.unit, prefs.currency, fxActive ? fx : null).unit }
          : s,
      points: overlayPoints(s, effectiveTransform, from).map(([d, v]) => [
        d,
        effectiveTransform === "raw" ? displayAmount(v, s.unit, prefs.currency, fxActive ? fx : null).value : v,
      ]),
      color: colorOf(s.id),
    }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSeries, from, effectiveTransform, prefs.currency, fx, fxActive, colorKey]);
}
