# NexusQ — working notes for Claude

NexusQ is a static market-intelligence SPA (Nexus Signal MVP) by Gygante Quantitative
Systems, deployed to **nexus.gygante.com** via GitHub Pages from this repo
(`cs-ox-wolf3794/nexusq`, branch `main` = production).

## Commands

```bash
npm run dev                    # dev server, port 5173 (or .claude/launch.json "nexusq-dev")
npx tsc -b && npm run build    # type-check + production build (dist/)
node scripts/refresh-data.mjs  # refresh all data + forecast snapshots into public/data/
```

## Architecture in one paragraph

No backend. `scripts/refresh-data.mjs` snapshots ~24 series (FRED keyless CSV, Yahoo
Finance chart API — server-side only, World Bank, IMF WEO; EIA STEO if `EIA_API_KEY` set)
plus model forecast fans into `public/data/*.json`, committed to git. A GitHub Actions
cron (`refresh-data.yml`, weekdays 06:20 UTC) re-runs it and pushes, which triggers
`deploy.yml` (Pages). The React 19 + TypeScript + ECharts 6 SPA loads those JSONs and
computes everything client-side: transforms and correlations (`src/lib/transform.ts`),
signals (`src/lib/signals.ts`), rendering (`src/components/`). Full details:
`docs/TECHNICAL.md` (docs/ is **gitignored** — internal strategy lives there, never
commit it).

## Hard rules (project conventions — do not violate)

- **Never add a dual-axis chart.** Mixed units go through transforms (indexed/z-score/YoY).
- **Color follows the entity**: selected series keep their `--series-N` slot via the
  persistent slot map in `App.tsx`; never repaint survivors on selection change.
- Palette = validated reference dataviz palette in `src/theme.css` (light+dark via
  CSS custom properties + `data-theme`); read tokens with `readTokens()`, never hardcode
  hex in components. Severity/status always renders color + icon + label, never color alone.
- Correlations on **log-returns, never levels** (differences for series that can be ≤ 0).
- Forecast honesty: fans are P10–P90 with damped drift — the band is the product. Every
  projection view keeps the "not investment advice" caption. "Data through" vs
  "refreshed" stay separate in the header stamp.
- The repo is **public**: no keys in code (EIA key = env/Actions secret), no strategy
  content outside `docs/`, `public/CNAME` must stay (custom domain).
- ECharts: options rebuilt via `useMemo` keyed on `themeMode`; helper series are
  name-prefixed `__` and filtered from legend + tooltip. No `inside` dataZoom (hijacks
  page scroll) — slider only.
- Mobile: verify at 375px before calling UI work done (grid tracks need `minmax(0,1fr)`;
  the page must never scroll horizontally).

<<<<<<< HEAD
## Session 10b (2026-12-08): **3.1.1**, second round of test-user feedback

- Markets rows: `.market-group` is a size container. At ≥720px (`@container`) rows add 1-year range, 1-year change and date (`trailingYear()` in lib/markets.ts). Don't re-cap the list width; e2e checks it fills ≥85% at 1280px.
- Interactive cue: `--hover-wash`/`--press-wash` plus an inset 3px accent bar; focus-visible shows the same cue. New theme tokens: `--rail-bg`, `--rail-edge`, `--sheet-edge`. Reuse them for new chrome.
- Today's h1 is the date (sr-only "Today, " prefix), because the top bar already shows "Today". The h1 is now the LCP element; keep it static text that doesn't depend on data.

## Session 10 (2026-12-08): **3.1.0**, the first round of test-user feedback — read this first

What changed:
- Hover and tap cues: `.pressable.has-chevron`, with lift and glow on hover.
- Label hierarchy in `ui/Figures`:
  - SeverityPill = `pill-solid` (uses `--on-status`);
  - TonePill `variant="outline"` = track record, `soft` (default) = temperature band;
  - `Tag` = family or id.
- Filters: `ui/FilterChips`; Markets `group` (default energy); Alerts `af` (severity ids plus `familySlug()`).
- Sheet tabs: `ui/Tabs` with `TabPanel`; URL key `tab`.
- Alerts use `SignalRow` (details/summary); Today keeps `SignalCard`.
- Pointer glow: `app/usePointerGlow.ts` plus the `.glow` class. Never put `.glow` on chart containers.

