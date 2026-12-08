import type { Snapshot } from "../lib/snapshot";

/** Latest publication time across the analytical snapshot and the quote file. This is
 *  a REFRESH time; observation ("data through") dates stay on each widget. */
export function refreshedAt(snapshot: Snapshot | null): string | null {
  const stamps = [snapshot?.catalog.generated, snapshot?.quotes?.generated].filter(
    (x): x is string => !!x && Number.isFinite(Date.parse(x)),
  );
  return stamps.sort().at(-1) ?? null;
}
