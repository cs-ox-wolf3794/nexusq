import { lazy, useMemo, useState } from "react";
import { l as localize, t as tr } from "../lib/i18n";
import { TRANSFORM_LABELS, comparableTransform, isRateSeries, type Transform } from "../lib/transform";
import type { Series } from "../lib/data";
import { RANGES, rangeStart, useOverlayItems, useProjections } from "./market-data";
import { useSnapshot } from "../app/snapshot-context";
import { SLOT_VARS, type UrlState } from "../app/useUrlState";
import { SeriesPicker } from "../components/SeriesPicker";
import { Freshness } from "../components/Freshness";
import { GlossaryTip, HowToRead } from "../components/Guidance";
import { Skeleton } from "../components/Skeleton";
import { Button } from "../ui/Button";

const OverlayChart = lazy(() => import("../components/OverlayChart").then((m) => ({ default: m.OverlayChart })));
const CorrelationMatrix = lazy(() =>
  import("../components/CorrelationMatrix").then((m) => ({ default: m.CorrelationMatrix })),
);

// Curated entry points: each preset configures the whole overlay to answer one question.
interface Preset {
  key: string;
  label: string;
  ids: string[];
  t: Transform;
  w: number | null;
  p: boolean;
}
const PRESETS: Preset[] = [
  {
    key: "clean-energy",
    label: "Is clean energy an energy trade?",
    ids: ["ICLN", "HENRYHUB", "UST10Y"],
    t: "zscore",
    w: 3,
    p: false,
  },
  {
    key: "oil-fx",
    label: "How do oil and FX move together?",
    ids: ["BRENT", "EURUSD", "DXY"],
    t: "index",
    w: 3,
    p: false,
  },
  {
    key: "inflation",
    label: "How do commodities compare with inflation?",
    ids: ["BRENT", "WHEAT", "CPI"],
    t: "yoy",
    w: 10,
    p: false,
  },
  {
    key: "energy-beta",
    label: "Energy equities vs the market",
    ids: ["BRENT", "XLE", "SP500"],
    t: "index",
    w: 3,
    p: true,
  },
  {
    key: "gas-divergence",
    label: "Global gas divergence",
    ids: ["HENRYHUB", "EUGAS", "COAL"],
    t: "index",
    w: 5,
    p: true,
  },
];

