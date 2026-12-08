/** One registry for navigation, deep links, search and saved views.
 *
 *  NexusQ 3.0 information architecture: Today · Markets · Companies · Alerts · Me.
 *  Pre-3.0 links (`page=home|nexsi|dashboard|methodology`, bare `#s=…` overlay links
 *  and the old section anchors) keep working: `readWorkspace` maps them onto the
 *  equivalent 3.0 destination, so shared links and saved views never break. */
export const WORKSPACES = {
  today: { label: 'Today', description: 'Market temperature, your markets and what changed.', views: [] },
  markets: { label: 'Markets', description: 'Every market in one list. Open one for its price, range, projection and signals.', views: [
    { id: 'overview', label: 'All markets', description: 'Energy, equities, FX and macro, with current conditions.' },
    { id: 'compare', label: 'Compare', description: 'Overlay markets on a comparable scale with their correlation structure.' },
  ] },
  companies: { label: 'Companies', description: 'Connect company moves, energy exposure and evidence.', views: [
    { id: 'explain', label: 'Explain a move', description: 'What moved, what the model estimates, and what remains unexplained.' },
    { id: 'screen', label: 'Find companies', description: 'Screen the full universe, then open an investigation.' },
    { id: 'projects', label: 'Projects & power', description: 'Follow physical exposure and test an electricity-cost scenario.' },
    { id: 'evidence', label: 'Evidence & coverage', description: 'Inspect the sources, market inputs and methodological limits.' },
  ] },
  alerts: { label: 'Alerts', description: 'Active signals, with each family’s historical track record.', views: [
    { id: 'inbox', label: 'Signals', description: 'Current threshold signals from inputs that pass quality checks.' },
    { id: 'validation', label: 'Track record', description: 'Event-study backtest of every signal family, nulls included.' },
  ] },
  me: { label: 'Me', description: 'Your watchlist, saved views, settings, data status and methods.', views: [
    { id: 'overview', label: 'Profile', description: 'Watchlist, saved views and settings on this browser.' },
    { id: 'status', label: 'Data status', description: 'Source freshness, quality checks and the activity record.' },
    { id: 'methods', label: 'Methods', description: 'Definitions, uncertainty and the methodology change log.' },
  ] },
} as const;
export type WorkspacePage = keyof typeof WORKSPACES;
export const PAGE_ORDER: WorkspacePage[] = ['today', 'markets', 'companies', 'alerts', 'me'];
export type WorkspaceRoute = { page: WorkspacePage; view: string; asset?: string };

/** Pre-3.0 page keys → 3.0 destinations. `view: null` keeps the legacy view id when it
 *  still exists on the new page (NexSI views are unchanged under Companies). */
const LEGACY_PAGES: Record<string, { page: WorkspacePage; views?: Record<string, WorkspaceRoute> }> = {
  home: { page: 'today' },
  nexsi: { page: 'companies' },
  methodology: { page: 'me', views: { '': { page: 'me', view: 'methods' } } },
  dashboard: { page: 'markets', views: {
    pulse: { page: 'markets', view: 'overview' },
    compare: { page: 'markets', view: 'compare' },
    impact: { page: 'markets', view: 'overview', asset: 'BRENT' },
    validation: { page: 'alerts', view: 'validation' },
  } },
};

/** Section anchors (`#signals`, `#overlay`, …) from pre-3.0 links and in-page CTAs. */
export const SECTION_ROUTES: Record<string, WorkspaceRoute> = {
  'nexsum-insights': { page: 'today', view: '' },
  'nexsum-actions': { page: 'today', view: '' },
  'nexsum-watchlist': { page: 'me', view: 'overview' },
  'nexsi-company-brief': { page: 'companies', view: 'explain' },
  kpis: { page: 'markets', view: 'overview' }, 'market-state': { page: 'markets', view: 'overview' },
  signals: { page: 'alerts', view: 'inbox' }, validation: { page: 'alerts', view: 'validation' },
  overlay: { page: 'markets', view: 'compare' }, correlations: { page: 'markets', view: 'compare' },
  'equity-impact': { page: 'markets', view: 'overview', asset: 'BRENT' },
  'sovereign-impact': { page: 'markets', view: 'overview', asset: 'BRENT' },
  'nexsi-company-analysis': { page: 'companies', view: 'explain' }, 'nexsi-screen': { page: 'companies', view: 'screen' },
  'nexsi-projects': { page: 'companies', view: 'projects' }, 'nexsi-power-scenario': { page: 'companies', view: 'projects' },
  'nexsi-evidence': { page: 'companies', view: 'evidence' }, 'nexsi-overview': { page: 'companies', view: 'evidence' },
  'nexsi-inputs': { page: 'companies', view: 'evidence' }, 'nexsi-methodology': { page: 'companies', view: 'evidence' },
  'data-status': { page: 'me', view: 'status' }, methods: { page: 'me', view: 'methods' },
};