Rules:
- `group`, `af` and `tab` are screen-scoped: `scopeKeys()` in workspace.ts drops them when you navigate elsewhere. Add any new screen-only URL key there.
- Page-length budgets live in e2e (`LENGTH_BUDGET`). Loading placeholders must match loaded heights: Today CLS hit 0.27 when they didn't.
- Keep a text block above the data on Today. Hiding `.page-description` pushed LCP from 2.9 s to 4.0 s, because the largest paint became data-driven.
- Not done from the feedback, and deliberately out of 3.1: tornado chart, correlation network and attribution waterfall (Phase 4), and Sankey (no flow data; rejected).

## Session 9 (2026-12-08): Phase 3 shipped as **3.0.0** (before Phase 2, agreed)

The new layout has five workspaces: **Today · Markets · Companies · Alerts · Me**. Phase 2 (measure and observe) is next. The plan's Phase 3 summary has the details and the remaining items.

- **Routes**: `today` · `markets/{overview,compare}[&asset=ID]` (asset sheet) · `companies/{explain,screen,projects,evidence}` · `alerts/{inbox,validation}` · `me/{overview,status,methods}`. `LEGACY_PAGES` in `src/lib/workspace.ts` maps every 2.x link (`#s=` → markets/compare, `&page=methodology` → me/methods, …). Never break an old link; add a mapping and a test.
- **Layout**:
  - `src/app`: Shell, useUrlState (pushState + adopt, no synthetic hashchange), SnapshotProvider + `useSnapshot()`, AppErrorBoundary, watchlist store.
  - `src/ui`: Button, Sheet/InfoButton (native `<dialog>`), Figures (Delta, HeroNumber, SeverityPill, TonePill, Sparkline), Icon.
  - `src/workspaces`: one file per workspace.
  - `src/lib` stays pure. A lint rule bans DOM globals there; `preferences.ts` is exempt.
- **CSS**: `src/styles/index.css` puts the old files in `@layer legacy` and `src/styles/app.css` in `@layer v3`, so v3 wins without specificity hacks. Keep these in v3:
  - Radius tokens `--r-sm/--r-md/--r-card/--r-pill`.
  - Breakpoints 480/760/1100.
  - New color tokens (`--card`, `--nav-bg`, `--scrim`, `--shadow-*`, `--delta-down`) in theme.css, defined for both themes.
  - Status and entity text mixed 70% toward `--text-primary` (AA contrast). Pure hue only on borders, bars and swatches.
- **Gotchas**:
  - A lazy child inside a `RetainedView` suspends the whole workspace; give it its own `<Suspense>`.
  - `.sr-only` inside a scroll container needs `position: relative` on the container, or the page scrolls horizontally.
  - Data load starts after the first-contentful-paint entry (SnapshotProvider). Don't move it earlier: Lighthouse LCP went from 3 s to 12 s.
  - `impact.json` is deferred: call `require("impact.json")` from the screen that needs it.
- **i18n**: new strings go in `src/lib/locales/nb-v3.json`. The spread order means older reviewed keys win. Dynamic strings use `{0}` templates.
- **PWA**:
  - Icons are PNGs in `public/icons`. The manifest is base-relative.
  - `src/sw/sw.template.js` becomes `dist/sw.js` via the Vite plugin in vite.config.ts. It is registered in production builds only.
  - Data is cached cache-first by `?v=<sha256>`; the manifest is network-first.
  - Bump nothing by hand: the shell cache name hashes the precache list.
- **Tests**:
  - `src/test/*.test.tsx` run under jsdom (`// @vitest-environment jsdom`; cleanup in `src/test/setup.ts`).
  - `e2e/smoke.spec.ts` runs with Playwright against `vite preview`: 10 routes × 375/1280 × dark/light, axe, legacy links, PWA. **Run `npm run build` first.**
  - Locally the pinned Chromium may be missing. Set `PW_CHROME` to any installed chrome.exe (e.g. `%LOCALAPPDATA%/ms-playwright/chromium-1255/chrome-win64/chrome.exe`).
  - CI runs format:check, Playwright and the report upload.
- **Prettier** is scoped to the 3.0 modules (`npm run format`). The whole-repo reformat is still pending as its own commit, with `.git-blame-ignore-revs`.
- **Verified**: tsc, lint, format, 361 vitest, 56 Playwright, Lighthouse mobile Perf 91–93 / A11y 100 / BP 100, installable (0 errors), offline reload OK. **Not yet verified in production**: the service worker on nexus.gygante.com and mobile installs.

