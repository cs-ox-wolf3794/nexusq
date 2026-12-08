import { lazy, useContext } from "react";
import { t } from "../lib/i18n";
import { preferences, setPreferences, usePreferences, number, type Currency, type Language } from "../lib/preferences";
import { displayDate, displayInstant, elapsedLabel, type ActivityRecord } from "../lib/research-ui";
import type { SavedView } from "../lib/workspace";
import { validFx } from "../lib/fx";
import { FxContext } from "../lib/money";
import { useSnapshot } from "../app/snapshot-context";
import type { Navigate } from "../app/useUrlState";
import { refreshedAt } from "../app/refreshed";
import type { ThemeMode } from "../components/useTheme";
import { Icon } from "../ui/Icon";
import { InfoButton } from "../ui/Sheet";
import { ResearchAlert, SessionClock, StatusMark } from "../components/ResearchChrome";
import { WatchlistEditor } from "../components/WatchlistEditor";
import { DataStatus } from "../components/DataStatus";
import { SkeletonRows } from "../components/Skeleton";

const Methodology = lazy(() => import("../components/Methodology").then((m) => ({ default: m.Methodology })));

type Density = "compact" | "comfortable";

function Settings({
  theme,
  onTheme,
  density,
  onDensity,
  onNotice,
}: {
  theme: ThemeMode;
  onTheme: (mode: ThemeMode) => void;
  density: Density;
  onDensity: (d: Density) => void;
  onNotice: (title: string, detail: string, tone?: "warning") => void;
}) {
  const p = usePreferences();
  const { fx, now } = useContext(FxContext);
  const update = (patch: Partial<typeof p>) => {
    if (!setPreferences({ ...preferences(), ...patch }))
      onNotice("Preference applies to this session", "Browser storage is unavailable.", "warning");
  };
  return (
    <section className="card-v3 settings" aria-labelledby="settings-title">
      <div className="section-head">
        <h2 id="settings-title" className="section-title">
          {t("Settings")}
        </h2>
        <InfoButton title="Currency conversion basis">
          <p>
            {t(
              "NOK amounts use a dated Norges Bank reference rate. It is indicative, not a live or tradable exchange rate. Historical monetary charts use this same fixed rate, so their shape is unchanged.",
            )}
          </p>
          {validFx(fx, now) ? (
            <p>
              1 USD = {number(fx.nokPerUsd, 4, 4)} NOK · {displayDate(fx.observedAt)} · {t("Retrieved")}:{" "}
              {displayInstant(fx.retrievedAt)} ·{" "}
              <a href={fx.sourceUrl} target="_blank" rel="noreferrer">
                Norges Bank ↗
              </a>
            </p>
          ) : (
            <p>{t("NOK conversion is currently unavailable; USD values are retained.")}</p>
          )}
          <p>
            {t(
              "Returns and model attribution remain based on the original source currencies. Original disclosures, source titles and quoted company statements retain their language and reported currency.",
            )}
          </p>
        </InfoButton>
      </div>
      <div className="settings-grid">
        <label>
          {t("Language")}
          <select value={p.language} onChange={(e) => update({ language: e.target.value as Language })}>
            <option value="en-US" lang="en-US">
              English (US)
            </option>
            <option value="nb-NO" lang="nb-NO">
              Norsk (bokmål)
            </option>
          </select>
        </label>
        <label>
          {t("Display currency")}
          <select value={p.currency} onChange={(e) => update({ currency: e.target.value as Currency })}>
            <option value="USD">USD — {t("US dollar")}</option>
            <option value="NOK">NOK — {t("Norwegian krone")}</option>
          </select>
        </label>
        <label>
          {t("Theme")}
          <select value={theme} onChange={(e) => onTheme(e.target.value as ThemeMode)}>
            <option value="dark">{t("Dark")}</option>
            <option value="light">{t("Light")}</option>
          </select>
        </label>
        <label>
          {t("Display density")}
          <select value={density} onChange={(e) => onDensity(e.target.value as Density)}>
            <option value="compact">{t("Compact")}</option>
            <option value="comfortable">{t("Comfortable")}</option>
          </select>
        </label>
      </div>
      <p className="muted">
        {t(
          "Saved on this browser. Language and currency are independent; your investigations and scenario inputs stay in place.",
        )}
      </p>
    </section>
  );
}