const ASSET_ID = /^[A-Z0-9_]{1,24}$/;
function defaultView(page: WorkspacePage, hasSelection: boolean): string {
  if (page === 'markets' && hasSelection) return 'compare';
  const views: readonly { id: string }[] = WORKSPACES[page].views;
  return views[0]?.id ?? '';
}

export function readWorkspace(hash: string): WorkspaceRoute {
  const raw = hash.replace(/^#/, '');
  if (Object.hasOwn(SECTION_ROUTES, raw)) return SECTION_ROUTES[raw];
  const p = new URLSearchParams(raw), candidate = p.get('page') ?? '', requestedView = p.get('view') ?? '';
  const asset = p.get('asset');
  const withAsset = (route: WorkspaceRoute): WorkspaceRoute =>
    route.page === 'markets' && asset && ASSET_ID.test(asset) ? { ...route, asset } : route;
  if (Object.hasOwn(LEGACY_PAGES, candidate)) {
    const legacy = LEGACY_PAGES[candidate];
    const mapped = legacy.views && Object.hasOwn(legacy.views, requestedView) ? legacy.views[requestedView] : null;
    if (mapped) return withAsset({ ...mapped });
    const views: readonly { id: string }[] = WORKSPACES[legacy.page].views;
    const view = views.find((v) => v.id === requestedView)?.id ?? defaultView(legacy.page, p.has('s') && !p.has('view'));
    return withAsset({ page: legacy.page, view });
  }
  const page: WorkspacePage = Object.hasOwn(WORKSPACES, candidate) ? candidate as WorkspacePage : p.has('s') ? 'markets' : 'today';
  const views: readonly { id: string }[] = WORKSPACES[page].views;
  const view = views.find((v) => v.id === requestedView)?.id ?? defaultView(page, p.has('s') && !p.has('view'));
  return withAsset({ page, view });
}

export function researchTitle(page: WorkspacePage, view: string, symbol: string, asset?: string) {
  const workspace = WORKSPACES[page], label = (workspace.views as readonly { id: string; label: string }[]).find((v) => v.id === view)?.label;
  return [workspace.label, page === 'companies' ? symbol : null, asset ?? null, label].filter(Boolean).join(' · ');
}
/** Entity colors survive navigation and selection changes, including sparse slots. */
export function selectionColors(previous: Map<string, string>, ids: string[], slots: string[]) {
  const next = new Map(ids.filter((id) => previous.has(id)).map((id) => [id, previous.get(id)!]));
  for (const id of ids) if (!next.has(id)) { const free = slots.find((slot) => ![...next.values()].includes(slot)); if (free) next.set(id, free); }
  return next;
}
export const URL_KEYS = ['s', 't', 'w', 'p', 'page', 'view', 'company', 'horizon', 'event', 'asset', 'group', 'af', 'tab'] as const;
/** Screen-scoped keys (3.1): a market-group filter, alert filters and the asset-sheet tab
 *  only mean something on their own screen, so navigation elsewhere drops them. */
export function scopeKeys(p: URLSearchParams, route: WorkspaceRoute) {
  if (!(route.page === 'markets' && route.view === 'overview')) p.delete('group');
  if (route.page !== 'alerts') p.delete('af');
  if (!route.asset) p.delete('tab');
}
/** Build the hash for `route` while keeping the shared investigation context (selection,
 *  scale, window, company). An open asset sheet closes unless the route names one. */
export function workspaceHash(current: string, route: WorkspaceRoute, extra: Record<string, string | null> = {}) {
  const p = new URLSearchParams(current.replace(/^#/, ''));
  for (const key of [...p.keys()]) if (!(URL_KEYS as readonly string[]).includes(key)) p.delete(key);
  p.set('page', route.page); if (route.view) p.set('view', route.view); else p.delete('view');
  if (route.asset) p.set('asset', route.asset); else p.delete('asset');
  scopeKeys(p, route);
  for (const [key, value] of Object.entries(extra)) { if (value === null) p.delete(key); else p.set(key, value); }
  return '#' + p.toString();
}
export type SavedView = { hash: string; title: string; savedAt: string };
export function readSavedViews(value: string | null): SavedView[] {
  try { const rows: unknown = JSON.parse(value ?? '[]'); return Array.isArray(rows) ? rows.filter((x): x is SavedView => !!x && typeof x.hash === 'string' && /^#(?:s=|page=)/.test(x.hash) && x.hash.length < 1500 && typeof x.title === 'string' && x.title.length < 200 && typeof x.savedAt === 'string').slice(0, 12) : []; } catch { return []; }
}