## Session 8 (2026-12-08): improvement plan Phase 1 — DONE, uncommitted
=======
## Session 8 (2026-12-08): improvement plan Phase 1 — DONE, uncommitted — read this first
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143

The app now has 4 workspaces (NexSum home, NexSI, Nexus Signal, Evidence & methods),
EN/NB locales, NOK display, 5-min quote refresh (12–24 UTC weekdays) + Cloudflare
watchdog. Sections below about August are history. The working plan lives in
`plans/revolut-of-market-intelligence.md` (**gitignored**, like docs/) — read it first.

Phase 1 changes (all verified: tsc, oxlint, 327 tests + coverage floor, build, browser):
- **Data loading**: `snapshot.ts` caches verified files by `name@sha256`; only changed
  files are fetched; hashed URLs are browser-cacheable (manifest stays no-store);
  `seriesMap` identity is reused when no series changed. Optional files failing on
  FIRST load → null, not a dead dashboard.
- **Memo rule**: never key analytics/chart memos on the 60 s `now`; key on the OUTCOME
  of time gates (`eligibleKey`, `fxActive`, …). `EChart` `zoomKey` keeps slider zoom
  across data refreshes.
- **Bundles**: ECharts is tree-shaken via `src/lib/echarts.ts` — register any new
  chart/component there (ECharts silently ignores unregistered ones). NB dictionary is
  a lazy chunk: `loadLanguage()` (main.tsx awaits it before first render).
- **Tokens**: `theme.css` is the ONE color/type token source (the old duplicate in
  research-system.css was the one actually rendering; values kept). Spacing/radius/
  layout tokens live in workspace.css. Heatmap ramp = `--diverge-neg/-neg-soft/-pos-soft/-pos`.
- **Signal engine 2026-12-08.1** (Methodology change log has before/after backtest):
  latestZ excludes the latest point from its baseline; seasonalZ picks prior-year peers
  by elapsed time; Δρ uses one return basis; `computeSignals(all, asOf)` — asOf required.
- **Pipeline**: per-scope concurrency (`nexusq-data-quotes|full`); publish via
  `scripts/commit-data.sh` (re-apply this run's files on latest main, rebuild+validate
  manifest, retry push) — never reintroduce `git pull --rebase` there. Actions pinned by
  SHA + Dependabot; pypdf hash-pinned (`scripts/requirements-refresh.txt`). Deploys
  coalesce (`cancel-in-progress: false`). New secondary series may be absent on first
  fetch; health.json ignores stale-only flags (`staleSeries`).
- **Watchdog**: cancels stalled runs and re-dispatches; optional `ALERT_WEBHOOK_URL`
  Worker secret for alerts. Needs `npx wrangler deploy` in ops/refresh-watchdog to go live.
- **Exchange calendar**: reviewed coverage is `CALENDAR_COVERAGE` (2026–2028); a test
  fails 12 months before it ends — extend EARLY/CLOSED + the range together.
- CI now runs `npm run lint` and `vitest --coverage` (floor in vite.config.ts).

## Session 7 (2026-08-03): refresh-data.yml failure — FIXED, uncommitted

**Symptom**: refresh-data.yml run failed, exit code 1 at step `node scripts/refresh-data.mjs`;
commit + deploy skipped, so the daily refresh silently stopped shipping.
**Root cause**: the impact.json / cot.json guards set `process.exitCode = 1` on a
coverage shortfall. On 2026-08-03 the **World Bank API was flaky** (country GDP fetches
timed out → 9/13 countries, below the 80% guard), so impact aborted with exit 1 — even
though ALL 24 core series + forecasts + quality + cot refreshed fine. A transient outage
of a *secondary annual enrichment* was sinking the whole pipeline and blocking deploy.
**Fix** (scripts/refresh-data.mjs only): impact + cot are now skip-and-keep on shortfall
(warn, keep last good file, **no exitCode**); the oilAnnual fallback + worldGdp fetch are
wrapped so a timeout can't hard-crash; World Bank calls use a gentler retry profile
(`get(url, json, {retries:2, timeout:15000})`) so a WB outage caps the impact phase at a
few minutes, not ~an hour. **Only ONE fatal path remains**: the core-catalog <80% guard
(`process.exit(1)`, line ~234) — correct, we must not commit garbage core data.
Verified locally: exit 0 with WB flaky (impact skipped/kept) AND healthy (12/13 written).
**Rule going forward**: secondary enrichments (impact, cot, and future ones) must NEVER
set a nonzero exit code — only genuine core-data failure may fail the run.
**Next**: user commits + pushes the fix, then may manually dispatch refresh-data.yml to
ship today's skipped refresh (`gh workflow run refresh-data.yml` / Actions UI). World Bank
batch-fetch (39 calls → 3 via `country/A;B;C/…`) is a noted follow-up (untested — WB was
down at fix time).

