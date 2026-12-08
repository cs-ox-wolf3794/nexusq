import { lazy, Suspense, useEffect, useMemo, useState, type CSSProperties } from "react";
import { t } from "../lib/i18n";
import { number, usePreferences } from "../lib/preferences";
import type { Series } from "../lib/data";
import { companyEligible, qualityCurrent } from "../lib/quality";
import { displayAmount } from "../lib/fx";
import { displayDate } from "../lib/research-ui";
import {
  MARKET_GROUPS,
  OIL_DRIVER,
  type AssetRow,
  STATE_MARKETS,
  assetRow,
  betaToOil,
  groupRows,
  windowRange,
} from "../lib/markets";
import { useSnapshot } from "../app/snapshot-context";
import { useWatchlist, toggleWatch } from "../app/watchlist";
import type { Navigate, UrlState } from "../app/useUrlState";

type Update = (patch: Partial<Omit<UrlState, "route">>) => void;
export const DEFAULT_GROUP = "energy";
import { Sheet, InfoButton } from "../ui/Sheet";
import { Button } from "../ui/Button";
import { FilterChips } from "../ui/FilterChips";
import { TabPanel, Tabs, type TabItem } from "../ui/Tabs";
import { Delta, HeroNumber, Sparkline, SeverityPill, TonePill } from "../ui/Figures";
import { Money } from "../components/Preferences";
import { Skeleton, SkeletonRows } from "../components/Skeleton";
import { QuotePanel } from "../components/DataStatus";
import { ResearchDisclosure } from "../components/WorkspaceUI";
import { AnalysisBoundary } from "../components/AnalysisBoundary";
import { BAND_META, RANGES, rangeStart, useMarketStates, useOverlayItems, useProjections } from "./market-data";

const OverlayChart = lazy(() => import("../components/OverlayChart").then((m) => ({ default: m.OverlayChart })));
const MarketStatePanel = lazy(() => import("../components/MarketState").then((m) => ({ default: m.MarketStatePanel })));
const EquityImpact = lazy(() => import("../components/EquityImpact").then((m) => ({ default: m.EquityImpact })));
const GdpImpact = lazy(() => import("../components/GdpImpact").then((m) => ({ default: m.GdpImpact })));

/** All markets, one group at a time (or all): a filter row keeps the list short.
 *  Energy benchmarks carry their market-state reading inline. */
