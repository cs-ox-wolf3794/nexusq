import { lazy, useMemo } from "react";
import { t } from "../lib/i18n";
import { SEVERITY_META, type Severity, type Signal } from "../lib/signals";
import { familyTrust, TRUST_META } from "../lib/trust";
import { useSnapshot } from "../app/snapshot-context";
import type { Navigate } from "../app/useUrlState";
import { TonePill } from "../ui/Figures";
import { Button } from "../ui/Button";
import { FilterChips } from "../ui/FilterChips";
import { InfoButton } from "../ui/Sheet";
import { SkeletonRows } from "../components/Skeleton";
import { Freshness } from "../components/Freshness";
import { SignalRow } from "./Today";
import { SIGNAL_FAMILIES, familySlug } from "./market-data";

const ValidationPanel = lazy(() =>
  import("../components/ValidationPanel").then((m) => ({ default: m.ValidationPanel })),
);

const SEVERITY_ORDER: Severity[] = ["extreme", "elevated", "watch", "info"];
const SEVERITY_HEADINGS: Record<Severity, string> = {
  extreme: "Extreme",
  elevated: "Elevated",
  watch: "Watch",
  info: "For information",
};

/** Track records: one compact badge per signal family (family + outlined verdict), each
 *  opening the full backtest. The explanation sits behind ⓘ instead of under every badge. */
export function TrustBadges({ onNavigate }: { onNavigate: Navigate }) {
  const { backtest } = useSnapshot();
  return (
    <div className="trust-row">
      <span className="trust-row-label">
        {t("Track records")}
        <InfoButton title="About track records">
          <p>
            {t(
              "Each badge summarizes the published event-study backtest for that signal family: whether what the signal describes happened afterwards more often than the baseline, with sample size. Nulls are published alongside positives. Open a badge for the full validation.",
            )}
          </p>
        </InfoButton>
      </span>
      <ul className="trust-badges" aria-label={t("Signal family track records")}>
        {SIGNAL_FAMILIES.map((family) => {
          const b = familyTrust(backtest, family),
            meta = TRUST_META[b.level];
          return (
            <li key={family}>
              <button
                type="button"
                className="trust-badge pressable glow"
                title={t(b.detail)}
                onClick={() => onNavigate({ page: "alerts", view: "validation" })}
              >
                <span className="trust-family">{t(family)}</span>
                <TonePill tone={meta.tone} icon={meta.icon} variant="outline">
                  {t(b.label)}
                </TonePill>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AlertsInbox({
  onNavigate,
  filter,
  onFilter,
}: {
  onNavigate: Navigate;
  filter: string[];
  onFilter: (next: string[]) => void;
}) {
  const { signals } = useSnapshot();
  const severities = filter.filter((f) => (SEVERITY_ORDER as string[]).includes(f));
  const families = filter.filter((f) => SIGNAL_FAMILIES.some((x) => familySlug(x) === f));
  const all = signals ?? [];
  const matches = (s: Signal, useSeverity: boolean, useFamily: boolean) =>
    (!useSeverity || !severities.length || severities.includes(s.severity)) &&
    (!useFamily || !families.length || families.includes(familySlug(s.kind)));
  const groups = useMemo(
    () =>
      SEVERITY_ORDER.map((severity) => ({
        severity,
        items: all.filter((s) => s.severity === severity && matches(s, true, true)).sort((a, b) => b.score - a.score),
      })).filter((g) => g.items.length),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [signals, filter.join(",")],
  );
  const severityOptions = SEVERITY_ORDER.map((sev) => ({
    id: sev,
    label: SEVERITY_META[sev].label,
    icon: <span aria-hidden="true">{SEVERITY_META[sev].icon}</span>,
    count: all.filter((s) => s.severity === sev && matches(s, false, true)).length,
  }));
  const familyOptions = SIGNAL_FAMILIES.map((f) => ({
    id: familySlug(f),
    label: f,
    count: all.filter((s) => s.kind === f && matches(s, true, false)).length,
  }));
  const shown = groups.reduce((n, g) => n + g.items.length, 0);
  return (
    <>
      <TrustBadges onNavigate={onNavigate} />
      <div className="sticky-filters alert-filters">
        <FilterChips
          label="Severity"
          options={severityOptions}
          selected={severities}
          onChange={(next) => onFilter([...next, ...families])}
          clearLabel="All"
        />
        <FilterChips
          label="Signal family"
          options={familyOptions}
          selected={families}
          onChange={(next) => onFilter([...severities, ...next])}
        />
      </div>
      <div id="signals" className="anchor-target">
        {signals === null ? (
          <SkeletonRows rows={6} />
        ) : !all.length ? (
          <p className="muted card-v3 empty-card">
            {t("No active signals among the inputs currently eligible for analysis.")}
          </p>
        ) : !shown ? (
          <p className="muted card-v3 empty-card">
            {t("No signals match these filters.")}{" "}
            <Button variant="ghost" size="sm" onClick={() => onFilter([])}>
              {t("Clear filters")}
            </Button>
          </p>
        ) : (
          groups.map((g) => (
            <section key={g.severity} aria-labelledby={`sev-${g.severity}`} className="alert-group">
              <h2 id={`sev-${g.severity}`} className="section-title">
                {t(SEVERITY_HEADINGS[g.severity])} <span className="count">{g.items.length}</span>
              </h2>
              <div className="signal-rows card-v3">
                {g.items.map((s, i) => (
                  <SignalRow key={`${s.kind}-${s.subject}-${i}`} signal={s} onNavigate={onNavigate} />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </>
  );
}

export function TrackRecord() {
  const { backtest } = useSnapshot();
  return (
    <section id="validation" className="card anchor-target">
      <div className="card-head">
        <h2>{t("Signal validation — event-study backtest")}</h2>
        {backtest && <Freshness date={backtest.generated} prefix="computed" cadence="monthly" />}
      </div>
      <p className="sub">
        {t(
          "Did what each signal describes actually happen afterwards? The production engine replayed over history, with publication lag imposed and firings collapsed to episodes — nulls published alongside positives.",
        )}
      </p>
      {backtest ? (
        <ValidationPanel bt={backtest} />
      ) : backtest === undefined ? (
        <SkeletonRows rows={7} />
      ) : (
        <p className="sub">
          {t(
            "Current-methodology backtest results unavailable. Earlier results are not presented as validation of a changed engine.",
          )}
        </p>
      )}
    </section>
  );
}
