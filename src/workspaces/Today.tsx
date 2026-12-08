import { lazy, Suspense, useMemo } from "react";
import { t } from "../lib/i18n";
import { locale, number } from "../lib/preferences";
import { assetRow } from "../lib/markets";
import { BAND_META, useMarketStates } from "./market-data";
import { displayDate } from "../lib/research-ui";
import { companyName } from "../lib/display-names";
import { companyStatus, nexsiStatus } from "../lib/nexsi-quality";
import { watchRow } from "../lib/nexsum";
import { familyTrust, TRUST_META } from "../lib/trust";
import type { Signal } from "../lib/signals";
import { useSnapshot } from "../app/snapshot-context";
import { useWatchlist } from "../app/watchlist";
import type { Navigate } from "../app/useUrlState";
import { PageHeader } from "../app/Shell";
import { Button } from "../ui/Button";
import { Icon } from "../ui/Icon";
import { InfoButton } from "../ui/Sheet";
import { Delta, HeroNumber, SeverityPill, Sparkline, Tag, TonePill } from "../ui/Figures";
import { Money } from "../components/Preferences";
import { CompanyPrice } from "../components/CompanyPrice";
import { Skeleton, SkeletonRows } from "../components/Skeleton";

// The insights feed renders only once data has loaded and sits below the fold: load it
// separately, behind its own boundary, so it never suspends the rest of Today.
const NexSum = lazy(() => import("../components/NexSum").then((m) => ({ default: m.NexSum })));
const feedFallback = <SkeletonRows rows={4} />;

/** Hero: where each energy benchmark sits in its own history (descriptive composite). */
function MarketTemperature({ onOpen }: { onOpen: (id: string) => void }) {
  const states = useMarketStates();
  return (
    <section className="hero card-v3 glow" aria-labelledby="temperature-title">
      <div className="hero-head">
        <h2 id="temperature-title">{t("Market temperature")}</h2>
        <InfoButton title="About market temperature">
          <p>
            {t(
              "Each score averages where trend, volatility, the dollar and futures positioning sit inside their own ~3-year history (0–100). Higher means conditions historically supportive of the market; below 35 reads as headwinds, above 65 as constructive.",
            )}
          </p>
          <p>
            <strong>{t("A description of conditions, not a forecast or trading signal.")}</strong>{" "}
            {t(
              "The weighting is an unvalidated heuristic. Brent positioning uses the thin NYMEX Last Day contract as a proxy.",
            )}
          </p>
        </InfoButton>
      </div>
      {states === null ? (
        // Placeholders reserve the loaded size (tiles + date line) so nothing below shifts.
        <>
          <div className="temp-grid">
            <Skeleton className="temp-skeleton" />
            <Skeleton className="temp-skeleton" />
            <Skeleton className="temp-skeleton" />
          </div>
          <p className="temp-asof" aria-hidden="true">
            &nbsp;
          </p>
        </>
      ) : !states.length ? (
        <p className="muted">{t("Market state needs daily price history that passes quality checks.")}</p>
      ) : (
        <div className="temp-grid">
          {states.map((s) => {
            const band = BAND_META[s.band];
            return (
              <button
                type="button"
                key={s.id}
                className="temp-tile pressable has-chevron glow"
                onClick={() => onOpen(s.id)}
                aria-label={`${t(s.name)}: ${s.score} ${t("of 100")}, ${t(band.label)}`}
              >
                <span className="temp-name">{t(s.name)}</span>
                <span className="temp-score">
                  <HeroNumber value={s.score} format={(v) => number(Math.round(v), 0)} />
                  <small>/100</small>
                </span>
                <TonePill tone={band.tone} icon={band.icon}>
                  {t(band.label)}
                </TonePill>
              </button>
            );
          })}
        </div>
      )}
      {states && states.length > 0 && (
        <p className="temp-asof">
          {t("Inputs through")} {displayDate(states.map((x) => x.asOf).sort()[0])}
          {new Set(states.map((x) => x.asOf)).size > 1 && ` · ${t("dates differ by market")}`}
        </p>
      )}
    </section>
  );
}