export function MarketList({
  onOpen,
  group,
  onGroup,
}: {
  onOpen: (id: string) => void;
  group: string;
  onGroup: (id: string) => void;
}) {
  const { snapshot, seriesMap, now } = useSnapshot();
  const states = useMarketStates();
  const quality = snapshot?.quality ?? null;
  const groups = useMemo(
    () => groupRows([...seriesMap.values()].map((s) => assetRow(s, quality, now))),
    [seriesMap, quality, now],
  );
  const active = group === "all" || groups.some((g) => g.id === group) ? group : DEFAULT_GROUP;
  if (!snapshot) return <SkeletonRows rows={10} />;
  const shown = active === "all" ? groups : groups.filter((g) => g.id === active);
  const options = [
    ...MARKET_GROUPS.filter((g) => groups.some((x) => x.id === g.id)).map((g) => ({
      id: g.id,
      label: g.label,
      count: groups.find((x) => x.id === g.id)?.rows.length ?? 0,
    })),
    { id: "all", label: "All", count: groups.reduce((n, g) => n + g.rows.length, 0) },
  ];
  return (
    <>
      <div className="sticky-filters">
        <FilterChips
          label="Market group"
          options={options}
          selected={[active]}
          onChange={(next) => onGroup(next[0])}
          single
        />
      </div>
      <div className={`market-groups${shown.length === 1 ? " single" : ""}`}>
        {shown.map((g) => (
          <section key={g.id} aria-labelledby={`group-${g.id}`} className="market-group card-v3">
            <h2 id={`group-${g.id}`} className="group-title">
              {t(g.label)}
            </h2>
            <div className="market-head" aria-hidden="true">
              <span>{t("Market")}</span>
              <span>{t("Trend")}</span>
              <span>{t("1-year range")}</span>
              <span>{t("1 year")}</span>
              <span>{t("Last")}</span>
            </div>
            <ul className="market-rows">
              {g.rows.map((r) => {
                const state = states?.find((x) => x.id === r.id);
                return (
                  <li key={r.id}>
                    <button type="button" className="market-row pressable has-chevron" onClick={() => onOpen(r.id)}>
                      <span className="market-row-name">
                        <strong>{t(r.name)}</strong>
                        <small>
                          <span className="tag">{r.id}</span>
                          {state && (
                            <TonePill tone={BAND_META[state.band].tone} icon={BAND_META[state.band].icon}>
                              {t(BAND_META[state.band].label)} · {state.score}
                            </TonePill>
                          )}
                          {!r.eligible && (
                            <span className="row-flag" title={t(r.reason)}>
                              ⚠ {t("Review required")}
                            </span>
                          )}
                        </small>
                      </span>
                      <Sparkline values={r.spark} />
                      <YearRange year={r.year} />
                      <span className="market-row-yoy">
                        {r.year ? (
                          <>
                            <span className="sr-only">{t("1 year")} </span>
                            <Delta value={r.year.change} suffix={r.year.unit} digits={1} />
                          </>
                        ) : (
                          "—"
                        )}
                      </span>
                      <span className="market-row-value">
                        <span className="num">{r.last != null ? <Money value={r.last} unit={r.unit} /> : "—"}</span>
                        <Delta value={r.change} label={r.change == null ? "—" : undefined} />
                        {r.date && <small className="market-row-date">{displayDate(r.date)}</small>}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

const rangeDigits = (v: number) => (Math.abs(v) >= 100 ? 0 : 2);

/** One-year low–high track with the latest value marked (wide rows only). */
function YearRange({ year }: { year: AssetRow["year"] }) {
  if (!year) return <span className="market-row-range">—</span>;
  const lo = number(year.low, rangeDigits(year.low), rangeDigits(year.low));
  const hi = number(year.high, rangeDigits(year.high), rangeDigits(year.high));
  return (
    <span className="market-row-range">
      <span className="sr-only">
        {t("1-year range")} {lo}–{hi}, {t("latest at")} {Math.round(year.pos * 100)} %
      </span>
      <span className="range-track" aria-hidden="true">
        <span className="range-dot" style={{ "--pos": year.pos } as CSSProperties} />
      </span>
      <span className="range-ends" aria-hidden="true">
        <span>{lo}</span>
        <span>{hi}</span>
      </span>
    </span>
  );
}

function ExposureSection({ id }: { id: string }) {
  const { snapshot, analyticalMap, now, require } = useSnapshot();
  useEffect(() => {
    require("impact.json");
  }, [require]);
  const impact = snapshot?.impact;
  const quality = snapshot?.quality ?? null;
  return (
    <section className="sheet-section" aria-labelledby={`exposure-${id}`}>
      <h3 id={`exposure-${id}`}>{t("Exposure")}</h3>
      {impact === undefined ? (
        <SkeletonRows rows={6} />
      ) : impact === null ? (
        <p className="muted">{t("Impact data unavailable.")}</p>
      ) : (
        <AnalysisBoundary>
          <Suspense fallback={<SkeletonRows rows={6} />}>
            <div id="equity-impact" className="anchor-target">
              <h4>{t("Equity impact — Energy Beta board")}</h4>
              <EquityImpact
                companies={qualityCurrent(quality, now) ? impact.companies.filter((c) => companyEligible(c, now)) : []}
                seriesMap={analyticalMap}
                initialDriver={id}
              />
            </div>
            {id === OIL_DRIVER && (
              <div id="sovereign-impact" className="anchor-target">
                <h4>{t("Sovereign analysis — GDP–oil association")}</h4>
                {qualityCurrent(quality, now) ? (
                  <GdpImpact impact={impact} now={now} />
                ) : (
                  <p className="muted">
                    {t("GDP association estimates withheld until the quality assessment is renewed.")}
                  </p>
                )}
              </div>
            )}
          </Suspense>
        </AnalysisBoundary>
      )}
    </section>
  );
}

/** Asset sheet: price, range, P10–P90 projection, signals, conditions, β to oil and
 *  exposure for one market. Opened from any list, search or signal; URL-addressable. */
export function AssetSheet({
  id,
  onClose,
  onNavigate,
  replaceSelection,
  url,
  update,
  themeMode,
}: {
  id: string;
  onClose: () => void;
  onNavigate: Navigate;
  update: Update;
  replaceSelection: (ids: string[], patch?: Partial<Omit<UrlState, "route" | "selected">>) => void;
  url: UrlState;
  themeMode: string;
}) {
  const { snapshot, seriesMap, analyticalMap, signals, now, fxActive, cot } = useSnapshot();
  const prefs = usePreferences();
  const { items } = useWatchlist();
  const [rangeYears, setRangeYears] = useState<number | null>(1);
  const series = seriesMap.get(id);
  const from = rangeStart(rangeYears);
  const list = useMemo(() => (series ? [series] : []), [series]);
  const overlay = useOverlayItems(list, from, "raw", () => "--series-1");
  const projections = useProjections(list, from, "raw", true, () => "--series-1");
  const states = useMarketStates();
  const row = series ? assetRow(series, snapshot?.quality ?? null, now) : null;
  const range = series ? windowRange(series, from) : null;
  const beta = useMemo(
    () => (series && analyticalMap.has(series.id) ? betaToOil(series, analyticalMap.get(OIL_DRIVER)) : null),
    [series, analyticalMap],
  );
  const mine = (signals ?? []).filter((s) => s.seriesIds.includes(id));
  const state = states?.find((s) => s.id === id);
  const stateMap = useMemo(() => {
    const keep = [id, "DXY"].filter((x) => analyticalMap.has(x));
    return new Map<string, Series>(analyticalMap.has(id) ? keep.map((x) => [x, analyticalMap.get(x)!]) : []);
  }, [id, analyticalMap]);
  const watchKey = "series:" + id;
  const watching = items.includes(watchKey);
  const fx = snapshot?.fx ?? null;
  const display = (v: number) => displayAmount(v, series?.unit ?? "", prefs.currency, fxActive ? fx : null);
  const unit = series ? display(1).unit : "";

  const compareWith = () => {
    const ids = url.selected.includes(id) ? url.selected : [id, ...url.selected.filter((x) => x !== id)].slice(0, 6);
    replaceSelection(ids);
    onNavigate({ page: "markets", view: "compare" }, { s: ids.join(",") }, "overlay");
  };
  const tabItems: TabItem[] = [
    { id: "signals", label: "Signals", count: mine.length },
    ...(STATE_MARKETS[id] ? [{ id: "state", label: "Market state" }] : []),
    ...(beta ? [{ id: "beta", label: "β to Brent" }] : []),
    ...(STATE_MARKETS[id] ? [{ id: "exposure", label: "Exposure" }] : []),
  ];
  const tab = tabItems.some((x) => x.id === url.tab) ? url.tab : tabItems[0].id;
  const title = series ? t(series.name) : id;
  return (
    <Sheet
      open
      onClose={onClose}
      title={title}
      eyebrow={series ? `${id} · ${t(series.source)}` : id}
      className="asset-sheet"
      actions={
        series && (
          <Button
            variant={watching ? "secondary" : "ghost"}
            size="sm"
            icon={watching ? "check" : "star"}
            aria-pressed={watching}
            onClick={() => toggleWatch(watchKey)}
          >
            {t(watching ? "Watching" : "Watch")}
          </Button>
        )
      }
    >
      {!series || !row ? (
        <p className="muted">
          {snapshot ? t("This market is not in the current publication.") : t("Loading the verified market snapshot…")}
        </p>
      ) : (
        <>
          <div className="asset-price">
            <div className="asset-price-figure">
              {row.last != null ? (
                <HeroNumber value={display(row.last).value} format={(v) => number(v, 2, 2)} />
              ) : (
                <span className="hero-number">—</span>
              )}
              <span className="asset-unit">{t(unit)}</span>
            </div>
            <div className="asset-price-meta">
              <Delta value={row.change} label={row.change == null ? "No daily comparison" : "latest interval"} />
              <span>
                {t("Observed through")} {displayDate(row.date)}
              </span>
              {!row.eligible && (
                <TonePill tone="warning" icon="⚠">
                  {t("Excluded from analysis")}: {t(row.reason)}
                </TonePill>
              )}
            </div>
          </div>

          <div className="range-row">
            <div className="seg seg-pill" role="group" aria-label={t("Window")}>
              {RANGES.map((r) => (
                <button
                  key={r.label}
                  type="button"
                  aria-pressed={rangeYears === r.years}
                  className={rangeYears === r.years ? "active" : ""}
                  onClick={() => setRangeYears(r.years)}
                >
                  {t(r.label)}
                </button>
              ))}
            </div>
            {range && (
              <span className="range-text">
                {t("Range")}{" "}
                <span className="num">
                  {number(display(range.low).value, 2, 2)} – {number(display(range.high).value, 2, 2)}
                </span>{" "}
                {t(unit)}
              </span>
            )}
          </div>

          <AnalysisBoundary>
            <Suspense fallback={<Skeleton height={380} />}>
              <OverlayChart items={overlay} projections={projections} transform="raw" themeMode={themeMode} />
            </Suspense>
          </AnalysisBoundary>

          <Tabs
            idBase={`sheet-${id}`}
            label="Market details"
            items={tabItems}
            value={tab}
            onChange={(next) => update({ tab: next === tabItems[0].id ? "" : next })}
          />
          <TabPanel idBase={`sheet-${id}`} id="signals" active={tab === "signals"}>
            <section className="sheet-section" aria-labelledby={`signals-${id}`}>
              <h3 id={`signals-${id}`}>{t("Signals")}</h3>
              {signals === null ? (
                <SkeletonRows rows={2} />
              ) : mine.length ? (
                <ul className="sheet-signals">
                  {mine.map((s, i) => (
                    <li key={i}>
                      <SeverityPill severity={s.severity} />
                      <span>
                        <strong>{t(s.kind)}</strong> · {t(s.detail)}
                      </span>
                      <span className="num">{t(s.value)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">
                  {t(
                    row.eligible
                      ? "No active signal for this market."
                      : "Signals exclude inputs that fail quality checks.",
                  )}
                </p>
              )}
            </section>
          </TabPanel>
          {STATE_MARKETS[id] && (
            <TabPanel idBase={`sheet-${id}`} id="state" active={tab === "state"}>
              <section className="sheet-section" aria-labelledby={`state-${id}`}>
                <h3 id={`state-${id}`}>
                  {t("Market state")}
                  {state && (
                    <>
                      {" "}
                      <TonePill tone={BAND_META[state.band].tone} icon={BAND_META[state.band].icon}>
                        {t(BAND_META[state.band].label)} · {state.score}
                      </TonePill>
                    </>
                  )}
                </h3>
                <AnalysisBoundary>
                  <Suspense fallback={<SkeletonRows rows={4} />}>
                    <MarketStatePanel seriesMap={stateMap} cot={cot} />
                  </Suspense>
                </AnalysisBoundary>
              </section>
            </TabPanel>
          )}
          {beta && (
            <TabPanel idBase={`sheet-${id}`} id="beta" active={tab === "beta"}>
              <section className="sheet-section" aria-labelledby={`beta-${id}`}>
                <h3 id={`beta-${id}`}>
                  {t("β to Brent")}
                  <InfoButton title="About β to Brent">
                    <p>
                      {t(
                        "Slope of this market's daily log-returns on Brent's over the latest 90 matched observations, with an approximate 95% Newey-West interval. R² is the share of daily variance the fit explains. An association, not a causal effect or a hedge ratio guarantee.",
                      )}
                    </p>
                  </InfoButton>
                </h3>
                <dl className="beta-facts">
                  <div>
                    <dt>β</dt>
                    <dd className="num">{number(beta.current.beta, 2, 2)}</dd>
                  </div>
                  <div>
                    <dt>{t("95% interval")}</dt>
                    <dd className="num">
                      {number(beta.current.betaCI[0], 2, 2)} – {number(beta.current.betaCI[1], 2, 2)}
                    </dd>
                  </div>
                  <div>
                    <dt>R²</dt>
                    <dd className="num">{number(beta.current.r2, 2, 2)}</dd>
                  </div>
                  <div>
                    <dt>n</dt>
                    <dd className="num">{beta.current.n}</dd>
                  </div>
                </dl>
                <p className="muted">
                  {t("Through")} {displayDate(beta.current.asOf)}
                </p>
              </section>
            </TabPanel>
          )}
          {STATE_MARKETS[id] && (
            <TabPanel idBase={`sheet-${id}`} id="exposure" active={tab === "exposure"}>
              <ExposureSection id={id} />
            </TabPanel>
          )}

          <div className="sheet-footer-actions">
            <Button variant="primary" icon="compare" onClick={compareWith}>
              {t("Compare with…")}
            </Button>
          </div>
        </>
      )}
    </Sheet>
  );
}

export function MarketsOverview({
  onOpen,
  group,
  update,
}: {
  onOpen: (id: string) => void;
  group: string;
  update: Update;
}) {
  const { snapshot, now } = useSnapshot();
  return (
    <>
      <MarketList onOpen={onOpen} group={group} onGroup={(g) => update({ group: g === DEFAULT_GROUP ? "" : g })} />
      <ResearchDisclosure
        title="Intraday quotes"
        description="Delayed futures and ETF quotes, with observation times and provider delays"
      >
        <QuotePanel snapshot={snapshot} now={now} />
      </ResearchDisclosure>
    </>
  );
}
