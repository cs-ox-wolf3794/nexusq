import type { BacktestFile, CatalogFile, CotFile, ForecastFile, ImpactFile, QualityFile, Series } from "./data";
import { validatePoints, validateAdjustedAlignment } from "./quality";
import type { NexsiFile } from "./nexsi-types";
import type { FxFile } from './fx';
import { scheduledUsMarketOpen } from './quote-health';
import { ENERGY_INSTRUMENTS, energyQuoteState } from './energy-quotes';

export interface Quote {
  id: string; symbol: string; name: string; price: number; currency: string;
  observedAt: string; checkedAt: string; sessionStart: string; sessionEnd: string;
  source: string; delayMinutes: number | null; status: "available" | "retained"; error?: string;
  instrumentType?: 'future'; exchange?: string; unit?: string;
}
export interface QuoteFile {
  generated: string; targetMinutes: number; quotes: Record<string, Quote>; failures: string[];
  refresh?: { trigger:string; startedAt:string|null; runUrl:string|null; lastScheduledAt?:string|null; lastScheduledRunUrl?:string|null;
    lastAutomaticAt?:string|null; lastAutomaticSource?:'github'|'cloudflare'|null; lastAutomaticRunUrl?:string|null; backupScheduledAt?:string|null; usedBackupNonces?:string[] };
}
export interface HealthFile {
  generated: string; status: string; coreFailures: string[];
  enrichmentIssues: { source: string; detail: string }[];
}
export interface Snapshot {
  revision: string; catalog: CatalogFile; seriesMap: Map<string, Series>;
  quality: QualityFile; forecasts: ForecastFile | null;
  /** Deferred file: `undefined` = not requested yet (see DEFERRED_FILES), `null` = unavailable. */
  impact?: ImpactFile | null;
  cot: CotFile | null; backtest: BacktestFile | null; quotes: QuoteFile | null; health: HealthFile | null;
  nexsi: NexsiFile | null;
  fx?: FxFile | null;
  refreshStatus: { attemptedAt: string; outcome: string; runUrl: string | null } | null;
}
interface Manifest { schemaVersion: number; revision: string; files: Record<string, string> }
const base = import.meta.env.BASE_URL;

/** Content files are addressed by their publication hash (`?v=<sha256>`), so a URL
 *  never changes meaning and the browser/CDN may cache it freely. Only the manifest,
 *  which names the current hashes, must bypass caches. */
