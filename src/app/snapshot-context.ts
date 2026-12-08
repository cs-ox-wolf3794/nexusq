import { createContext, useContext } from "react";
import type { Series } from "../lib/data";
import type { DeferredFile, Snapshot } from "../lib/snapshot";
import type { Signal } from "../lib/signals";
import type { DataException } from "../lib/research-ui";

/** One verified snapshot plus everything derived from it, shared by every workspace.
 *
 *  Time gates (staleness, FX validity) are re-checked on every 60 s clock tick, but
 *  derived analytics rebuild only when a gate's OUTCOME changes (`eligibleKey`,
 *  `cotKey`, `analysisDay`, `fxActive`). Keying on the raw clock recomputed every
 *  signal and replaced chart options each minute. */
export interface SnapshotState {
  snapshot: Snapshot | null;
  loadError: string | null;
  now: number;
  seriesMap: Map<string, Series>;
  analyticalMap: Map<string, Series>;
  signals: Signal[] | null;
  cot: Snapshot["cot"];
  /** undefined = loading; null = no result for the current engine and snapshot. */
  backtest: Snapshot["backtest"] | undefined;
  exceptions: DataException[];
  fxActive: boolean;
  /** Ask for a deferred file (e.g. impact.json); it then stays loaded and current. */
  require: (name: DeferredFile) => void;
}

export const SnapshotContext = createContext<SnapshotState | null>(null);
export function useSnapshot(): SnapshotState {
  const value = useContext(SnapshotContext);
  if (!value) throw new Error("useSnapshot must be used inside <SnapshotProvider>");
  return value;
}