/** "Your markets": the watchlist as a swipeable row of cards (inner scroll only). */
function YourMarkets({ onNavigate }: { onNavigate: Navigate }) {
  const { snapshot, now } = useSnapshot();
  const { items } = useWatchlist();
  if (!snapshot)
    return (
      <section aria-busy="true">
        <div className="section-head">
          <h2 className="section-title">{t("Your markets")}</h2>
          <span className="btn btn-sm" aria-hidden="true" />
        </div>
        <div className="carousel">
          <Skeleton className="carousel-card carousel-skeleton" />
          <Skeleton className="carousel-card carousel-skeleton" />
          <Skeleton className="carousel-card carousel-skeleton" />
        </div>
      </section>
    );
  const nexsiIssue = snapshot.nexsi ? nexsiStatus(snapshot.nexsi, now) : "unpublished";
  return (
    <section aria-labelledby="your-markets">
      <div className="section-head">
        <h2 id="your-markets" className="section-title">
          {t("Your markets")}
        </h2>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onNavigate({ page: "me", view: "overview" }, {}, "nexsum-watchlist")}
        >
          {t("Edit")}
        </Button>
      </div>
      <ul className="carousel" aria-label={t("Watchlist")}>
        {items.map((key) => {
          const row = watchRow(key, snapshot, now);
          if (row.company) {
            const company = snapshot.nexsi?.companies.find((c) => c.symbol === row.symbol);
            const ret =
              company && !nexsiIssue && !companyStatus(company, now) ? (company.observedReturns[1] ?? null) : null;
            return (
              <li key={key}>
                <button
                  type="button"
                  className="carousel-card pressable has-chevron glow"
                  onClick={() => onNavigate(row.route, row.extra)}
                >
                  <span className="card-kicker">{row.symbol}</span>
                  <span className="card-name">{companyName(row.symbol, company?.name ?? row.label)}</span>
                  <CompanyPrice company={row.company} quote={row.quote} now={now} compact />
                  <Delta value={ret} label={ret == null ? "No completed-session return" : undefined} />
                  <span className="card-date">
                    {t("Session through")} {displayDate(row.date)}
                  </span>
                </button>
              </li>
            );
          }
          const series = snapshot.seriesMap.get(row.symbol);
          const asset = series ? assetRow(series, snapshot.quality, now) : null;
          return (
            <li key={key}>
              <button
                type="button"
                className="carousel-card pressable has-chevron glow"
                onClick={() => onNavigate(row.route, row.extra)}
              >
                <span className="card-kicker">
                  {row.symbol}
                  {asset && !asset.eligible && (
                    <span className="card-flag" title={t(asset.reason)}>
                      {" "}
                      ⚠ {t("Review")}
                    </span>
                  )}
                </span>
                <span className="card-name">{t(row.label)}</span>
                <span className="card-value">
                  {row.amount != null ? <Money value={row.amount} unit={row.unit} /> : t(row.value)}
                </span>
                <Delta
                  value={asset?.change ?? null}
                  label={asset?.change == null ? "No daily comparison" : undefined}
                />
                {asset && <Sparkline values={asset.spark} width={120} height={26} />}
                <span className="card-date">
                  {t("Observed through")} {displayDate(row.date)}
                </span>
              </button>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            className="carousel-card carousel-add pressable"
            onClick={() => onNavigate({ page: "me", view: "overview" }, {}, "nexsum-watchlist")}
          >
            <Icon name="plus" size={22} />
            <span>{t("Add markets or companies")}</span>
          </button>
        </li>
      </ul>
    </section>
  );
}

export function SignalCard({ signal, onNavigate }: { signal: Signal; onNavigate: Navigate }) {
  const { backtest } = useSnapshot();
  const trust = familyTrust(backtest, signal.kind),
    meta = TRUST_META[trust.level];
  const open = () =>
    signal.seriesIds.length === 1
      ? onNavigate({ page: "markets", view: "overview", asset: signal.seriesIds[0] })
      : onNavigate({ page: "markets", view: "compare" }, { s: signal.seriesIds.join(","), t: "index" }, "overlay");
  return (
    <article className="signal-card card-v3 glow">
      <div className="signal-card-top">
        <SeverityPill severity={signal.severity} />
        <Tag>{t(signal.kind)}</Tag>
      </div>
      <h3>{t(signal.subject)}</h3>
      <p>{t(signal.detail)}</p>
      <div className="signal-card-foot">
        <span className="signal-value num">{t(signal.value)}</span>
        <span className="signal-asof">
          {t("Inputs through")} {displayDate(signal.asOf)}
        </span>
      </div>
      <div className="signal-card-foot">
        <button
          type="button"
          className="trust-link"
          onClick={() => onNavigate({ page: "alerts", view: "validation" })}
          title={t(trust.detail)}
        >
          <TonePill tone={meta.tone} icon={meta.icon} variant="outline">
            {t(trust.label)}
          </TonePill>
        </button>
        <Button variant="ghost" size="sm" iconAfter="chevron" onClick={open}>
          {t(signal.seriesIds.length === 1 ? "Open market" : "Compare")}
        </Button>
      </div>
    </article>
  );
}

/** Alerts inbox row: one line (severity, subject, family, value) that expands to the
 *  detail, observation date, track record and actions. Long inboxes stay scannable. */
export function SignalRow({ signal, onNavigate }: { signal: Signal; onNavigate: Navigate }) {
  const { backtest } = useSnapshot();
  const trust = familyTrust(backtest, signal.kind),
    meta = TRUST_META[trust.level];
  const open = () =>
    signal.seriesIds.length === 1
      ? onNavigate({ page: "markets", view: "overview", asset: signal.seriesIds[0] })
      : onNavigate({ page: "markets", view: "compare" }, { s: signal.seriesIds.join(","), t: "index" }, "overlay");
  return (
    <details className="signal-row">
      <summary>
        <SeverityPill severity={signal.severity} />
        <span className="signal-row-main">
          <strong>{t(signal.subject)}</strong>
          <Tag>{t(signal.kind)}</Tag>
        </span>
        <span className="signal-row-value num">{t(signal.value)}</span>
      </summary>
      <div className="signal-row-body">
        <p>{t(signal.detail)}</p>
        <div className="signal-card-foot">
          <span className="signal-asof">
            {t("Inputs through")} {displayDate(signal.asOf)}
          </span>
          <button
            type="button"
            className="trust-link"
            onClick={() => onNavigate({ page: "alerts", view: "validation" })}
            title={t(trust.detail)}
          >
            <TonePill tone={meta.tone} icon={meta.icon} variant="outline">
              {t(trust.label)}
            </TonePill>
          </button>
          <Button variant="ghost" size="sm" iconAfter="chevron" onClick={open}>
            {t(signal.seriesIds.length === 1 ? "Open market" : "Compare")}
          </Button>
        </div>
      </div>
    </details>
  );
}

function TopSignals({ onNavigate }: { onNavigate: Navigate }) {
  const { signals } = useSnapshot();
  const top = useMemo(
    () =>
      (signals ?? [])
        .filter((s) => s.severity !== "info")
        .sort((a, b) => b.score - a.score || a.subject.localeCompare(b.subject))
        .slice(0, 3),
    [signals],
  );
  return (
    <section aria-labelledby="top-signals">
      <div className="section-head">
        <h2 id="top-signals" className="section-title">
          {t("Top signals")}
        </h2>
        <Button
          variant="ghost"
          size="sm"
          iconAfter="chevron"
          onClick={() => onNavigate({ page: "alerts", view: "inbox" })}
        >
          {t("All alerts")}
        </Button>
      </div>
      {signals === null ? (
        <Skeleton className="signals-skeleton" />
      ) : top.length ? (
        <div className="signal-grid signal-scroll">
          {top.map((s, i) => (
            <SignalCard key={`${s.kind}-${s.subject}-${i}`} signal={s} onNavigate={onNavigate} />
          ))}
        </div>
      ) : (
        <p className="muted card-v3 empty-card">{t("No watch-level signals among inputs that pass quality checks.")}</p>
      )}
    </section>
  );
}

/** The top bar already names the screen "Today"; the heading carries the date instead. */
const todayHeading = (now: number) =>
  new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(now);

export function Today({ onNavigate, onSearch }: { onNavigate: Navigate; onSearch: () => void }) {
  const { snapshot, now, signals } = useSnapshot();
  const { items } = useWatchlist();
  return (
    <div className="workspace today">
      <PageHeader
        title={
          <>
            <span className="sr-only">{t("Today")}, </span>
            {todayHeading(now)}
          </>
        }
        description={t("Conditions, your markets and what deserves attention.")}
      />
      <MarketTemperature onOpen={(id) => onNavigate({ page: "markets", view: "overview", asset: id })} />
      <YourMarkets onNavigate={onNavigate} />
      <TopSignals onNavigate={onNavigate} />
      {snapshot ? (
        <Suspense fallback={feedFallback}>
          <NexSum
            snapshot={snapshot}
            now={now}
            signals={signals ?? []}
            watchlist={items}
            onNavigate={onNavigate}
            onSearch={onSearch}
          />
        </Suspense>
      ) : (
        <p role="status" className="muted">
          {t("Loading the verified market snapshot…")}
        </p>
      )}
    </div>
  );
}
