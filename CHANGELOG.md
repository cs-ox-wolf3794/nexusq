# NexusQ releases

<<<<<<< HEAD
## 3.1.1 — 2026-12-08

Second round of test-user feedback: four layout and contrast fixes. No analytics, data or URL changes.

- **Markets uses the full width.** On desktop the market list is no longer capped at 760 px. When the list card is at least 720 px wide it gains columns for the 60-observation trend, the 1-year low–high range with the latest value marked, the 1-year change, and the date of the latest value next to the daily change. The 1-year change is in percent for positive price levels, percentage points for rates, and the series' own unit for series that can be zero or negative. "All" shows two group cards side by side in the compact layout. Phones are unchanged.
- **Clearer hover, focus and press states.** Everything with a "›" (market rows, temperature tiles, watchlist cards, alert rows) now shows a tinted background, a 3 px accent bar on the left, an accent-coloured title, and a chevron that brightens and slides. Keyboard focus shows the same cue, and pressing shows a deeper tint. Motion is off when reduced motion is set.
- **A shorter Today header.** The top bar already says "Today", so the heading is now the date ("Tuesday, December 8"); screen readers still hear "Today" first. On wide screens the one-line description sits beside the heading, so the header is a single 41 px line at 1600 px wide instead of three stacked lines.
- **Panels stand apart from the page.** The navigation rail has its own surface, a stronger edge and an accent bar on the current page, in both themes. The market details panel has a lit edge and a deeper shadow; on phones the bottom bar and sheets get the same edge.

Validation: format, types and lint clean; 370 unit tests; 84 Playwright tests (including a new check that Markets fills at least 85% of the content width at 1280 px); Lighthouse mobile Performance 91–92, Accessibility 100, Best practices 100, LCP 3.0 s, CLS 0.022.

## 3.1.0 — 2026-12-08

Changes from the first round of test-user feedback: clickable things look clickable, labels are easier to tell apart, long lists can be filtered, and pages are much shorter. Data, analytics and the signal engine are unchanged from 3.0.0.

### Clearer to use

- **Hover and tap cues.**
  - Tiles, cards and market rows show a "›" arrow, so they look clickable on phones as well.
  - On desktop they lift slightly and highlight on hover.
- **Distinct label types.** Colour, icon and text still appear together, and contrast meets WCAG AA in both themes.
  - Severity is a solid pill.
  - Track records are an outlined badge.
  - Market-temperature bands keep a soft tint.
  - Signal families and market IDs are plain text tags.
- **Filters, saved in the link.**
  - Markets has a group filter: Energy (the default), Commodities, Equities, FX, Macro or All.
  - Alerts filters by severity and by signal family, and the two combine. Chips show counts, and choices that would show nothing are disabled.
  - The filter row stays visible while you scroll.

### Shorter pages

Height in screens, phone (375px) → desktop (1280px):

| Page | 3.0 | 3.1 |
| --- | --- | --- |
| Today | 5.8 → 3.6 | 3.8 → 3.4 |
| Markets | long list of five groups | 1.7 → 1.2 |
| Alerts | 8.7 → 3.7 | 3.7 → 2.2 |

- **Today**
  - The temperature scores sit in one row on phones, with a single "Inputs through" date.
  - Top signals and insights swipe sideways on phones.
  - Three insights are shown by default, with "Show all insights" for the rest.
  - Each insight's interpretation sits behind "Interpretation and limits".
  - Research steps and checkpoints are folded into one section.
- **Market sheet:** the price and chart stay on top. Signals, market state, β to Brent and exposure are now tabs, kept in the link.
- **Alerts:**
  - Each signal is a one-line row (severity, subject, family, value) that expands to show the detail, date, track record and actions.
  - Track records are a single row of badges, with the explanation behind ⓘ.
- **Phones:** Save view and Copy link become icon buttons in the page header.
- The market-state chips on Markets are gone. Each energy row now shows its state inline.

### Dark mode

- Deeper page background with a faint light gradient, and cards with a lit top edge.
- On desktop, a soft glow follows the pointer across tiles and cards.
  - It is decorative only and never drawn over charts or figures.
  - It is off for touch, coarse pointers and reduced motion.
  - It uses one listener, updated at most once per frame.

### Validation

- **Passing:**
  - type checks, lint and formatting;
  - 369 unit and component tests: URL filters and tabs, tab keyboard navigation, filter chips, label variants;
  - 80 Playwright checks: every route at both widths in both themes with axe; new page-length budgets; filter, row and sheet-tab behaviour.
- **Lighthouse mobile** (three runs): Performance 89–92, Accessibility 100, Best Practices 100.
  - Layout shift fell from 0.028 in 3.0 to 0.017: loading placeholders now match the loaded size of the hero, watchlist and top signals.
  - Today's description line stays visible on phones. Hiding it made LCP wait for data.

## 3.0.0 — 2026-12-08

A new layout and design system across phone, tablet and desktop. NexusQ is now organised as five workspaces: **Today, Markets, Companies, Alerts and Me**. It can be installed as an app and opens offline with the last verified data. Data sources, analytics, signal engine 2026-12-08.1, hosting and attribution models are unchanged from 2.1.4.

