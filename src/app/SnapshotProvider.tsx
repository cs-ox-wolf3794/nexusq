import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SnapshotContext, type SnapshotState } from "./snapshot-context";
import type { Series } from "../lib/data";
import { loadSnapshot, type DeferredFile, type Snapshot } from "../lib/snapshot";
import { analysisEligibility, freshness } from "../lib/quality";
import { ENGINE_VERSION, computeSignals } from "../lib/signals";
import { dataExceptions } from "../lib/research-ui";
import { validFx } from "../lib/fx";
import { FxContext } from "../lib/money";

const POLL_MS = 60000;

export function SnapshotProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now());
  const wantedRef = useRef<ReadonlySet<DeferredFile>>(new Set());
  const refreshRef = useRef<() => Promise<void>>(async () => {});

  useEffect(() => {
    let cancelled = false,
      inFlight = false,
      again = false;
    let previous: Snapshot | undefined;
    const refresh = async () => {
      setNow(Date.now());
      if (document.hidden) return;
      if (inFlight) {
        again = true;
        return;
      }
      inFlight = true;
      try {
        const next = await loadSnapshot(previous, wantedRef.current);
        if (!cancelled) {
          previous = next;
          setSnapshot(next);
          setLoadError(null);
        }
      } catch (error) {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Data refresh failed");
      } finally {
        inFlight = false;
        if (again && !cancelled) {
          again = false;
          void refresh();
        }
      }
    };
    refreshRef.current = refresh;
    // Let the shell paint before ~40 data requests and their integrity checks occupy the
    // main thread: start on the browser's first-contentful-paint entry (fallback 1.5 s).
    let started = false,
      observer: PerformanceObserver | undefined;
    const start = () => {
      if (started || cancelled) return;
      started = true;
      observer?.disconnect();
      void refresh();
    };
    const fallback = window.setTimeout(start, 1500);
    if (performance.getEntriesByName("first-contentful-paint").length) window.setTimeout(start, 0);
    else {
      try {
        observer = new PerformanceObserver((list) => {
          if (list.getEntriesByName("first-contentful-paint").length) window.setTimeout(start, 0);
        });
        observer.observe({ type: "paint", buffered: true });
      } catch {
        window.setTimeout(start, 0); // Paint timing unsupported: load immediately.
      }
    }
    const timer = window.setInterval(() => {
      void refresh();
    }, POLL_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      cancelled = true;
      clearTimeout(fallback);
      observer?.disconnect();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  const require = useCallback((name: DeferredFile) => {
    if (wantedRef.current.has(name)) return;
    wantedRef.current = new Set(wantedRef.current).add(name);
    void refreshRef.current();
  }, []);

  const seriesMap = useMemo(() => snapshot?.seriesMap ?? new Map<string, Series>(), [snapshot]);
  const quality = snapshot?.quality ?? null;
  const eligibleKey = [...seriesMap.values()]
    .filter((s) => analysisEligibility(s, quality, now).eligible)
    .map((s) => s.id)
    .join(",");
  const analyticalMap = useMemo(() => {
    const keep = new Set(eligibleKey.split(","));
    return new Map([...seriesMap].filter(([id]) => keep.has(id)));
  }, [seriesMap, eligibleKey]);
  const analysisDay = new Date(now).toISOString().slice(0, 10);
  const hasSnapshot = snapshot !== null;
  const signals = useMemo(
    () => (hasSnapshot ? computeSignals(analyticalMap, analysisDay) : null),
    [hasSnapshot, analyticalMap, analysisDay],
  );

  const snapshotCot = snapshot?.cot ?? null;
  const cotKey = snapshotCot
    ? Object.entries(snapshotCot.markets)
        .filter(([id, market]) => !market.refreshFailed && !freshness(`COT_${id}`, market.lastUpdated, now).stale)
        .map(([id]) => id)
        .join(",")
    : "";
  const cot = useMemo(() => {
    if (!snapshotCot) return null;
    const keep = new Set(cotKey.split(","));
    return {
      ...snapshotCot,
      markets: Object.fromEntries(Object.entries(snapshotCot.markets).filter(([id]) => keep.has(id))),
    };
  }, [snapshotCot, cotKey]);

  const backtest = snapshot
    ? snapshot.backtest?.engineVersion === ENGINE_VERSION &&
      snapshot.backtest.inputSnapshot === snapshot.catalog.generated
      ? snapshot.backtest
      : null
    : undefined;
  const exceptions = useMemo(() => dataExceptions(snapshot, now, loadError), [snapshot, now, loadError]);
  const fxActive = validFx(snapshot?.fx ?? null, now);

  const value = useMemo<SnapshotState>(
    () => ({
      snapshot,
      loadError,
      now,
      seriesMap,
      analyticalMap,
      signals,
      cot,
      backtest,
      exceptions,
      fxActive,
      require,
    }),
    [snapshot, loadError, now, seriesMap, analyticalMap, signals, cot, backtest, exceptions, fxActive, require],
  );

  return (
    <SnapshotContext.Provider value={value}>
      <FxContext.Provider value={{ fx: snapshot?.fx ?? null, now, loading: !snapshot && !loadError }}>
        {children}
      </FxContext.Provider>
    </SnapshotContext.Provider>
  );
}