async function request(name: string, revision: string, bypassCache: boolean): Promise<string> {
  const response = await fetch(`${base}data/${name}?v=${revision}`, {
    cache: bypassCache ? "no-store" : "default", signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Data unavailable: ${name} (${response.status})`);
  return response.text();
}

/** Parsed, integrity-verified files keyed by `name@hash`. A file whose hash is
 *  unchanged across manifests is reused as the same object: no refetch, no re-parse,
 *  and stable references for downstream memoization. */
const verified = new Map<string, unknown>();
/** Test hook: simulate a fresh client with an empty verified-file cache. */
export function clearSnapshotCache() { verified.clear(); }

<<<<<<< HEAD
/** Large files only some screens need. They load when a screen asks for them (`include`)
 *  and are then kept current like every other file. impact.json is ~2.5 MB and serves
 *  only the exposure boards inside the energy asset sheets. */
export const DEFERRED_FILES = ["impact.json"] as const;
export type DeferredFile = (typeof DEFERRED_FILES)[number];

=======
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143
/** All reads must match one published manifest; partial/mixed updates never enter React state. */
export async function loadSnapshot(previous?: Snapshot, include: ReadonlySet<DeferredFile> = new Set()): Promise<Snapshot> {
  // Pages/CDN caches can outlive a deployment. Poll a new manifest URL while
  // keeping content files addressed by their verified publication hashes.
  const manifest: Manifest = JSON.parse(await request("manifest.json", String(Date.now()), true));
  if (manifest.schemaVersion !== 1 || !/^[a-f0-9]{64}$/.test(manifest.revision) || !manifest.files) throw new Error("Unsupported data manifest");
  const revisionDigest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify(manifest.files)));
  const revision = [...new Uint8Array(revisionDigest)].map((n) => n.toString(16).padStart(2, "0")).join("");
  if (revision !== manifest.revision) throw new Error("Manifest revision integrity check failed");
<<<<<<< HEAD
  const wantImpact = include.has("impact.json");
  if (previous?.revision === manifest.revision && (!wantImpact || previous.impact !== undefined)) return previous;
=======
  if (previous?.revision === manifest.revision) return previous;
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143
  const fetchVerified = async <T,>(name: string, expected: string): Promise<T> => {
    const key = `${name}@${expected}`;
    if (verified.has(key)) return verified.get(key) as T;
    const text = await request(name, expected, false);
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    const actual = [...new Uint8Array(digest)].map((n) => n.toString(16).padStart(2, "0")).join("");
    if (actual !== expected) throw new Error("Data publication in progress or integrity check failed; retaining previous snapshot");
    const value = JSON.parse(text) as T;
    verified.set(key, value);
    return value;
  };
  const file = async <T,>(name: string, required = false): Promise<T | null> => {
    const expected = manifest.files[name];
    if (!expected) { if (required) throw new Error(`Missing required data: ${name}`); return null; }
    if (!/^[a-f0-9]{64}$/.test(expected)) throw new Error(`Invalid checksum: ${name}`);
    try { return await fetchVerified<T>(name, expected); }
    catch (error) {
      // With a previous snapshot, any failure keeps it whole (no mixed state).
      // On first load an optional enrichment must not block the core dashboard:
      // its panel renders its honest "unavailable" state instead.
      if (required || previous) throw error;
      return null;
    }
  };
  /** A deferred file requested for the first time is optional even with a previous
   *  snapshot: its failure renders that panel's "unavailable" state, nothing else. */
  const deferred = async <T,>(name: DeferredFile, had: unknown): Promise<T | null | undefined> => {
    if (!include.has(name)) return undefined;
    if (had) return file<T>(name); // loaded before: a failure keeps the whole previous snapshot
    try { return await file<T>(name); } catch { return null; }
  };
  if (previous?.revision === manifest.revision) {
    return { ...previous, impact: await deferred<ImpactFile>("impact.json", undefined) };
  }
  const [catalog, quality, forecasts, impact, cot, backtest, quotes, health, refreshStatus, nexsi, fx] = await Promise.all([
    file<CatalogFile>("catalog.json", true), file<QualityFile>("quality.json", true),
    file<ForecastFile>("forecasts.json"), deferred<ImpactFile>("impact.json", previous?.impact), file<CotFile>("cot.json"),
    file<BacktestFile>("backtest.json"), file<QuoteFile>("quotes.json"), file<HealthFile>("health.json"),
    file<Snapshot["refreshStatus"]>("refresh-status.json"),
    file<NexsiFile>("nexsi.json"),
    file<FxFile>('fx.json'),
  ]);
  if (!catalog?.series?.length || !quality?.series || catalog.generated !== quality.generated) throw new Error("Data and quality assessments are from different updates");
  const series = await Promise.all(catalog.series.map(async (entry) => {
    if (!/^[A-Z0-9_]+$/.test(entry.id)) throw new Error("Invalid catalog identifier");
    const s = await file<Series>(`${entry.id}.json`, true);
    if (!s || s.id !== entry.id || s.lastUpdated !== entry.lastUpdated || s.points?.length !== entry.count || !quality.series[entry.id]) throw new Error(`Inconsistent series: ${entry.id}`);
    validatePoints(s.points);
    if (s.points.at(-1)?.[0] !== s.lastUpdated) throw new Error(`Incorrect observation date: ${entry.id}`);
    if (s.adjustedPoints) validateAdjustedAlignment(s.points, s.adjustedPoints);
    if (s.source === "Yahoo Finance" && !s.adjustedPoints) throw new Error(`Adjusted closes unavailable: ${s.id}`);
    return s;
  }));
  if (new Set(series.map((s) => s.id)).size !== series.length) throw new Error("Duplicate catalog identifiers");
  const current = new Set(Object.entries(manifest.files).map(([name, hash]) => `${name}@${hash}`));
  for (const key of verified.keys()) if (!current.has(key)) verified.delete(key);
  // Quote-only publications leave every series file unchanged; keep the same Map so
  // series-derived analytics and chart options are not rebuilt every few minutes.
  const unchanged = previous && previous.seriesMap.size === series.length && series.every((s) => previous.seriesMap.get(s.id) === s);
  return { revision: manifest.revision, catalog, quality, forecasts, impact, cot, backtest, quotes, health, refreshStatus, nexsi, fx,
    seriesMap: unchanged ? previous.seriesMap : new Map(series.map((s) => [s.id, s])) };
}

export function quoteStatus(quote: Quote, now = Date.now()): { label: string; current: boolean } {
  const energy = ENERGY_INSTRUMENTS.find(item => item.id === quote.id);
  if (energy) { const state = energyQuoteState(quote, energy, now); return { label: state.label, current: state.state === 'recent' }; }
  const age = (now - Date.parse(quote.observedAt)) / 60000;
  const checkAge = (now - Date.parse(quote.checkedAt)) / 60000;
  if (quote.status === "retained") return { label: "Update failed · last quote retained", current: false };
  if (![age, checkAge].every(Number.isFinite) || age < -1 || checkAge < -1) return { label: "Invalid timestamp", current: false };
  if (scheduledUsMarketOpen(now) || now >= Date.parse(quote.sessionStart) && now < Date.parse(quote.sessionEnd)) {
    return age <= 15 && checkAge <= 15 ? { label: "Quote within 15 min", current: true } : { label: "Delayed · exceeds 15 min", current: false };
  }
  // A previous session's end cannot establish whether today's exchange is closed.
  if (age <= 15 && checkAge <= 15) return { label: "Recent quote · outside reported session", current: false };
  return { label: "Last reported quote · session closed or feed delayed", current: false };
}