### New layout

- **Today** opens with *Market temperature*, which shows where Brent, WTI and Henry Hub each sit in their own three-year history. Below it are a swipeable row of your watchlist markets and companies, the three strongest current signals, and the NexSum insights feed. The former full research desk disclosure is removed; its sections now live in their own workspaces.
- **Markets** lists every market by group (energy, commodities, equities, FX, macro), each with its latest value, daily change and sparkline. Opening a market shows a sheet with:
  - the price, with a 1Y–All range control and the observed range;
  - its chart with the P10–P90 fan or external forecast, captioned "not investment advice";
  - its active signals and, for Brent, WTI and Henry Hub, the market state;
  - its β to Brent, with an approximate 95% interval;
  - "Compare with…".

  The equity and sovereign impact boards now sit inside the oil and gas sheets. The cross-asset overlay and correlation matrix are under **Markets → Compare**.
- **Companies** is the former NexSI investigation, unchanged in method.
- **Alerts** is a signal inbox grouped by severity. Above it, each signal family has a track-record badge derived only from the published event-study backtest. Badges read *above baseline*, *higher in a small sample*, *no demonstrated edge*, *not yet backtested* or *pending*, and each opens the full validation.
- **Me** holds the watchlist, saved views, language, currency, theme and density settings, data status and the methodology.
- Navigation is a bottom tab bar on phones and a left rail from 761px. The top bar is now just the logo, search, one status control and Me.
- The status control is quiet while every check passes: a dot and "Refreshed N min ago". When a data exception is active, it expands to colour, icon and label.
- Each screen keeps its main caveat one tap away behind ⓘ. Projection views keep the "not investment advice" caption.

### Links from earlier versions

Every earlier shared link opens the equivalent view:

| Earlier link | Opens |
| --- | --- |
| `#s=…` overlay links | Markets → Compare |
| `&page=methodology` | Me → Methods |
| NexSum and NexSI links | Today and Companies |
| Dashboard pulse, compare, impact and validation views | Markets, Markets → Compare, the Brent sheet, Alerts → Track record |

### Design system

- **Radii:** 8px controls, 16px cards, pills.
- **Buttons:** one component in primary, secondary and ghost styles.
- **Numbers:** hero figures use tabular IBM Plex Sans at 32–48px; monospace is kept for tables. Changes show ▲/▼ with screen-reader text.
- **Severity and status:** colour, icon and label together, with text contrast meeting WCAG AA in both themes.
- **Theme:** dark is the default for new visitors; a saved light preference is kept. The browser chrome colour follows the theme.
- **Motion:** only when the system allows it. Press feedback, 200ms sheets, count-up hero figures and snap-scrolling carousels.
- **Breakpoints:** 480 / 760 / 1100. Earlier styles now sit in a lower CSS cascade layer under the 3.0 layer.

### App, offline and performance

- **Install:** PNG icons (192, 512, maskable 512, Apple 180) and a base-aware manifest. Chrome reports no installability errors.
- **Service worker:** precaches the app shell. Data files are addressed by checksum, so they are cached indefinitely, and every file is still integrity-checked in the app. The publication manifest is fetched from the network first, falling back to the last verified copy when offline.
- **Faster first load:**
  - Workspaces other than Today, the search dialog and the NexSum feed load on first use; the entry bundle drops from 361 KB to 255 KB.
  - The two interface fonts are preloaded.
  - The data load starts after the first contentful paint.
  - Lighthouse mobile on the local production build: Performance 91–93, Accessibility 100, Best Practices 100 (three runs).

### Engineering

- `App.tsx` is split into URL-state, snapshot-provider and app-level error-boundary modules. Shared UI lives in `src/ui`, workspaces in `src/workspaces`.
- Large impact data (`impact.json`, about 2.5 MB) loads only when an energy sheet's exposure section opens.
- A lint rule keeps `src/lib` free of browser globals.
- Prettier formats the 3.0 modules and is checked in CI. Older files keep their formatting until a separate whole-repository pass.
- New tests:
  - Component tests (jsdom) cover URL-state round trips and earlier links, keyboard navigation in tabs, severity shown as colour + icon + label, and the projection caption.
  - A Playwright smoke suite runs every route at 375px and 1280px in both themes. It asserts no horizontal page scroll, no console errors and no serious or critical axe accessibility violations, and checks the earlier-link redirects, navigation, the asset sheet and the PWA files.
  - CI runs both suites and uploads screenshots.

### Validation

- **Passing:** type checks, lint, formatting, 361 unit and component tests above the coverage floor, data-contract validation, the production build and 56 Playwright checks.
- **Offline:** a reload while offline rendered Today from the cached verified snapshot.
- **Not yet verified in production:** the service worker on the custom domain and the first installs on iOS and Android. This entry will be updated after deployment.

=======
>>>>>>> 7d72a61c8a71291b576561216eb98ae614f94143
## 2.1.4 — 2026-12-08

Faster repeat loads, steadier charts during data refreshes, a corrected signal estimator and more reliable unattended publishing. Free sources, hosting and attribution models are unchanged.

