import { useSyncExternalStore } from "react";
import { readWatchlist, STARTER_WATCHLIST } from "../lib/nexsum";

/** The personal watchlist: shared by Today (carousel, brief ranking), the asset
 *  sheets (add/remove) and Me (editor). Stored on this browser only, under the same
 *  key as before 3.0, so existing watchlists carry over. */
export const WATCH_KEY = "nexusq-nexsum-watchlist-v1";
export const WATCH_LIMIT = 12;

type WatchState = { items: string[]; customized: boolean; persisted: boolean };
function initial(): WatchState {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(WATCH_KEY);
  } catch {
    /* storage blocked: session-only list */
  }
  const saved = readWatchlist(raw);
  return { items: saved ?? STARTER_WATCHLIST, customized: saved !== null, persisted: true };
}
let current: WatchState = initial();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

export function setWatchlist(items: string[]): boolean {
  const next = [...new Set(items)].slice(0, WATCH_LIMIT);
  let persisted = true;
  try {
    localStorage.setItem(WATCH_KEY, JSON.stringify(next));
  } catch {
    persisted = false;
  }
  current = { items: next, customized: true, persisted };
  emit();
  return persisted;
}
export function toggleWatch(key: string): boolean {
  const items = current.items.includes(key) ? current.items.filter((x) => x !== key) : [...current.items, key];
  return setWatchlist(items);
}
if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key === WATCH_KEY || e.key === null) {
      current = {
        ...current,
        items: readWatchlist(e.newValue) ?? STARTER_WATCHLIST,
        customized: readWatchlist(e.newValue) !== null,
      };
      emit();
    }
  });
export function useWatchlist(): WatchState {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => current,
    () => current,
  );
}