function SavedViews({
  saved,
  onOpen,
  onRemove,
}: {
  saved: SavedView[];
  onOpen: (hash: string) => void;
  onRemove: (hash: string) => void;
}) {
  return (
    <section className="card-v3" aria-labelledby="saved-title">
      <div className="section-head">
        <h2 id="saved-title" className="section-title">
          {t("Saved views")}
        </h2>
        <span className="count">{saved.length}/12</span>
      </div>
      {saved.length ? (
        <ul className="saved-list">
          {saved.map((s) => (
            <li key={s.hash}>
              <button type="button" className="saved-open pressable" onClick={() => onOpen(s.hash)}>
                <strong>{t(s.title)}</strong>
                <small>
                  {t("Saved")} {displayDate(s.savedAt)} · {t("opens with the latest verified data")}
                </small>
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm btn-icon"
                onClick={() => onRemove(s.hash)}
                aria-label={t(`Remove saved view ${s.title}`)}
              >
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted">
          {t("Use “Save view” on any screen to return to its market, company and settings here.")}
        </p>
      )}
    </section>
  );
}

export function MeProfile({
  onNavigate,
  saved,
  onOpenSaved,
  onRemoveSaved,
  theme,
  onTheme,
  density,
  onDensity,
  onNotice,
}: {
  onNavigate: Navigate;
  saved: SavedView[];
  onOpenSaved: (hash: string) => void;
  onRemoveSaved: (hash: string) => void;
  theme: ThemeMode;
  onTheme: (mode: ThemeMode) => void;
  density: Density;
  onDensity: (d: Density) => void;
  onNotice: (title: string, detail: string, tone?: "warning") => void;
}) {
  const { snapshot, now } = useSnapshot();
  return (
    <div className="me-grid">
      <div>
        {snapshot ? (
          <WatchlistEditor snapshot={snapshot} now={now} onNavigate={onNavigate} />
        ) : (
          <SkeletonRows rows={6} />
        )}
      </div>
      <div className="me-side">
        <Settings theme={theme} onTheme={onTheme} density={density} onDensity={onDensity} onNotice={onNotice} />
        <SavedViews saved={saved} onOpen={onOpenSaved} onRemove={onRemoveSaved} />
      </div>
    </div>
  );
}

export function MeStatus({ activity, onNavigate }: { activity: ActivityRecord[]; onNavigate: Navigate }) {
  const { snapshot, exceptions, now, loadError } = useSnapshot();
  const refreshed = refreshedAt(snapshot);
  return (
    <>
      <section className="card-v3 status-summary" aria-labelledby="status-title" id="data-status">
        <div className="section-head">
          <h2 id="status-title" className="section-title">
            {t("Data health")}
          </h2>
          <SessionClock now={now} />
        </div>
        <dl className="stamp-row">
          <div>
            <dt>{t("Refreshed")}</dt>
            <dd>
              {refreshed ? `${displayInstant(refreshed)} · ${t(elapsedLabel(refreshed, now))}` : t("Not recorded")}
            </dd>
          </div>
          <div>
            <dt>{t("Analytical data through")}</dt>
            <dd>{t("Shown on each market and card — observation dates differ by source")}</dd>
          </div>
        </dl>
        {!snapshot && !loadError ? (
          <p className="muted" role="status">
            {t("Checking the publication. Data status is not yet available.")}
          </p>
        ) : exceptions.length ? (
          exceptions.map((item) => (
            <ResearchAlert
              key={item.id}
              tone={item.tone}
              title={t(item.title)}
              action="Inspect"
              onAction={() =>
                onNavigate(item.nexsi ? { page: "companies", view: "evidence" } : { page: "me", view: "methods" })
              }
            >
              {t(item.detail)}
            </ResearchAlert>
          ))
        ) : (
          <p className="quiet-status">
            <StatusMark tone="info" />{" "}
            {t(
              "No active operational exceptions. This does not certify provider accuracy or complete company-news coverage.",
            )}
          </p>
        )}
      </section>
      <DataStatus snapshot={snapshot} now={now} error={loadError} />
      <section className="card-v3" aria-labelledby="activity-title">
        <div className="section-head">
          <h2 id="activity-title" className="section-title">
            {t("Activity history")}
          </h2>
          <small className="muted">{t("This browser · latest 40")}</small>
        </div>
        <p className="muted">
          {t(
            "Application actions and publication checks, separate from market-event time. History is saved locally where browser storage is available.",
          )}
        </p>
        {activity.length ? (
          <ol className="activity-list">
            {activity.map((item) => (
              <li key={item.id}>
                <StatusMark tone={item.tone} />
                <div>
                  <strong>{t(item.title)}</strong>
                  <p>{t(item.detail)}</p>
                  <time dateTime={item.at}>
                    {displayInstant(item.at)} · {t(elapsedLabel(item.at, now))}
                  </time>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">{t("No activity recorded yet.")}</p>
        )}
      </section>
    </>
  );
}

export function MeMethods() {
  return (
    <div id="methods" className="anchor-target">
      <Methodology />
    </div>
  );
}