### Faster and steadier

- Data loads incrementally. After the first visit, the app downloads only the files whose checksums changed since the last publication. Those files are cached by the browser under their content hash; only the publication manifest is always fetched fresh. An unchanged refresh no longer recomputes or redraws the analysis.
- Chart zoom is kept across automatic data refreshes. Selecting different series or a different transform still resets it.
- Analytics no longer recalculate every minute. They update only when the data changes or a time gate changes outcome, such as model eligibility, positioning freshness or the display exchange rate expiring.
- A smaller application bundle: charts now include only the chart types the app uses, and the Norwegian dictionary loads only when Bokmål is selected.
- An optional data file that fails on first load now leaves that panel empty with its message instead of blocking the whole dashboard. Required files and later refresh failures still surface as before.
- Consolidated the color tokens into a single source. The light and dark correlation heatmap ramp now comes from theme tokens instead of fixed colors. Rendered colors, radii and layout are unchanged.

### Signal methodology (engine 2026-12-08.1)

- Dislocation z-scores no longer include the current observation in their own baseline. Including it shrank extreme readings toward zero. The baseline is now the preceding 252 observations.
- Inventory divergence compares the current week with the same window in prior years by elapsed time, fixing peer selection around the turn of the year.
- Correlation-regime shifts compute the short and long correlations on one shared return basis, so a basis switch can no longer register as a regime change.
- Signals are always evaluated at an explicit as-of date.
- The event-study backtest was rerun with unchanged thresholds, and the before/after results are in the Methodology change log. Dislocation episodes went from 577 to 582. The severity ordering held: extreme dislocations moved on 69.2% of occasions (n=13), against 71.4% (n=14) before. The 60-observation mean move is +2.32% (95% CI 0.52–4.21%), against +2.16% (0.39–4.00%) before. Momentum and correlation-regime results are unchanged; their aggregate hit rates remain near baseline, as previously published.

### Unattended publishing

- Quote and full refreshes now run in separate queues, so a five-minute quote check can no longer displace a waiting full refresh. Overlapping runs publish without conflicts: each re-applies only its own changed files onto the latest published data, rebuilds and validates the manifest, and retries the push with backoff. It never force-pushes.
- Deployments queue instead of cancelling each other, so a later publication can no longer interrupt one in progress.
- The Cloudflare backup now cancels a refresh run stuck in the queue before dispatching a replacement. An optional alert webhook reports failures and stale quotes at most once every 30 minutes.
- A new secondary series that is unavailable on its first fetch no longer fails the run; a missing core series still does. Health status no longer treats staleness-only flags as failures.
- The reviewed exchange-calendar range (2026–2028) is defined in one place. A test fails 12 months before coverage ends.
- Workflow actions are pinned to exact commits and kept current by Dependabot. The Python PDF reader installs from a hash-pinned requirement.

### Validation

- 327 tests, type checks, lint, the production build and a new CI coverage floor pass.
- Browser checks covered the overlay chart, correlation matrix, Norwegian translations, both themes and a 375px phone layout with no horizontal scroll or console errors.
- Concurrent publishing was simulated locally for overlapping runs, rejected pushes and deleted files.
- The refresh workflow file was invalid in the first push of this release: an unquoted `:all:` in the pip command broke the YAML. It reached only the feature branch, never production, and is fixed.
- Not yet verified in production: the first automatic publications through the new path, deploy queuing, and the redeployed backup watchdog. This entry will be updated with those run links.

### 24 November — reviewed disclosure summaries restored

- Reverified 11 original SEC filings and earnings releases for AMD, AMZN, AAPL, INTU, NVDA, PYPL, PDD and SNDK. All readable text exactly matches the archived documents used for the original reviews; changed page markup caused the warnings. Registered the reviewed visible-text fingerprints for all eleven sources, bringing coverage to all 24 reviewed documents. Each match still requires the exact source URL and full reviewed text; no corrected financial figure or changed announcement is accepted automatically.
- Restored 16 reviewed earnings, guidance and company-news facts with the 24 November review date. Preserved GAAP/non-GAAP distinctions, Sandisk's pre-split EPS basis, Intuit's pending-sale conditions, Amazon's outlook assumptions, and PDD's release-specific absence of numerical guidance. Clarified AMD's revenue tolerance as plus or minus 3%.
- Reviewed sources now recheck during every full analytical refresh instead of waiting for the ordinary 24-hour disclosure cache. Other disclosures retain their bounded cache and request limits. Retrieval failures retain the original source dates and visible warnings. Quote-only updates do not fetch or relabel disclosure summaries.
- Full-refresh reports now count freshly retrieved reviewed documents whose source fingerprints and published facts match. Source exceptions remain warnings and do not block healthy price publication.
- Validation: 308 tests, type checks, lint, build and data-contract checks pass. Two independent live retrieval passes each made 25 requests and reverified all 11 affected documents and 16 reviewed facts without summary issues. Regressions cover wrapper changes, corrected figures, repeated source checks, failed retrievals and complete visible-text review registration.
- The first full automatic verification [45485829976](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45485829976) regenerated NexSI at 20:56:20 UTC and published at 20:57 UTC. All 24 reviewed documents were freshly checked, including the 11 affected sources and 16 restored facts. NexSI reported no source issues; live verification matched all 38 data files and confirmed 119/119 stock/ETF quotes within the market-hours target. [Deployment](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45486185812) and [code CI](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45485019213) passed. This verification used a bounded operator request serviced by a real Cloudflare cron event; the normal calendar schedule was preserved.
- The second full automatic verification [45488405752](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45488405752) regenerated NexSI at 21:11:20 UTC and published at 21:12 UTC. All 24 reviewed documents were freshly checked again; the 11 affected documents had new retrieval dates and all 16 reviewed facts were identical to the first run, with no disclosure issues. [Deployment and live verification](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45488774403) passed, as did all 308 tests. An intervening [automatic quote update](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45487540114) also passed. Removed the temporary full-refresh request afterward and verified that the regular five-minute Cloudflare schedule remains enabled with both secrets intact.
- The second run also exercised the actual post-close condition: equity benchmarks ended on 24 November while completed oil/gas futures inputs ended on 23 November. Sandisk's Nasdaq daily history was also still dated 23 November. Current attribution was withheld and the analytical coverage warning retained; all 122 quotes and the verified disclosure summaries continued to publish. The market was closed, so this second run does not certify the intraday 15-minute target. Genuine data-date qualifications were not cleared to make the summary repair appear healthy.

