import { afterEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import { clearSnapshotCache, loadSnapshot, quoteStatus, type Quote } from "../snapshot";

const points = Array.from({ length: 10 }, (_, i) => [`2026-11-${String(i + 1).padStart(2, "0")}`, 100 + i]);
const series = { id: "BRENT", name: "Brent", source: "FRED", unit: "USD/bbl", category: "energy", lastUpdated: "2026-11-10", points };
const catalog = { generated: "2026-11-21T06:00:00Z", series: [{ ...series, count: 10, points: undefined }] };
const quality = { generated: catalog.generated, series: { BRENT: { cadence: "daily", staleDays: 11, flags: [] } }, summary: { ok: 1, flagged: 0, failed: [] } };

function setup(corrupt = false, corruptManifest = false, extra: Record<string, string> = {}, missing: string[] = []) {
  const bodies: Record<string, string> = { "catalog.json": JSON.stringify(catalog), "quality.json": JSON.stringify(quality), "BRENT.json": JSON.stringify(series), ...extra };
  const files = Object.fromEntries(Object.entries(bodies).map(([name, text]) => [name, createHash("sha256").update(text).digest("hex")]));
  bodies["manifest.json"] = JSON.stringify({ schemaVersion: 1, revision: createHash("sha256").update(JSON.stringify(files)).digest("hex"), files });
  if (corruptManifest) bodies["manifest.json"] = bodies["manifest.json"].replace(files["BRENT.json"], "0".repeat(64));
  if (corrupt) bodies["BRENT.json"] = JSON.stringify({ ...series, points: [] });
  const fetcher = vi.fn(async (input: string, _init?: RequestInit) => {
    const name = input.split("data/")[1].split("?")[0];
    return missing.includes(name) ? new Response("", { status: 404 }) : new Response(bodies[name], { status: 200 });
  });
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
}
afterEach(() => { vi.unstubAllGlobals(); clearSnapshotCache(); });

describe("hash-addressed incremental loading", () => {
  const fetchedNames = (fetcher: ReturnType<typeof setup>) => fetcher.mock.calls.map(([url]) => url.split("data/")[1].split("?")[0]);
  it("re-fetches only files whose hash changed, and keeps the same seriesMap", async () => {
    setup(false, false, { "quotes.json": JSON.stringify({ n: 1 }) });
    const first = await loadSnapshot();
    const fetcher = setup(false, false, { "quotes.json": JSON.stringify({ n: 2 }) });
    const next = await loadSnapshot(first);
    expect(fetchedNames(fetcher).sort()).toEqual(["manifest.json", "quotes.json"]);
    expect(next.seriesMap).toBe(first.seriesMap);
    expect(next.catalog).toBe(first.catalog);
    expect(next.quotes).toEqual({ n: 2 });
  });
  it("lets the browser cache hash-addressed files but never the manifest", async () => {
    const fetcher = setup();
    await loadSnapshot();
    for (const [url, init] of fetcher.mock.calls) {
      expect(init?.cache).toBe(url.includes("manifest.json") ? "no-store" : "default");
    }
  });
  it("renders the core dashboard on first load when an optional enrichment is unavailable", async () => {
<<<<<<< HEAD
    setup(false, false, { "cot.json": "{}" }, ["cot.json"]);
    const snapshot = await loadSnapshot();
    expect(snapshot.cot).toBeNull();
=======
    setup(false, false, { "impact.json": "{}" }, ["impact.json"]);
    const snapshot = await loadSnapshot();
    expect(snapshot.impact).toBeNull();
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143
    expect(snapshot.seriesMap.has("BRENT")).toBe(true);
  });
  it("keeps the previous snapshot whole when an optional file fails on a later poll", async () => {
    setup();
    const first = await loadSnapshot();
<<<<<<< HEAD
    setup(false, false, { "cot.json": "{}" }, ["cot.json"]);
    await expect(loadSnapshot(first)).rejects.toThrow(/cot\.json/);
  });
});

describe("deferred files load only when a screen asks for them", () => {
  const fetchedNames = (fetcher: ReturnType<typeof setup>) => fetcher.mock.calls.map(([url]) => url.split("data/")[1].split("?")[0]);
  const impact = JSON.stringify({ generated: "x", companies: [], countries: [], oilAnnual: [], oilAnnualSource: "FRED", worldGdp: [] });
  it("skips impact.json until requested, then fetches only that file on the same revision", async () => {
    let fetcher = setup(false, false, { "impact.json": impact });
    const first = await loadSnapshot();
    expect(fetchedNames(fetcher)).not.toContain("impact.json");
    expect(first.impact).toBeUndefined();
    fetcher = setup(false, false, { "impact.json": impact });
    const withImpact = await loadSnapshot(first, new Set(["impact.json"]));
    expect(fetchedNames(fetcher).sort()).toEqual(["impact.json", "manifest.json"]);
    expect(withImpact.impact?.oilAnnualSource).toBe("FRED");
    expect(withImpact.seriesMap).toBe(first.seriesMap);
    fetcher = setup(false, false, { "impact.json": impact });
    expect(await loadSnapshot(withImpact, new Set(["impact.json"]))).toBe(withImpact);
  });
  it("marks a first-requested deferred file unavailable instead of failing the refresh", async () => {
    setup(false, false, { "impact.json": impact });
    const first = await loadSnapshot();
    setup(false, false, { "impact.json": impact }, ["impact.json"]);
    const next = await loadSnapshot(first, new Set(["impact.json"]));
    expect(next.impact).toBeNull();
    expect(next.catalog).toBe(first.catalog);
=======
    setup(false, false, { "impact.json": "{}" }, ["impact.json"]);
    await expect(loadSnapshot(first)).rejects.toThrow(/impact\.json/);
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143
  });
});

describe("coherent client snapshots", () => {
  it("checks a fresh publication URL on the next poll without redownloading unchanged data", async () => {
    const pollTime=Date.parse('2026-11-23T16:00:00Z');
    const clock=vi.spyOn(Date,'now').mockReturnValue(pollTime);
    try {
      const fetcher=setup(), first=await loadSnapshot();
      const initialUrl=fetcher.mock.calls[0][0];
      fetcher.mockClear();clock.mockReturnValue(pollTime+60000);
      expect(await loadSnapshot(first)).toBe(first);
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(fetcher.mock.calls[0][0]).not.toBe(initialUrl);
      expect(fetcher.mock.calls[0][0]).toContain(`manifest.json?v=${pollTime+60000}`);
    } finally { clock.mockRestore(); }
  });
  it("accepts a complete verified set and only checks the manifest when unchanged", async () => {
    const fetcher = setup();
    const first = await loadSnapshot();
    expect(first.seriesMap.get("BRENT")?.points).toHaveLength(10);
    fetcher.mockClear();
    expect(await loadSnapshot(first)).toBe(first);
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("rejects mixed publications and can recover on the next request", async () => {
    setup(true);
    await expect(loadSnapshot()).rejects.toThrow("integrity");
    setup();
    await expect(loadSnapshot()).resolves.toHaveProperty("revision");
  });
  it("rejects changed manifest contents even when the claimed revision matches a cached snapshot", async () => {
    setup();
    const cached = await loadSnapshot();
    setup(false, true);
    await expect(loadSnapshot(cached)).rejects.toThrow(/manifest/i);
  });
});

describe("quote freshness is based on observation time, not download time", () => {
  const quote: Quote = { id: "XLE", symbol: "XLE", name: "XLE", price: 100, currency: "USD", source: "Yahoo Finance", delayMinutes: null, status: "available",
    observedAt: "2026-11-20T16:00:00Z", checkedAt: "2026-11-20T16:10:00Z", sessionStart: "2026-11-20T14:30:00Z", sessionEnd: "2026-11-20T21:00:00Z" };
  it("expires a recently downloaded old quote", () => {
    expect(quoteStatus(quote, Date.parse("2026-11-20T16:10Z")).current).toBe(true);
    expect(quoteStatus({ ...quote, checkedAt: "2026-11-20T16:20Z" }, Date.parse("2026-11-20T16:20Z")).current).toBe(false);
  });
  it("does not assert today's market is closed using yesterday's session metadata", () => {
    expect(quoteStatus(quote, Date.parse("2026-11-23T16:00Z"))).toMatchObject({ current: false });
    expect(quoteStatus({ ...quote, status: "retained" }, Date.parse("2026-11-20T16:10Z")).current).toBe(false);
  });
});