## CURRENT STATE (end of session 6, 2026-08-02) — read this first

Live, self-updating, verified at **https://nexus.gygante.com**. Everything through
session 6 is **committed and pushed** (last commit `459f65c`, tree clean). The
weekday cron refreshes data, runs QC, writes the daily ledger, and redeploys unattended.

**Dashboard sections** (top to bottom): market-pulse KPI strip · question presets +
shareable links · cross-asset overlay (26-series catalog incl. EIA weekly fundamentals;
projections = model fans / EIA STEO / IMF WEO) · correlation matrix · live signals
(dislocation / momentum / correlation-regime / **inventory divergence**) · **market
state** (percentile conditions incl. CFTC COT) · **validation** (event-study backtest,
nulls published) · equity impact (Energy Beta board) · sovereign impact (Frisch–Waugh
GDP betas) · in-app **Methodology** page (own change log). Mobile-first (P0+P1 UI done).

**Data files** in public/data/: per-series JSON + catalog.json, forecasts.json,
impact.json, cot.json, quality.json, backtest.json, history/YYYY-MM-DD.json (+ index).
**Sources**: FRED, Yahoo, World Bank, IMF (keyless) + EIA (key = Actions secret, STEO +
weekly inventories) + CFTC COT (keyless Socrata). 31 vitest tests, CI green.

**Libs**: transform.ts, signals.ts (+ seasonalZ), beta.ts, state.ts, backtest.ts.
**Internal docs** (gitignored): TECHNICAL / DOMAIN / VALUE / STRATEGY / UI-BACKLOG.
**Next**: verify EIA weekly series live in production post-cron (open item 0); then
Trust Phase 2 (calibration scoreboard, ~Oct) or UI P2 (UI-BACKLOG.md) or landing-page link.

## State as of 2026-07-31 (end of session 1)

**The platform is live, self-updating, and verified at https://nexus.gygante.com.**
Full Signal dashboard (KPI strip, overlay + projections + range slider, correlation
matrix, signal cards, light/dark, responsive). `EIA_API_KEY` repo secret is configured:
Brent/WTI/Henry Hub show **EIA STEO forecasts** (18 monthly points to Dec 2027, dashed
line + circle markers, verified rendering in production); other series use model fans;
GDP uses IMF WEO.

**Automation gotcha (found + fixed):** pushes made by a workflow with `GITHUB_TOKEN`
do NOT trigger `on: push` workflows — the refresh cron committed data but the site never
redeployed. Fix in `refresh-data.yml`: explicit `gh workflow run deploy.yml` dispatch
after a data commit (needs `permissions: actions: write`). The chain
refresh → commit → dispatch deploy is verified working end-to-end.

## Session 2 (2026-07-31, evening): intelligence layer