Original free primary sources reverified:

| Company | SEC filings and issuer releases |
| --- | --- |
| AMD | [Q3 earnings and Q4 outlook](https://www.sec.gov/Archives/edgar/data/2488/000000248826000188/q32026991.htm) |
| Amazon | [Q3 earnings, Q4 outlook and capital expenditure](https://www.sec.gov/Archives/edgar/data/1018724/000101872426000038/amzn-20260930xex991.htm) |
| Apple | [Fiscal Q4 results and tariff-refund qualifications](https://www.sec.gov/Archives/edgar/data/320193/000032019326000024/a8-kex991q4202609262026.htm) |
| Intuit | [Fiscal Q1 results and guidance assumptions](https://www.sec.gov/Archives/edgar/data/896878/000089687826000043/fy27q1earningspressrelease.htm), [Mailchimp transaction agreement](https://www.sec.gov/Archives/edgar/data/896878/000119312526468834/d182669d8k.htm) |
| NVIDIA | [Fiscal Q3 results and outlook assumptions](https://www.sec.gov/Archives/edgar/data/1045810/000104581026000088/q3fy27pr.htm), [leadership transition](https://www.sec.gov/Archives/edgar/data/1045810/000104581026000082/nvda-20261111.htm) |
| PayPal | [Q3 results and GAAP/non-GAAP EPS outlook](https://www.sec.gov/Archives/edgar/data/1633917/000163391726000086/pypl3q-26earningsrelease.htm) |
| PDD | [Q3 results and qualitative investment priorities](https://www.sec.gov/Archives/edgar/data/1737806/000110465926130116/tm2630261d1_ex99-1.htm) |
| Sandisk | [Fiscal Q1 results and pre-split EPS guidance](https://www.sec.gov/Archives/edgar/data/2023554/000162828026068243/sndkq1-27ex991xpressrelease.htm), [split implementation](https://www.sec.gov/Archives/edgar/data/2023554/000162828026075127/sndk-20261119.htm) |

### 24 November — refresh and deployment deadlock repair

- Identified a post-close failure missed by the previous daytime verification. The 23 November 22:21 UTC source snapshot had Monday equity closes but Friday completed futures inputs, so current NexSI attribution was correctly withheld. Three unit-test files incorrectly assumed the mutable production snapshot always contained usable attribution; 14 tests crashed. The same tests blocked deployments, and a failed full-refresh preflight prevented quote updates and the failure record from running.
- Replaced production-dependent unit fixtures with fixed synthetic inputs across five test files. Added regressions for an entire universe with unavailable attribution, and a guard against reading mutable production data as unit-test fixtures. Publication contract validation remains separate and mandatory.
- Failed analytical verification or dependency preparation now preserves a failing workflow result while allowing independently validated quotes and a dated analytical failure record to publish. The existing retry backoff can then alternate quote recovery with full retries rather than repeatedly starving prices.
- Data-only deployments may inherit application test results only when a comparison with a successful deployment proves that changes are confined to generated JSON. Application/workflow/dependency changes or an unverifiable baseline require all tests. Data validation, type checking/build and live verification remain mandatory.
- Validation: all 304 tests pass, including new unavailable-model and recovery-isolation regressions; type checking, lint, build and publication-contract checks pass. [CI](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45478507048) also passed, including the native Cloudflare runtime check.
- The first actual Cloudflare cron recovery [45478920576](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45478920576) refreshed the full snapshot and published quotes checked at 20:21:44 UTC on 24 November. [Deployment and live verification](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45480062932) passed: 38 files matched their checksums, all 119 stock/ETF quotes met the market-hours 15-minute target, all three energy futures were present, and NexSI covered 101 securities with 99 daily models. This was an automatic recovery, not a manual dispatch.
- The next automatic quote recovery [45481547470](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45481547470) published a second fresh snapshot at 20:31:07 UTC. Its [deployment and live verification](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45481650206) also passed with 119/119 stock/ETF quotes within target, all three energy futures, zero retrieval failures and matching checksums for all 38 files. The deployment log verified that only generated data had changed since the successful full recovery before reusing its application test result. These two real cron publications verify recovery and a subsequent unattended update; historical failed runs remain failed records.
- Recovery does not clear unrelated data qualifications: HONA and SPCX still have insufficient completed history for the daily model. The full refresh flagged changed reviewed-disclosure content for AMD, AMZN, AAPL, INTU, NVDA, PYPL, PDD and SNDK; affected summaries require renewed source verification. Those warnings remain visible, alongside the existing S&P 500 statistical outlier flag. No core source retrieval failed.

## 2.1.3 — 2026-11-23

- Added separately identified, delayed Yahoo Finance NYMEX futures quotes for Brent, WTI and Henry Hub in NexSum and Nexus Signal. Side-by-side FRED spot values keep their original observation dates; historical analytics and completed-session NexSI methodology are unchanged.
- Added futures identity/venue/unit checks, timestamp-regression protection, retained/missing/invalid states and separate energy freshness alerts. Futures are excluded from US cash-market quote counts and calendar assumptions. Unknown provider delays and unspecified delivery months remain explicitly unknown.
- Linked Yahoo quotes, CME contract definitions and FRED/EIA observations, with rollover/basis and refresh-window disclosures. Added Norwegian translations, precise gas units and existing NOK conversion support across desktop, tablet and mobile.
- Validation: 298 automated tests; an isolated live retrieval returned all 122 quotes, including all three energy futures, with no failures and byte-identical FRED historical files. Responsive preview checked at 1440, 820 and 375 pixels, including Norwegian/NOK, English/USD and both themes. Production deployment [45250473845](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45250473845) and CI [45250473742](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45250473742) passed.

### 23 November — independent backup recovery verified

- Deployed the approved free Cloudflare backup for the existing GitHub pipeline, without changing app hosting or market-data sources. It checks live checksums every five minutes, detects due quote/full refreshes and avoids competing work.
- Added a signed, expiring backup entry point, replay checks, duplicate suppression and distinct automatic-origin metadata. Manual recovery cannot reset the automatic-publication timestamp; Cloudflare recovery does not reset GitHub's own scheduled timestamp.
- Added English/Bokmål automatic-publication provenance to the quote panel and preserved individual price-age warnings. All 292 tests pass; type checks, lint, data-contract validation, app build and a native Workers-runtime integration test also pass. GitHub CI now runs the runtime integration test independently of the app tests.
- Stored signing secrets encrypted in GitHub and Cloudflare; the backup uses dedicated repository-scoped Actions access. Replayed/expired tickets, invalid signatures and manual reruns cannot receive automatic-publication credit.
- The first real cron event at 18:35 UTC exposed Cloudflare's rejection of Node's `redirect:error` fetch option. Switched to `redirect:manual` with explicit non-2xx rejection, preserving credential/host protection. The native-runtime test covers signed dispatch, checked publication, fresh-data no-op and redirect rejection.
- Verified three actual automatic publications with the primary GitHub schedule disabled: full recovery [45240921089](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45240921089), then normal quote recoveries [45242654333](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45242654333) and [45243511235](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45243511235). The full recovery used a bounded operator request serviced by actual cron; that temporary request was removed after success.

| Live verification (UTC) | Quote publication (UTC) | Quotes within target | Oldest observed quote at check |
| --- | --- | --- | --- |
| 18:43:30 | 18:42:12 | 119/119 | 3.04 minutes |
| 18:52:08 | 18:51:06 | 119/119 | 1.99 minutes |
| 18:57:12 | 18:56:13 | 119/119 | 2.86 minutes |

Each check verified all 38 file checksums, 101/101 securities, 99 eligible daily models and no core or supplementary source failures. Company-news coverage remained explicit: 34 confirmed, 2 filing-only and 65 reporting-only; this does not establish exhaustive news coverage. The 18:45 cron correctly skipped fresh data. The open Norwegian client picked up the automatic publication and cleared the refresh warning without another reload. Observed Worker CPU was 2–6 ms, within the free 10 ms allowance.

**Delivery restored with verified independent recovery.** The primary scheduled workflow was re-enabled at 18:57 UTC and its active state was confirmed with a fresh API read after an initially stale restoration response. GitHub's original scheduling fault remains unresolved; its internal cause has not been established. The backup covers a missing trigger, while GitHub runners, Pages, credentials and upstream providers remain dependencies. Renew the dedicated token before its chosen expiry. Historical incident entries below describe the state at their stated times.

## 2.1.2 — 2026-11-23

- Re-registered the inactive scheduled-refresh trigger through the authenticated repository maintainer account and re-enabled the workflow. Manual runs had worked while no scheduled run was created; the previous manual-only verification did not establish unattended delivery.
- Re-registered five-minute quote checks at 12:03–23:58 UTC weekdays and full refreshes at 06:19, 16:19, 18:19 and 22:19 UTC weekdays, plus Saturday 06:19. Kept the existing free infrastructure and source contracts.
- Recorded each quote refresh's actual trigger and workflow run in the data publication. Post-deployment verification now fails on missing quotes or a market-hours 15-minute breach, while leaving published data and explicit source warnings available.
- Corrected displayed schedule times and restored all 119 quote updates during live trading. Company records were present; the reported missing portfolio was the list of delayed quote updates, not missing constituents.
- Separated scheduled triggering into `scheduled-refresh.yml`, calling the existing refresh pipeline with the same permissions and source secrets. The original pipeline remains available for manual recovery. This creates a distinct schedule registration after re-enabling the old one did not produce runs.
- Fixed NexSI's headline price and NexSum's company watchlist still showing only the previous close after quote updates. Latest reported quotes now appear prominently with observation time and freshness, including in the company screen. Daily returns, modeled energy contributions and completed-close context retain their original basis. Delayed quotes cannot produce a claim about the current move; invalid, wrong-currency or older quotes cannot replace a more recent close.
- Added regression checks for current, stale, retained, invalid, missing-history and same-session quotes. All 270 tests, type checks, lint and the production build passed; the additional scheduler-status regression passed with the timestamp tests.
- Keep the last actual scheduled publication separately from manual recovery. A manually recovered quote no longer clears an unverified automatic-refresh alert; the UI preserves quote-level freshness independently.
- Replaced combined minute range/step syntax with explicit minute enumeration, preserving the intended times. Added a schedule-contract test covering five-minute spacing and routing to quote-only processing. Market-hours production verification also fails when a recent actual scheduled publication is missing, even when manually recovered prices are fresh. All 272 tests and data validation pass.
- Added a fresh publication-manifest URL on each client poll to prevent CDN caching from extending data age after deployment. Unchanged publications still avoid downloading the full dataset; changed files must match their published checksums. A regression test covers this cache boundary.

**Incident remains open at 16:57 UTC on 23 November.** The live publication contained 119/119 quotes within 15 minutes, 101/101 securities, 99 eligible daily models and no core or supplementary source failures. These prices came from [manual recovery](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45220402106), with the [full source refresh](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45217219692) also successful. The last actual scheduled run remained [20 November, 15:28 UTC](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/44763689149). The enabled replacement schedule and explicit minute list had not yet produced an automatic run; the scheduler's internal cause is unconfirmed. Post-deployment health verification correctly fails on this condition. Manual recovery is not evidence of sustained or unattended delivery. An independent free scheduler has been proposed, subject to approval to expand the existing-infrastructure constraint.

## 2.1.1 — 2026-11-23

Norwegian usability, company-news coverage and production-freshness audit.

- Refined Bokmål across the daily brief, market signals, news coverage and operating alerts. Corrected context-sensitive positioning labels, percentile endings, percentage spacing, grouped numbers and monetary precision. Added decimal-comma entry to power-cost assumptions and fixed long NOK values overflowing narrow tiles.
- Preserved original source statements, source titles, reported currencies and provider credits. Language and currency settings continue to leave analytical inputs and returns unchanged.
- Expanded automatic SEC news extraction for completed acquisitions, investment terms, dividends, debt issuance, buybacks and product-sales updates. Added official Apple, Microsoft and Google newsroom feeds with explicit publication/update timing and retained-source dates on failures.
- Distinguished missing/stale source coverage, incomplete document summaries, company announcements, unverified reporting and empty bounded source windows. No headline or empty feed is treated as proof of a cause or of no relevant news.
- Rechecked affected reviewed disclosures and added exact visible-text fingerprints alongside raw file fingerprints. Changing SEC security scripts no longer remove those reviewed summaries; changed disclosure text still requires verification. Fixed cross-platform Unicode feed parsing and kept source failures visible.
- Increased scheduled quote checks to every five minutes within the existing weekday window. The 15-minute target is measured from observation time; calendar-based QC flags old observations even after a successful retrieval or stale provider session metadata.
- Added post-deployment verification of all live data checksums, quote coverage/freshness, NexSI models and news coverage, and QC status. Closed-market runs explicitly do not certify the intraday target. Free-provider and GitHub scheduling/deployment delays remain limitations.
- Product version 2.1.1; attribution and signal-model formulas are unchanged.
- Live verification found and repaired a legacy HTTP link in Yahoo's Diamondback news feed, using the same publisher's HTTPS endpoint. Other insecure links still fail validation. QC now includes per-company evidence-source failures in its count.
- Fixed the activity-history heading wrapping on narrow Norwegian screens and localized retained NexSI source-status messages.
- Kept navigation and healthy workspaces available when an analysis cannot load after a deployment or connection failure. Added a translated recovery message and reload action with an explicit warning about resetting unsaved scenario inputs.
- Clarified when official newsroom headlines are present but full-text announcement summaries are unavailable, avoiding a misleading claim that no source item was retrieved.

Verification before publication: 265 tests across 28 files, type checks, lint, data-contract validation and production build passed. Repeated full-source refreshes resolved transient retrieval/budget failures; the final local run reported 101 securities, 99 eligible daily models and no source errors. News coverage was 34 securities with company announcements, 2 with filing-only context and 65 with reported-news context. All had successful feed checks; this is not exhaustive or uniformly primary-source news coverage. Guidance coverage was preserved, including limited outlooks, no-numerical-guidance assessments and company policy. Sustained market-hours delivery cannot be certified from a closed-market run.

Production verification on 23 November: the [full refresh](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45143534818) and [quote-only refresh](https://github.com/cs-ox-wolf3794/nexusq/actions/runs/45142528349) completed through publication. The final full snapshot at 09:03 UTC contained 119/119 quotes, 101 NexSI securities, 99 daily models, no missing feed checks and no core or supplementary source exceptions. All 38 live data files matched the publication manifest. The market was closed: these manually initiated workflow runs verify the automated processing path, not scheduled market-hours cadence or sustained 15-minute delivery.

## 2.1.0 — 2026-11-23

NexSum becomes the opening brief, with a more readable design and independent English (US)/Norwegian Bokmål and USD/NOK settings. Existing analysis and free sources are preserved.

- Added NexSum as the opening daily brief, with dated evidence, a personal watchlist, changes since an explicit review, analyst research steps and linked investigations. All prior research-desk information remains available.
- Added stock, capital-market and energy research questions and topic suggestions to global search. Fixed result rows spilling over the footer; results now have a bounded scroll area, with a continuous-scroll layout on short screens.
- Replaced the sidebar slogan with a plain-language guide to observed, estimated and unexplained results and a link to methods and coverage.
- Increased small type across the app, standardized label/company capitalization and softened the light palette. Both density settings retain readable text.
- Preserved existing free sources, attribution models, source checks, provider credits and all analytical views. No upcoming earnings date is invented; missing guidance is distinct from an evidenced company policy.

### Language and currency

- Added persistent, independent language/currency controls, locale-aware dates and numbers, Norwegian research search, translated workspaces, methodology, explanations, alerts and chart labels.
- Added free Norges Bank daily USD/NOK reference data, validated publication and automatic full/quote-run refresh. Failed refreshes retain dated rates; unusable or stale rates fall back explicitly to USD.
- Converted displayed prices, quotes, watchlists, raw monetary charts/forecasts and power-cost scenarios. Fixed-rate display conversion leaves all model inputs, returns, beta estimates and attribution unchanged. Switching currencies preserves canonical scenario assumptions.
- Preserved original-language disclosures, company summary wording, source titles and reported financial currencies, with clear labels. No automatic translation is presented as an issuer statement.
- Added regression checks for preferences, Norwegian search and uncertainty wording, FX direction/units/freshness/retention, chart-data preservation and language-independent brief review signatures. US date expectations now follow en-US; timestamps keep explicit time zones.
- Product version 2.1.0; analytical engine versions remain unchanged.

### Verification

- 252 regression tests pass, together with type checks, lint, publication validation and the production build.
- Verified desktop, tablet and 375px mobile layouts, independent language/currency choices, saved preferences, translated search/filters and unchanged scenario assumptions.
- GitHub CI and Pages deployment passed. A production quote-refresh run also published a freshly retrieved, validated Norges Bank rate while preserving its original observation date.

## 2.0.0 — 2026-11-22

NexusQ 2.0 brings company-move investigation, energy exposure, market relationships and source evidence into one connected research experience. This is the first tagged product release; the earlier milestones below were previously untagged.

### Connected research workspaces

- A research desk opens with analyst questions, eligible stock moves, market signals and browser-local saved investigations.
- NexSI connects a selected company and return window to energy-associated estimates, other modeled factors, an unexplained remainder, a dated event timeline and the original sources.
- Selecting a contribution reveals its interpretation and limitations. Selecting an event reveals its source and whether it preceded, occurred during, or followed the move.
- Primary issuer filings and unreviewed reporting remain distinct. Missing coverage is explicit; news is never assigned an unmeasured share of the return.
- Full component charts, exact contributions, model diagnostics, earnings and guidance summaries, company news, price histories, projects and scenarios remain accessible.
- Nexus Signal organizes market pulse, comparisons, exposure and validation into dedicated views. Company and market selections persist across the research flow.
- Global search, keyboard-accessible tabs, deep links, saved views and Back/Forward support help users return to the same investigation context. Saved views reopen with current data; they are not frozen research reports.

### Visual system and operational clarity

- Refined NexusQ identity, shared color and spacing tokens, locally served IBM Plex typography, aligned numeric figures, light/dark themes and compact/comfortable density.
- Responsive desktop, tablet and phone layouts preserve table access without page-level horizontal scrolling.
- Observation dates, model calculation, history retrieval, source checks and event publication are labeled separately. Date-only observations do not acquire invented times.
- The market clock describes the published exchange schedule, including verified holidays and early closes, rather than claiming live exchange verification.
- Data exceptions remain visible until resolved. Routine save/copy confirmations do not shift the analysis. A browser-local activity history records application actions and publication checks.
- Quote-overdue alerts respect the existing weekday schedule and the first scheduled check's grace period. Scheduled closure alone is not a source failure.
- The public repository link has been removed from the app footer. Existing data-provider credits, evidence links and methodological disclosures are retained.

### Analytical and source foundations included in 2.0

- Verified publications, source-aware freshness, fail-closed analytical eligibility, retained observation dates and visible failure/recovery status.
- IMF WEO forecasts delivered through World Bank Data360, with official API/bulk-file fallback, source-version validation and expiry.
- Audited interval matching, publication-lag handling, forecast dates and units, baseline construction, adjusted-close QC and statistical limitations.
- Nasdaq-100 NexSI coverage with conditional pre-event attribution, reconciled return components, parameter uncertainty, extrapolation warnings and held-out explanatory checks.
- SanDisk history recovery through a validated free Nasdaq route with checked Yahoo fallback and explicit split treatment; EIA electricity-unit corrections and source diagnostics.
- Source-linked earnings, guidance and company-news summaries, including SEC structured financial facts and carefully labeled issuer/third-party transcript context.
- Guidance coverage for AAPL, MELI, PDD and MSTR distinguishes quantitative, qualitative or limited outlooks, withdrawn/not-issued guidance and missing coverage. A missing summary never proves that a company issues no guidance.

### Operating boundaries

The existing free infrastructure remains GitHub Actions, versioned JSON and GitHub Pages. Quote checks target 15-minute intervals during the configured weekday window; provider delays, scheduling and deployment mean this is best effort. Daily attribution uses completed sessions and does not update from intraday quotes. Model estimates are associations, not identified causes or trading recommendations. Project case studies are manually reviewed, not an exhaustive live project census.

The product version is now **2.0.0**. Existing analytical engine identifiers remain unchanged; this release does not silently change fitted model definitions or republish calculated data.

## Earlier milestones — previously untagged

These entries summarize repository history, not retroactively published releases. Automated data-snapshot commits are omitted.

| Date | Milestone | Implementation references |
| --- | --- | --- |
| 2026-11-22 | Major-drop explanations, dated evidence, company disclosure summaries, structured financial coverage and explicit guidance-availability states. | [Drop explanations](https://github.com/cs-ox-wolf3794/nexusq/commit/498b8f9), [disclosure summaries](https://github.com/cs-ox-wolf3794/nexusq/commit/58ab5cc), [financial coverage](https://github.com/cs-ox-wolf3794/nexusq/commit/10158bc), [guidance](https://github.com/cs-ox-wolf3794/nexusq/commit/43290ef) |
| 2026-11-21 | NexSI AI equities and energy attribution; source retry/recovery, electricity-unit checks, SanDisk history restoration and consistent NexSI/Signal presentation. | [NexSI](https://github.com/cs-ox-wolf3794/nexusq/commit/a18942a), [electricity units](https://github.com/cs-ox-wolf3794/nexusq/commit/95b8f2f), [SanDisk and UI](https://github.com/cs-ox-wolf3794/nexusq/commit/e03966d) |
| 2026-11-21 | Publication-integrity and freshness controls, IMF forecast delivery recovery, end-to-end methodology audit, mobile/tablet table fixes and Pages deployment repair. | [Publication checks](https://github.com/cs-ox-wolf3794/nexusq/commit/7fa009b), [Data360](https://github.com/cs-ox-wolf3794/nexusq/commit/7697b76), [methodology audit](https://github.com/cs-ox-wolf3794/nexusq/commit/c0ee080), [responsive tables](https://github.com/cs-ox-wolf3794/nexusq/commit/05fbd8e), [deployment](https://github.com/cs-ox-wolf3794/nexusq/commit/d424879) |
| 2026-08-03–05 | Refresh-job recovery, World Bank request validation and UI improvements. | [Refresh recovery](https://github.com/cs-ox-wolf3794/nexusq/commit/8c059e2), [World Bank validation](https://github.com/cs-ox-wolf3794/nexusq/commit/aae7896), [UI](https://github.com/cs-ox-wolf3794/nexusq/commit/d03d676) |
| 2026-08-02 | Initial QC, daily signal/forecast ledger, CI and methodology page; backtesting, market state and inventory-divergence analysis. | [Trust layer](https://github.com/cs-ox-wolf3794/nexusq/commit/149f5fa), [backtesting](https://github.com/cs-ox-wolf3794/nexusq/commit/1b7c412), [market state](https://github.com/cs-ox-wolf3794/nexusq/commit/459f65c) |
| 2026-07-31 | Nexus Signal MVP, forecast fans and external projections, equity/sovereign exposure and automated deployment. | [Initial MVP](https://github.com/cs-ox-wolf3794/nexusq/commit/0b997ce), [forecasts](https://github.com/cs-ox-wolf3794/nexusq/commit/0b6b442), [exposure](https://github.com/cs-ox-wolf3794/nexusq/commit/b503a85), [deployment dispatch](https://github.com/cs-ox-wolf3794/nexusq/commit/8dc1ef2) |

