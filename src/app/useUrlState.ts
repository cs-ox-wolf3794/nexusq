import { useCallback, useEffect, useRef, useState } from "react";
import type { Transform } from "../lib/transform";
import { validDate } from "../lib/quality";
import { readWorkspace, scopeKeys, selectionColors, workspaceHash, type WorkspaceRoute } from "../lib/workspace";

/** Typed URL state. The hash is the single source of truth for every shareable view:
 *  `#s=BRENT,XLE&t=index&w=3&p=1&page=markets&view=compare&company=NVDA&horizon=1&asset=WTI`.
 *  React state is derived from it on load, on Back/Forward and on externally pasted
 *  links; in-app changes write it with push/replaceState (no synthetic events). */
export const SLOT_VARS = ["--series-1", "--series-2", "--series-3", "--series-4", "--series-5", "--series-6"];
export const DEFAULT_SELECTION = ["BRENT", "XLE", "ICLN", "EURUSD"];
const TRANSFORMS: Transform[] = ["index", "zscore", "yoy", "raw"];
const WINDOWS = [1, 3, 5, 10];

export interface UrlState {
  route: WorkspaceRoute;
  selected: string[];
  transform: Transform;
  rangeYears: number | null;
  projectionOn: boolean;
  company: string;
  horizon: number;
  event: string;
  /** Markets list group filter ("" = default group). Markets → All markets only. */
  group: string;
  /** Alerts inbox filters: severity ids and family slugs. Alerts only. */
  alertFilter: string[];
  /** Asset-sheet tab ("" = first tab). Only while a sheet is open. */
  tab: string;
}

export function parseUrlState(hash: string): UrlState {
  const p = new URLSearchParams(hash.replace(/^#/, ""));
  const ids = p
    .get("s")
    ?.split(",")
    .filter((id) => /^[A-Z0-9_]{1,24}$/.test(id))
    .slice(0, SLOT_VARS.length);
  const t = p.get("t"),
    w = p.get("w"),
    proj = p.get("p");
  const horizon = Number(p.get("horizon")),
    event = p.get("event"),
    company = p.get("company");
  const route = readWorkspace(hash);
  const token = (v: string | null) => (v && /^[a-z][a-z-]{0,23}$/.test(v) ? v : "");
  const af = (p.get("af") ?? "").split(",").map(token).filter(Boolean);
  return {
    route,
    group: route.page === "markets" && route.view === "overview" ? token(p.get("group")) : "",
    alertFilter: route.page === "alerts" ? [...new Set(af)].slice(0, 12) : [],
    tab: route.asset ? token(p.get("tab")) : "",
    selected: ids?.length ? ids : DEFAULT_SELECTION,
    transform: TRANSFORMS.includes(t as Transform) ? (t as Transform) : "index",
    rangeYears: w === "all" ? null : WINDOWS.includes(Number(w)) ? Number(w) : 3,
    projectionOn: proj === "0" ? false : true,
    company: company && /^[A-Z0-9.=-]{1,12}$/.test(company) ? company : "NVDA",
    horizon: [1, 5, 20].includes(horizon) ? horizon : 1,
    event: validDate(event) ? event : "",
  };
}

export function serializeUrlState(s: UrlState): string {
  const p = new URLSearchParams();
  p.set("s", s.selected.join(","));
  p.set("t", s.transform);
  p.set("w", s.rangeYears == null ? "all" : String(s.rangeYears));
  p.set("p", s.projectionOn ? "1" : "0");
  p.set("page", s.route.page);
  if (s.route.view) p.set("view", s.route.view);
  p.set("company", s.company);
  p.set("horizon", String(s.horizon));
  if (s.event) p.set("event", s.event);
  if (s.route.asset) p.set("asset", s.route.asset);
  if (s.group) p.set("group", s.group);
  if (s.alertFilter.length) p.set("af", s.alertFilter.join(","));
  if (s.tab) p.set("tab", s.tab);
  scopeKeys(p, s.route);
  // URLSearchParams encodes "," as %2C; keep shared links readable.
  return "#" + p.toString().replace(/%2C/g, ",");
}

export type Navigate = (route: WorkspaceRoute, extra?: Record<string, string | null>, anchor?: string) => void;

export function useUrlState() {
  const [state, setState] = useState<UrlState>(() => parseUrlState(window.location.hash));
  // Color follows the entity: a series keeps its CSS slot while it stays selected.
  const slots = useRef(new Map<string, string>(state.selected.map((id, i) => [id, SLOT_VARS[i]])));
  const [pendingAnchor, setPendingAnchor] = useState(() => {
    const raw = window.location.hash.slice(1);
    return /^[a-z-]+$/.test(raw) ? raw : "";
  });

  const adopt = useCallback((next: UrlState) => {
    slots.current = selectionColors(slots.current, next.selected, SLOT_VARS);
    setState(next);
  }, []);

  // The URL mirrors the view state, so every view is a shareable link. History entries
  // are created only by navigate(); control changes replace the current entry.
  useEffect(() => {
    const hash = serializeUrlState(state);
    if (hash !== window.location.hash) window.history.replaceState(null, "", hash);
  }, [state]);

  useEffect(() => {
    const onExternal = () => adopt(parseUrlState(window.location.hash));
    window.addEventListener("hashchange", onExternal);
    window.addEventListener("popstate", onExternal);
    return () => {
      window.removeEventListener("hashchange", onExternal);
      window.removeEventListener("popstate", onExternal);
    };
  }, [adopt]);

  const navigate = useCallback<Navigate>(
    (route, extra = {}, anchor = "") => {
      const hash = workspaceHash(serializeUrlState(state), route, extra);
      if (hash !== window.location.hash) window.history.pushState(null, "", hash);
      adopt(parseUrlState(hash));
      if (document.activeElement?.getAttribute("role") !== "tab") setPendingAnchor(anchor || "workspace-heading");
    },
    [state, adopt],
  );

  const openHash = useCallback(
    (hash: string) => {
      window.history.pushState(null, "", hash);
      adopt(parseUrlState(hash));
      setPendingAnchor("workspace-heading");
    },
    [adopt],
  );

  const update = useCallback((patch: Partial<Omit<UrlState, "route">>) => {
    setState((prev) => {
      const next = { ...prev, ...patch };
      if (patch.selected) slots.current = selectionColors(slots.current, patch.selected, SLOT_VARS);
      return next;
    });
  }, []);

  /** Replace the whole selection with fresh slot assignments (presets, signal CTAs). */
  const replaceSelection = useCallback((ids: string[], patch: Partial<Omit<UrlState, "route" | "selected">> = {}) => {
    slots.current = new Map(ids.map((id, i) => [id, SLOT_VARS[i]]));
    setState((prev) => ({ ...prev, ...patch, selected: ids }));
  }, []);

  const toggleSeries = useCallback((id: string) => {
    setState((prev) => {
      if (prev.selected.includes(id)) {
        slots.current.delete(id);
        return { ...prev, selected: prev.selected.filter((x) => x !== id) };
      }
      if (prev.selected.length >= SLOT_VARS.length) return prev;
      // Idempotent: React may invoke this updater twice (StrictMode); keep the first slot.
      if (!slots.current.has(id)) {
        const used = new Set(slots.current.values());
        slots.current.set(id, SLOT_VARS.find((v) => !used.has(v))!);
      }
      return { ...prev, selected: [...prev.selected, id] };
    });
  }, []);

  return {
    state,
    slots: slots.current,
    navigate,
    openHash,
    update,
    replaceSelection,
    toggleSeries,
    pendingAnchor,
    setPendingAnchor,
  };
}