Ingested three internal docs (extracts in scratchpad; originals on user's machine/SharePoint):
Mariano's mask-based PBO paper (toxicity scores localize search fragility), his Quant
Developments deck (percentile-condition state models on energy futures + ConvLSTM tanker-flow
model, all PBO/DSR/WFO-validated), and Nexus.docx (Energy Beta/α/shock metric definitions +
Artem's "only slow-priced correlations are products" constraint). Synthesis + workflow map:
`docs/DOMAIN.md` §5.

Built: **Equity impact (Energy Beta board)** — ~15 energy-exposed stocks (impact.json),
rolling 90d β/α/R² vs Brent/WTI/HenryHub (`src/lib/beta.ts`), β-trend sparklines, shock
slider (first-order β×shock). **Sovereign impact** — GDP β to oil for 6 exporters + 6
importers + US, **Frisch–Waugh controlled for world GDP growth** (naive version printed
positive β for every country — COVID common shock + oil procyclicality; never regress
GDP on oil without the cycle control). Long-history annual oil averages in
impact.oilAnnual (FRED Brent preferred, Yahoo CL=F fallback); partial r and n always
displayed. World Bank fuel-export / energy-import intensity as mechanism columns.

Guidance layer: question presets (`PRESETS` in App.tsx — curated overlay states behind
question chips) + shareable view links (state ↔ URL hash: initializers on fresh load,
`hashchange` listener in-app, replaceState on change; "Copy view link" with clipboard →
execCommand → prompt fallbacks). Units audit done (USD/EUR, USD/share, USD/tonne, VIX
pts) — fixed in pipeline config AND patched into committed JSONs.

UI navigation layer: sticky section jump-bar (`SectionNav`, anchor ids kpis/overlay/
correlations/signals/equity-impact/sovereign-impact, `.anchor-target` scroll-margin),
cross-widget CTAs (`.cta-link`; signals carry `seriesIds` and "View in overlay" loads
them via `viewInOverlay`), and a per-widget `Freshness` badge (icon+label+date, cadence
aware: daily/monthly/annual) — every card header shows its own data vintage. Reuse
`Freshness` for any new widget.

Pipeline hardening from tonight's FRED outage: all fetches carry AbortSignal 30s
timeouts, and a mostly-failed run (< 80% series) ABORTS without touching
catalog.json/forecasts.json/impact.json — a degraded run must never overwrite good
committed data. (Also: `node script | tail` masks exit codes — don't.)

## Session 3 (2026-08-02): trust roadmap Phase 1 — DONE, uncommitted

Built: **QC layer** (quality.json every refresh: staleness w/ cadence-aware limits +
per-series overrides {DXY,EURUSD}=16d, gaps, 5σ spikes, sanity ranges, history-shrink;
header QC chip + ⚠ on flagged picker chips — thresholds tuned so only ABNORMAL flags).
**Daily trust snapshots** (scripts/snapshot-signals.ts via tsx, wired into
refresh-data.yml after npm ci: history/YYYY-MM-DD.json = signals + forecast digest at
7/30/90d horizons + spot anchors; history/index.json; first record 2026-08-02).
**CI** (ci.yml: tsc+vitest+build; 21 tests in src/lib/__tests__ incl. synthetic
Frisch–Waugh economy; badges in README). **Methodology page** (Methodology.tsx,
nav+footer links, hash `&page=methodology`, includes change log — UPDATE IT with any
formula change). devDeps added: tsx, vitest. oilAnnual auto-upgraded to FRED Brent
(FRED recovered; fallback logic verified both ways).

## Session 4 (2026-08-02, late): signal backtesting — DONE, uncommitted

Built per the spec: `src/lib/backtest.ts` (pure, 3 tests) + `scripts/backtest-signals.ts`
(npx tsx, ~20s) → backtest.json → Validation section (id=validation, in SectionNav,
cross-linked from Signals card) + Methodology backtest section + change-log rows.
computeSignals gained `asOf` param + numeric `metric`/`aux` (non-breaking).

**FINDINGS (recorded 2026-08-02, thresholds NOT tuned — do not "fix" these numbers):**
1120 episodes since 2015. Aggregate hit rates ≈ baseline for ALL families (honest nulls,
published). Real structure: dislocation severity-monotone (watch 47.5% n=692 / elevated
48.1% n=27 / extreme 72.7% n=11, mean move +13.2%); dislocation 60-obs mean move +2.0%
CI>0 (asymmetric payoff, not hit-rate); momentum clean null (badges describe state, don't
forecast); corr-regime shifts TRANSITORY (revert to old ρ 57.5%) → alerts mean "hedge
ratios unstable", not "new normal" (interpretation refined in UI copy, no formula change).
Any future threshold tuning = snooping → Methodology change log with pre-change results
preserved. Strategy backtests still later-only (full CSCV/PBO + DSR + WFO stack).

## Session 5 (2026-08-02): UI backlog + P0 mobile batch — DONE, uncommitted

Created **docs/UI-BACKLOG.md** (P0/P1/P2 + Done log — keep it updated as UI work lands).
Built P0: (1) mobile nav consolidation — roadmap product buttons hidden <700px, presets
behind "Start from a question ▾" disclosure (auto-close on pick), tighter section-nav;
(2) `.stack-wrap`/`.stack-sm` + `data-label` stacked-card table pattern <600px applied to
Energy Beta / Sovereign / Validation tables (REUSE for any new data table; Methodology
reference tables stay scrollable); (3) correlation matrix hides cell labels <480px via
resize-aware `useCompact` hook (width as state — render-time innerWidth reads go stale).
Verified 375px + desktop, no horizontal scroll anywhere, build+types clean.

P1 batch also DONE same session (specs + Done log in UI-BACKLOG.md): Skeleton.tsx
(loading = `undefined` state → skeleton, `null` = failed → honest message; shimmer
gated on prefers-reduced-motion), 150ms micro-transitions (reduced-motion gated),
masthead tagline hidden <600px + 3px gradient brand rule via body::before,
three-line structured footer. Next UI work: P2 in UI-BACKLOG.md (PWA manifest +
icons, glossary tooltips, "How to read this" toggles, mini-tour).

## Session 6 (2026-08-02, late): intelligence queue — Market State + Inventory Divergence, uncommitted

**Market State Score** (descriptive percentile conditions, NOT a trading signal —
deliberately distinct from Mariano's proprietary trading rules): `src/lib/state.ts`
(percentileOf + trend/vol/dollar/positioning conditions, ~3y lookback, composite bands
headwinds/mixed/constructive) + MarketState card (id=market-state, in SectionNav).
Positioning = CFTC COT managed-money net/OI via keyless Socrata API → cot.json in the
pipeline (WTI 067651, HENRYHUB 023651, BRENT 06765T = thin NYMEX Last Day proxy — outright
ICE Brent COT is NOT in the CFTC dataset; caveat shipped in UI+Methodology). First live
reading was coherent: Brent "Headwinds 29" (95th-pct vol + crowded 87th-pct longs after
the spike), WTI light 11th-pct, HH net short.

**Inventory Divergence** signal family: `seasonalZ()` in signals.ts (same-calendar-window
±15d vs prior 5y — plain trailing z would flag every summer) crossed with price dislocation
z; fires only on TENSION (glut+rich / tight+cheap). Data: EIA weekly series (key-gated like
STEO — USCRUDESTOCKS WCESTUS1 → million bbl, USGASSTORAGE NW2_EPG0_SWO_R48_BCF → Bcf), new
catalog category "fundamentals" (type+labels+picker order updated). **Locally absent (no
key) — the cron populates them automatically on the next weekday run; verify then.**
Family is auto-excluded from the backtest (weekly primary → daily filter) + noted as
unvalidated in ValidationPanel + Methodology. Ledger records it automatically once live.
Tests: 31 passing (state percentiles, crowding orientation, seasonal z, tension logic).

**Open items (next session):**
0. Verify post-cron: USCRUDESTOCKS/USGASSTORAGE in production catalog + picker
   (Fundamentals row), QC clean, any Inventory divergence signals sane, cot.json fresh.
-1. TRUST Phase 2 (~Oct, needs ~60d history): calibration scoreboard from
   history/*.json (spot anchors vs digest quantiles); 95% CIs on betas; public
   data-lineage page. Phase 3: PBO/DSR-style validation badges per signal family;
   cross-source Brent check (FRED vs Yahoo BZ=F); source-outage banners; Mariano
   methodology review.
0. Workflow queue from the doc synthesis: Market State Score (percentile conditions —
   vol/trend/DXY free, CFTC COT free); Inventory Divergence (EIA key live); validation
   badges per signal (→ eventually PBO/DSR from outcome history); EUA↔steel pilot needs
   ICE carbon data; Flow Intelligence/NDI + Sentiment Pulse need Rystad AIS / news NLP.
1. Medium-impact UI batch (agreed, not started): loading skeletons, micro-transitions,
   gradient masthead polish, footer lockup, PWA manifest + icons (installable).
2. Smaller UI: hide correlation-matrix cell labels < 480px; hide masthead tagline < 600px.
3. "Open the platform →" button on the gygante.com landing page (separate repo
   `cs-ox-wolf3794/gygante.com`).
4. EIA weekly inventories (same key, `/v2/petroleum/stoc` routes) → Inventory Divergence
   signal from the strategy's signal family.
5. Later: forecast calibration scoreboard from `forecasts.json` git history; rolling-beta
   upgrade of Energy Beta; `echarts/core` tree-shaking (bundle ≈ 437 KB gzip); first tests
   (pure functions in `src/lib/`); consider publishing DOMAIN.md §3–4 as an in-app
   Methodology page.

**Decision (2026-07-31): no password gate.** The MVP stays open on purpose — it's the
proof-of-methodology / marketing artifact, and client-side gating on a public repo is
security theater anyway. Revisit when proprietary content lands: the real path is
Cloudflare Pages (private repo) + Cloudflare Access (free ≤ 50 users, email OTP), same
domain, ~1h migration.

Working habit: the user runs git themselves (`gh` CLI not installed) — hand them runnable
command blocks, and remember the data bot commits to `main`, so `git pull --rebase` before
any local commit.