export function Compare({
  url,
  slots,
  update,
  replaceSelection,
  toggleSeries,
  themeMode,
  onCopyLink,
}: {
  url: UrlState;
  slots: Map<string, string>;
  update: (patch: Partial<Omit<UrlState, "route">>) => void;
  replaceSelection: (ids: string[], patch?: Partial<Omit<UrlState, "route" | "selected">>) => void;
  toggleSeries: (id: string) => void;
  themeMode: string;
  onCopyLink: () => void;
}) {
  const { snapshot, seriesMap, analyticalMap } = useSnapshot();
  const [presetsOpen, setPresetsOpen] = useState(false);
  const catalog = snapshot?.catalog.series ?? [];
  const quality = snapshot?.quality ?? null;
  const { selected, transform, rangeYears, projectionOn } = url;
  const from = rangeStart(rangeYears); // a date string: memo deps compare it by value
  const selectedSeries = useMemo(
    () => selected.map((id) => seriesMap.get(id)).filter((s): s is Series => !!s),
    [selected, seriesMap],
  );
  const sameUnit = new Set(selectedSeries.map((s) => s.unit)).size <= 1;
  const effectiveTransform = comparableTransform(selectedSeries, transform);
  const containsRates = selectedSeries.some(isRateSeries);
  const colorOf = (id: string) => slots.get(id) ?? SLOT_VARS[0];
  const overlayItems = useOverlayItems(selectedSeries, from, effectiveTransform, colorOf);
  const projectionAllowed = effectiveTransform === "raw" || effectiveTransform === "index";
  const projections = useProjections(selectedSeries, from, effectiveTransform, projectionOn, colorOf);
  const applyPreset = (p: Preset) => {
    replaceSelection(p.ids, { transform: p.t, rangeYears: p.w, projectionOn: p.p });
    setPresetsOpen(false);
  };
  const presetActive = (p: Preset) =>
    p.ids.length === selected.length &&
    p.ids.every((id) => selected.includes(id)) &&
    transform === p.t &&
    rangeYears === p.w &&
    projectionOn === p.p;
  const oldest = selectedSeries.length
    ? selectedSeries.reduce((m, s) => (s.lastUpdated < m ? s.lastUpdated : m), "9999")
    : null;

  return (
    <>
      <div className="preset-block">
        <button className="preset-toggle" onClick={() => setPresetsOpen((o) => !o)} aria-expanded={presetsOpen}>
          {tr("Start from a question ")}
          {presetsOpen ? "▴" : "▾"}
        </button>
        <div className={`preset-row${presetsOpen ? " open" : ""}`}>
          <span className="control-label">{tr("Start from a question")}</span>
          {PRESETS.map((p) => (
            <button
              key={p.key}
              className={`chip${presetActive(p) ? " on" : ""}`}
              aria-pressed={presetActive(p)}
              onClick={() => applyPreset(p)}
              title={tr(`Loads ${p.ids.join(" + ")} (${p.w ?? "all"}y)`)}
            >
              {tr(p.label)}
            </button>
          ))}
        </div>
      </div>

      <section id="overlay" className="card anchor-target">
        <div className="card-head">
          <h2>{tr("Cross-asset overlay")}</h2>
          <span className="head-actions">
            <Button
              variant="ghost"
              size="sm"
              icon="link"
              onClick={onCopyLink}
              title={tr("Copy a link that reproduces exactly this view")}
            >
              {tr("Copy link")}
            </Button>
            <Freshness
              date={oldest}
              prefix="selection through"
              title={tr(selectedSeries.map((s) => `${s.name}: ${s.lastUpdated}`).join("\n"))}
            />
          </span>
        </div>
        <p className="sub">
          {tr("Compare energy fundamentals, commodities, equities and macro on one comparable axis.")}
        </p>
        <HowToRead>
          {tr("Projections are directional uncertainty envelopes, not point calls. A shaded ")}
          <GlossaryTip
            term="P10-P90"
            definition="Expected range where the model places outcomes between the 10th and 90th percentile at each horizon."
          />
          {tr(" band means higher uncertainty; dashed lines mark the projected median or external forecast path.")}
        </HowToRead>
        <div className="controls">
          <div className="control-group">
            <span className="control-label">{tr("Scale")}</span>
            <div className="seg" role="group" aria-label={tr("Scale")}>
              {(Object.keys(TRANSFORM_LABELS) as Transform[]).map((t) => (
                <button
                  key={t}
                  aria-pressed={effectiveTransform === t}
                  className={effectiveTransform === t ? "active" : ""}
                  disabled={(t === "raw" && !sameUnit) || (containsRates && (t === "index" || t === "yoy"))}
                  title={tr(
                    containsRates && (t === "index" || t === "yoy")
                      ? "Rates and GDP growth use raw percentage units or z-scores, not percentage growth of a rate"
                      : t === "raw" && !sameUnit
                        ? "Raw values need identical units across selected series"
                        : undefined,
                  )}
                  onClick={() => update({ transform: t })}
                >
                  {localize(TRANSFORM_LABELS[t])}
                </button>
              ))}
            </div>
          </div>
          <div className="control-group">
            <span className="control-label">{tr("Projection")}</span>
            <div className="seg" role="group" aria-label={tr("Projection")}>
              {[true, false].map((on) => (
                <button
                  key={String(on)}
                  aria-pressed={projectionOn === on && projectionAllowed}
                  className={projectionOn === on && projectionAllowed ? "active" : ""}
                  disabled={!projectionAllowed}
                  title={tr(!projectionAllowed ? "Projections show on raw or indexed scales only" : undefined)}
                  onClick={() => update({ projectionOn: on })}
                >
                  {tr(on ? "On" : "Off")}
                </button>
              ))}
            </div>
          </div>
          <div className="control-group">
            <span className="control-label">{tr("Window")}</span>
            <div className="seg" role="group" aria-label={tr("Window")}>
              {RANGES.map((r) => (
                <button
                  key={r.label}
                  aria-pressed={rangeYears === r.years}
                  className={rangeYears === r.years ? "active" : ""}
                  onClick={() => update({ rangeYears: r.years })}
                >
                  {tr(r.label)}
                </button>
              ))}
            </div>
          </div>
        </div>
        <SeriesPicker catalog={catalog} selected={selected} colors={slots} quality={quality} onToggle={toggleSeries} />
        {seriesMap.size ? (
          <OverlayChart
            items={overlayItems}
            projections={projections}
            transform={effectiveTransform}
            themeMode={themeMode}
          />
        ) : (
          <Skeleton height={430} />
        )}
      </section>

      <section id="correlations" className="card anchor-target">
        <div className="card-head">
          <h2>{tr("Correlation structure")}</h2>
          <Freshness date={oldest} prefix="selection through" />
        </div>
        <p className="sub">
          {tr(
            "Pearson ρ on matched observation intervals. Mixed daily/monthly frequencies are withheld; no forward-filled returns.",
          )}{" "}
          <a className="cta-link" href="#signals">
            {tr("Regime shifts appear as signals ↗")}
          </a>
        </p>
        {seriesMap.size ? (
          <CorrelationMatrix
            list={selectedSeries.filter((s) => analyticalMap.has(s.id))}
            from={from}
            themeMode={themeMode}
          />
        ) : (
          <Skeleton height={300} />
        )}
      </section>
    </>
  );
}
