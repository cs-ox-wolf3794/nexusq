import type { ReactNode } from "react";
import { t } from "../lib/i18n";
import { PAGE_ORDER, WORKSPACES, type WorkspacePage } from "../lib/workspace";
import type { DataException } from "../lib/research-ui";
import { displayInstant, elapsedLabel } from "../lib/research-ui";
import type { Snapshot } from "../lib/snapshot";
import { refreshedAt } from "./refreshed";
import { Icon, type IconName } from "../ui/Icon";
import { StatusMark } from "../components/ResearchChrome";
import type { Navigate } from "./useUrlState";

const PAGE_ICONS: Record<WorkspacePage, IconName> = {
  today: "today",
  markets: "markets",
  companies: "companies",
  alerts: "alerts",
  me: "me",
};

/** One primary navigation: a left rail from 760px, a bottom tab bar below it.
 *  Every item is icon + label; the current page carries aria-current. */
export function PrimaryNav({
  page,
  onNavigate,
  alertCount,
}: {
  page: WorkspacePage;
  onNavigate: Navigate;
  alertCount: number;
}) {
  return (
    <nav className="primary-nav" aria-label={t("Primary navigation")}>
      <a
        className="nav-brand"
        href="#page=today"
        onClick={(e) => {
          e.preventDefault();
          onNavigate({ page: "today", view: "" });
        }}
        aria-label={t("NexusQ — Today")}
      >
        <img src={`${import.meta.env.BASE_URL}nexusq.svg`} alt="" width="28" height="28" />
        <span>
          NEXUS<span className="brand-q">Q</span>
        </span>
      </a>
      <ul>
        {PAGE_ORDER.map((id) => {
          const views: readonly { id: string }[] = WORKSPACES[id].views;
          return (
            <li key={id}>
              <button
                type="button"
                className="nav-item"
                aria-current={page === id ? "page" : undefined}
                onClick={() => onNavigate({ page: id, view: views[0]?.id ?? "" })}
              >
                <span className="nav-icon">
                  <Icon name={PAGE_ICONS[id]} size={22} />
                  {id === "alerts" && alertCount > 0 && (
                    <span className="nav-badge" aria-hidden="true">
                      {alertCount > 9 ? "9+" : alertCount}
                    </span>
                  )}
                </span>
                <span className="nav-label">
                  {t(WORKSPACES[id].label)}
                  {id === "alerts" && alertCount > 0 && (
                    <span className="sr-only">
                      {" "}
                      ({alertCount} {t("active")})
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/** One status control. Quiet (dot + "Refreshed N min ago") while every check passes;
 *  expands to color + icon + label when an exception is active. */
export function StatusIndicator({
  snapshot,
  exceptions,
  now,
  loading,
  onOpen,
}: {
  snapshot: Snapshot | null;
  exceptions: DataException[];
  now: number;
  loading: boolean;
  onOpen: () => void;
}) {
  const critical = exceptions.some((e) => e.tone === "critical");
  const refreshed = refreshedAt(snapshot);
  if (loading)
    return (
      <span className="status-indicator status-loading" role="status">
        <span className="status-dot" aria-hidden="true" />
        {t("Checking data…")}
      </span>
    );
  if (exceptions.length)
    return (
      <button type="button" className={`status-indicator status-${critical ? "critical" : "warning"}`} onClick={onOpen}>
        <StatusMark tone={critical ? "critical" : "warning"} />
        <span>{exceptions.length === 1 ? t("1 data exception") : t(`${exceptions.length} data exceptions`)}</span>
      </button>
    );
  return (
    <button
      type="button"
      className="status-indicator status-ok"
      onClick={onOpen}
      title={refreshed ? `${t("Refreshed")} ${displayInstant(refreshed)}` : undefined}
    >
      <span className="status-dot" aria-hidden="true" />
      <span>{refreshed ? `${t("Refreshed")} ${t(elapsedLabel(refreshed, now))}` : t("Data checks passing")}</span>
    </button>
  );
}

export function TopBar({
  title,
  onSearch,
  status,
  onMe,
  mePage,
}: {
  title: string;
  onSearch: () => void;
  status: ReactNode;
  onMe: () => void;
  mePage: boolean;
}) {
  return (
    <header className="topbar">
      <a className="topbar-brand" href="#page=today" aria-label={t("NexusQ — Today")}>
        <img src={`${import.meta.env.BASE_URL}nexusq.svg`} alt="" width="24" height="24" />
        <span>
          NEXUS<span className="brand-q">Q</span>
        </span>
      </a>
      <span className="topbar-title">{t(title)}</span>
      <div className="topbar-tools">
        <button
          type="button"
          className="search-button"
          onClick={onSearch}
          aria-label={t("Search companies, markets and questions")}
          aria-keyshortcuts="Control+K Meta+K"
        >
          <Icon name="search" size={18} />
          <span className="search-hint">{t("Search")}</span>
          <kbd>{t("Ctrl / ⌘ K")}</kbd>
        </button>
        {status}
        <button
          type="button"
          className="me-button"
          onClick={onMe}
          aria-label={t("Me: watchlist, settings and data status")}
          aria-current={mePage ? "page" : undefined}
        >
          <Icon name="me" size={20} />
        </button>
      </div>
    </header>
  );
}

/** Workspace header: title, one-line description, the screen's single caveat behind ⓘ,
 *  and view actions (save, copy link). */
export function PageHeader({
  eyebrow,
  title,
  description,
  info,
  actions,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  info?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header-text">
        {eyebrow && <p className="page-eyebrow">{eyebrow}</p>}
        <h1>
          {title}
          {info}
        </h1>
        {description && <p className="page-description">{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
      {children}
    </header>
  );
}

export function AppFooter({ onMethods, version }: { onMethods: () => void; version: string }) {
  return (
    <footer className="app-footer">
      <p>
        <strong>NexusQ {version}</strong> · {t("Model output, not investment advice.")} · © 2026 Gygante Quantitative
        Systems
      </p>
      <p>
        {t("Data: FRED · Yahoo Finance · Nasdaq · World Bank · IMF · EIA · CFTC · Norges Bank")} ·{" "}
        <button type="button" className="btn btn-ghost btn-sm" onClick={onMethods}>
          {t("Methods & sources")}
        </button>
      </p>
    </footer>
  );
}
