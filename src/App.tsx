import { lazy, Suspense, useEffect, useState } from "react";
import { t } from "./lib/i18n";
import { WORKSPACES, SECTION_ROUTES, readSavedViews, researchTitle, type SavedView } from "./lib/workspace";
import { displayInstant } from "./lib/research-ui";
import { SnapshotProvider } from "./app/SnapshotProvider";
import { useSnapshot } from "./app/snapshot-context";
import { useUrlState } from "./app/useUrlState";
import { AppFooter, PageHeader, PrimaryNav, StatusIndicator, TopBar } from "./app/Shell";
import { AppErrorBoundary } from "./app/AppErrorBoundary";
import { useAnchorFocus } from "./app/useAnchorFocus";
import { usePointerGlow } from "./app/usePointerGlow";
import { useTheme } from "./components/useTheme";
import { useResearchActivity } from "./components/useResearchActivity";
import { RetainedView, WorkspacePanel, WorkspaceTabs } from "./components/WorkspaceUI";
import { ResearchAlert, ResearchToast } from "./components/ResearchChrome";
import { CurrencyNotice } from "./components/Preferences";
import { Button } from "./ui/Button";
import { InfoButton } from "./ui/Sheet";
import { Today } from "./workspaces/Today";

// Today ships in the entry chunk; every other workspace loads on first visit, so the
// first screen parses only what it renders (RetainedView/WorkspacePanel own Suspense).
const MarketsOverview = lazy(() => import("./workspaces/Markets").then((m) => ({ default: m.MarketsOverview })));
const AssetSheet = lazy(() => import("./workspaces/Markets").then((m) => ({ default: m.AssetSheet })));
const Compare = lazy(() => import("./workspaces/Compare").then((m) => ({ default: m.Compare })));
const AlertsInbox = lazy(() => import("./workspaces/Alerts").then((m) => ({ default: m.AlertsInbox })));
const TrackRecord = lazy(() => import("./workspaces/Alerts").then((m) => ({ default: m.TrackRecord })));
const MeProfile = lazy(() => import("./workspaces/Me").then((m) => ({ default: m.MeProfile })));
const MeStatus = lazy(() => import("./workspaces/Me").then((m) => ({ default: m.MeStatus })));
const MeMethods = lazy(() => import("./workspaces/Me").then((m) => ({ default: m.MeMethods })));
const ResearchSearch = lazy(() => import("./components/ResearchSearch").then((m) => ({ default: m.ResearchSearch })));
const NexSI = lazy(() => import("./components/NexSI").then((m) => ({ default: m.NexSI })));
export const APP_VERSION = "3.1.1";

type Density = "compact" | "comfortable";
function readDensity(): Density {
  try { return localStorage.getItem("nexusq-density") === "comfortable" ? "comfortable" : "compact"; } catch { return "compact"; }
}

export default function App() {
  return <AppErrorBoundary><SnapshotProvider><Shell /></SnapshotProvider></AppErrorBoundary>;
}

function Shell() {
  const { snapshot, loadError, now, exceptions, signals } = useSnapshot();
  const { state: url, slots, navigate, openHash, update, replaceSelection, toggleSeries, pendingAnchor, setPendingAnchor } = useUrlState();
  const { mode, setMode } = useTheme();
  const { activity, record, notify, toast, dismiss } = useResearchActivity();
  const [searchOpen, setSearchOpen] = useState(false);
  // The search dialog's code loads the first time it is opened, then stays mounted.
  const [searchMounted, setSearchMounted] = useState(false);
  if (searchOpen && !searchMounted) setSearchMounted(true);
  const [density, setDensity] = useState<Density>(readDensity);
  const [savedViews, setSavedViews] = useState<SavedView[]>(() => { try { return readSavedViews(localStorage.getItem("nexusq-saved-views")); } catch { return []; } });
  const [linkCopied, setLinkCopied] = useState(false);
  const { page, view, asset } = url.route;

  useAnchorFocus(pendingAnchor, setPendingAnchor, [page, view]);
  usePointerGlow();
  useEffect(() => { if (snapshot) record({ id: "publication:" + snapshot.revision, tone: "info", title: "Verified publication loaded", detail: "Analytical snapshot calculated " + displayInstant(snapshot.catalog.generated) + ". Observation dates remain separate." }); }, [snapshot, record]);
  useEffect(() => { if (loadError) record({ id: "failure:" + loadError.slice(0, 140), tone: "critical", title: "Publication verification failed", detail: loadError.slice(0, 1500) }); }, [loadError, record]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearchOpen((v) => !v); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => { document.title = `${t(WORKSPACES[page].label)} · NexusQ`; }, [page]);

  const changeDensity = (value: Density) => { setDensity(value); try { localStorage.setItem("nexusq-density", value); } catch { notify("Preference applies to this session", "Browser storage is unavailable.", "warning"); } };
  const storeViews = (next: SavedView[]) => { try { localStorage.setItem("nexusq-saved-views", JSON.stringify(next)); setSavedViews(next); return true; } catch { notify("View could not be saved", "This browser could not store the view. Copy its link instead.", "warning"); return false; } };
  const saveView = () => {
    const hash = window.location.hash;
    const next = [{ hash, title: researchTitle(page, view, url.company, asset), savedAt: new Date().toISOString() }, ...savedViews.filter((v) => v.hash !== hash)].slice(0, 12);
    if (storeViews(next)) notify("View saved", "Find it under Me on this browser.");
  };
  const copyViewLink = async () => {
    const link = window.location.href;
    let ok = false;
    try { await navigator.clipboard.writeText(link); ok = true; } catch {
      // Clipboard API can be blocked (permissions, unfocused frame): legacy fallback.
      const ta = document.createElement("textarea");
      ta.value = link; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); ok = document.execCommand("copy"); ta.remove();
    }
    if (!ok) { window.prompt(t("Copy this link:"), link); return; }
    setLinkCopied(true);
    notify("View link copied", "The link preserves the market, company, time window and selected analysis.");
    setTimeout(() => setLinkCopied(false), 1600);
  };
  const viewActions = <>
    <Button variant="ghost" size="sm" icon="star" onClick={saveView}>{t(toast?.title === "View saved" ? "Saved" : "Save view")}</Button>
    <Button variant="ghost" size="sm" icon="link" onClick={copyViewLink}>{t(linkCopied ? "Link copied" : "Copy link")}</Button>
  </>;
  const tabs = (p: typeof page) => <WorkspaceTabs page={p} value={view} onChange={(v) => navigate({ page: p, view: v })} />;
  const alertCount = (signals ?? []).filter((s) => s.severity === "elevated" || s.severity === "extreme").length;

  return <div className="app-shell app-v3" data-density={density}>
    <a className="skip-link" href="#workspace-heading" onClick={(e) => { e.preventDefault(); document.getElementById("workspace-heading")?.focus(); }}>{t("Skip to content")}</a>
    <PrimaryNav page={page} onNavigate={navigate} alertCount={alertCount} />
    <div className="app-main">
      <TopBar title={WORKSPACES[page].label} onSearch={() => setSearchOpen(true)} onMe={() => navigate({ page: "me", view: "overview" })} mePage={page === "me"}
        status={<StatusIndicator snapshot={snapshot} exceptions={exceptions} now={now} loading={!snapshot && !loadError} onOpen={() => navigate({ page: "me", view: "status" })} />} />
      {loadError && <ResearchAlert tone="critical" title={t("Publication verification failed")} action="Inspect status" onAction={() => navigate({ page: "me", view: "status" })}>{t("Update could not be verified. Retaining the previous verified data and retrying. ")}{t(loadError)}</ResearchAlert>}
      <main id="workspace-heading" tabIndex={-1} onClick={(e) => {
        const anchor = (e.target as HTMLElement).closest('a[href^="#"]');
        const id = anchor?.getAttribute("href")?.slice(1);
        if (id && Object.hasOwn(SECTION_ROUTES, id)) { e.preventDefault(); navigate(SECTION_ROUTES[id], {}, id); }
      }}>
        <CurrencyNotice />
        <RetainedView active={page === "today"}><Today onNavigate={navigate} onSearch={() => setSearchOpen(true)} /></RetainedView>

        <RetainedView active={page === "markets"}>
          <PageHeader title={t("Markets")} description={t(WORKSPACES.markets.description)} actions={viewActions}
            info={<InfoButton title="About market data"><p>{t("Daily observations come from official sources (FRED, EIA, World Bank, IMF) and adjusted closes from Yahoo Finance. Each market shows its own observation date; quotes are delayed and shown separately. Inputs that fail quality checks stay visible but are excluded from signals, projections and correlations.")}</p></InfoButton>} />
          {tabs("markets")}
          <WorkspacePanel page="markets" id="overview" active={view === "overview"}><MarketsOverview onOpen={(id) => navigate({ page: "markets", view, asset: id })} group={url.group} update={update} /></WorkspacePanel>
          <WorkspacePanel page="markets" id="compare" active={view === "compare"}>
            <Compare url={url} slots={slots} update={update} replaceSelection={replaceSelection} toggleSeries={toggleSeries} themeMode={mode} onCopyLink={copyViewLink} />
          </WorkspacePanel>
          {page === "markets" && asset && <Suspense fallback={null}><AssetSheet key={asset} id={asset} url={url} update={update} themeMode={mode} replaceSelection={replaceSelection} onNavigate={navigate}
            onClose={() => navigate({ page: "markets", view })} /></Suspense>}
        </RetainedView>

        <RetainedView active={page === "companies"}>
          <div className="page-actions page-actions-bar">{viewActions}</div>
          <NexSI snapshot={snapshot} now={now} mode={mode} symbol={url.company} horizon={url.horizon}
            onSymbol={(company) => navigate({ page: "companies", view: "explain" }, { company, event: null })}
            onHorizon={(horizon) => update({ horizon })} eventDate={url.event} setEventDate={(event) => update({ event })}
            view={view} onView={(v) => navigate({ page: "companies", view: v })} onFind={() => setSearchOpen(true)} />
        </RetainedView>

        <RetainedView active={page === "alerts"}>
          <PageHeader title={t("Alerts")} description={t(WORKSPACES.alerts.description)} actions={viewActions}
            info={<InfoButton title="About signals"><p>{t("Signals flag unusual conditions — dislocations, momentum regimes, correlation shifts and inventory tension — in inputs that pass quality checks. Each family's badge summarizes its published event-study record. A condition is not a forecast; most families show no demonstrated edge.")}</p></InfoButton>} />
          {tabs("alerts")}
          <WorkspacePanel page="alerts" id="inbox" active={view === "inbox"}><AlertsInbox onNavigate={navigate} filter={url.alertFilter} onFilter={(alertFilter) => update({ alertFilter })} /></WorkspacePanel>
          <WorkspacePanel page="alerts" id="validation" active={view === "validation"}><TrackRecord /></WorkspacePanel>
        </RetainedView>

        <RetainedView active={page === "me"}>
          <PageHeader title={t("Me")} description={t(WORKSPACES.me.description)} />
          {tabs("me")}
          <WorkspacePanel page="me" id="overview" active={view === "overview"}>
            <MeProfile onNavigate={navigate} saved={savedViews} onOpenSaved={openHash} onRemoveSaved={(hash) => storeViews(savedViews.filter((v) => v.hash !== hash))}
              theme={mode} onTheme={setMode} density={density} onDensity={changeDensity} onNotice={notify} />
          </WorkspacePanel>
          <WorkspacePanel page="me" id="status" active={view === "status"}><MeStatus activity={activity} onNavigate={navigate} /></WorkspacePanel>
          <WorkspacePanel page="me" id="methods" active={view === "methods"}><MeMethods /></WorkspacePanel>
        </RetainedView>
      </main>
      <AppFooter version={APP_VERSION} onMethods={() => navigate({ page: "me", view: "methods" })} />
    </div>
    <ResearchToast message={toast} onDismiss={dismiss} />
    {searchMounted && <Suspense fallback={null}><ResearchSearch open={searchOpen} onClose={() => setSearchOpen(false)} snapshot={snapshot} onNavigate={navigate} /></Suspense>}
  </div>;
}
