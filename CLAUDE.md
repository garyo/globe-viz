# globe-viz

Astro + Solid.js + Three.js + ECharts SPA at https://globe-viz.oberbrunner.com — interactive 3D globe and time-series charts for climate data.

## Sister repo

`~/src/sea-surface-temp-viz` — Python pipeline that produces the S3 data we consume at `https://climate-change-assets.s3.amazonaws.com/sea-surface-temp/`:
- `index.json` — list of available dates and time-series regions
- `YYYY-MM-DD-sst-temp-equirect.webp` + `-metadata.json` — daily textures (and `-anomaly` variants)
- `timeseries/{region}.json` — pre-aggregated time-series, parallel-array schema (`dates[]`, `values[]` per source/dataset)

The shared expansion plan lives at `/Users/garyo/.claude/plans/tranquil-imagining-seal.md` (multi-source: ERA5 + MODIS LST; regional selectors including Niño 3.4).

**Globe textures start 2024-01-01; graphs go back further.** Map textures are only published from 2024-01-01 on (kept small for the browser), but time-series graphs cover the full archive (ERA5 to 1982, GFS to 2021-03-23). This asymmetry is intentional — don't assume a graph's date range implies a texture exists for that date, or try to "fix" the gap. Enforced pipeline-side; see `sea-surface-temp-viz/CLAUDE.md`.

## Deploy

Cloudflare Pages auto-deploys on push to `main`. CNAME → `globe-viz.pages.dev`. Build settings live in the **CF dashboard, not the repo**:

- Build image: **v3**
- Build command: `bun install --frozen-lockfile && bun run build`
- Env vars: `BUN_VERSION=1.3.4`, `NODE_VERSION=24`

CF Pages does not auto-detect bun from `bun.lock` alone, and Bun is the only supported tool with no in-repo file shortcut for its version (Node has `.node-version`, Bun does not). If a deploy picks pnpm or fails on missing `astro` CLI, dashboard config is stale.

## Architecture gotchas (none of these are obvious from the code)

- **ECharts/Vite tslib interop**: `astro.config.mjs` aliases `tslib` to the top-level ESM build because `zrender` and `echarts` each ship a nested CJS `tslib` that breaks Vite's CJS-to-ESM conversion (`Cannot destructure property '__extends'`). Don't remove the alias.

- **Tabs are in-page Solid signals, not Astro routes**. This preserves the Three.js scene + texture cache + animation state across tab switches. The trade-off is that `body[data-active-tab="trends"|"about"] #scene-wrapper { display: none }` hides the WebGL canvas when off the Globe tab — the scene continues animating in the background.

- **Nested `client:only="solid-js"` islands don't compose**. Only `AppLoader` is a `client:only` island; it imports `<AppTabs />` and `<KeyboardControls />` directly. Don't refactor to `<AppLoader><AppTabs client:only/></AppLoader>` — the inner Solid `<Show>` won't hydrate sub-islands.

- **Theme system**: `data-theme="light"|"dark"` on `<html>`, set synchronously by an inline head script in `index.astro` to avoid FOUC, then reactively maintained by `applyTheme()` in `stores/appState.ts`. **All colors flow through CSS variables** — when adding components, use `var(--bg-app)` etc., not hardcoded rgba.

- **Scene background stays theme-independent**: `#scene` has a fixed white-to-gray gradient regardless of theme. Coastal fragments blend the data with the earth map by coverage, and showing a theme-dependent CSS background through those edges made the land borders visibly shift between modes. Don't theme `#scene`.

- **The globe draws 16-bit *data* textures, not images.** `<date>-<source>-<dataset>-data.webp` holds a count per pixel (R = high byte, G = low; value = offset + scale × count, 0 = no data; see `lib/data/rg16.ts` and the pipeline's `textures.py`). `lib/scene/globe.ts`'s GLSL3 shader decodes it with `texelFetch`, interpolates only over cells with data, adds the baseline offset (five seasonal coefficient tiles from `baselines/delta-*.webp`), then applies a colormap lookup texture built from the metadata. Load-bearing details: these textures must stay `NearestFilter` + `NoColorSpace` (hardware filtering or color conversion corrupts the counts), the images are RGB with no alpha because browsers premultiply alpha, and three r164 does *not* map `gl_FragColor` for GLSL3 `ShaderMaterial`, so the shader declares its own `out`. `fetchDateIndex()` rewrites `index.json` to the per-dataset `data_dates`, so the site shows only dates that have data textures — deploying it before the pipeline has published (backfilled) them leaves the globe with no dates. The pipeline still writes the old color-mapped `-equirect.webp` images for older clients; nothing here reads them.

- **A year with preliminary data becomes *two* ECharts series sharing one `name`.** ECharts can't dash part of a single line series, so when the payload carries `sources[src].preliminary_from`, `Trends.tsx` splits that year into a solid head and a dotted tail (see `prelimIndex` on `YearSeries`). Both keep `name: String(year)`, which is load-bearing in several places and safe by design: `legend.data` is an explicit list so no duplicate entry appears, `nearestLine` reads `Number(s.name)` and gets the same year from either half, and `highlight`/`downplay` dispatch by name lights up both at once. The markPoint deliberately attaches to the *last* series for that year, since that's the half whose span contains the latest reading.

- **Link previews come from a Pages Function, not the static tags.** `functions/index.ts` rewrites the `og:*`/`twitter:*` meta tags on `/` to the card `sea-surface-temp-viz/export_og_cards.py` rendered for the URL's `src`/`ds`/`region`/`base` (the key is literally `{src}-{ds}-{region}`, plus `-{base}` for an anomaly against a non-default baseline, so renaming a URL param, dataset or baseline id silently drops links to a less specific card). It also rewrites `og:url` to the request URL: Facebook treats `og:url` as canonical and re-scrapes it, so leaving the static `/` there would give every link the default card. `public/_routes.json` keeps static assets from invoking the function.

- **Anomaly baselines are offsets the pipeline ships, not data the site computes.** Each anomaly series in a region JSON may carry `baseline_daily_offsets: {"1991-2020": [366], "preindustrial": [366]}` — the °C to add on each leap-aligned day of year (`leapAlignedDayOfYear()`, 0 = 1 Jan, 59 = 29 Feb) — and `withBaseline()` in `timeseriesUtils.ts` adds them. The 1991–2020 table is exact (the region's own 1971–2000 minus 1991–2020 daily climatology), which is why it's a table and not a formula: the whole-globe ERA5 curve then matches Copernicus's Climate Pulse to ~0.001 °C. Older payloads carry only `baseline_offsets` (five seasonal coefficients), which `withBaseline()` still evaluates via `seasonalOffset()`; the pipeline emits both until no deployed site predates the tables. The globe shader can't carry a daily table per pixel, so it evaluates `seasonalOffset()` per pixel from the coefficient atlases under `baselines/` on S3: a smoothed version of the same shift, so a region's mean read off the globe can differ from its graph by a few hundredths of a degree (more near the poles). When a payload lacks offsets it falls back to 1971–2000 and returns that as the baseline actually applied, so titles never claim a baseline that wasn't used. Method and sourcing live in `sea-surface-temp-viz/doc/baselines.md`, which the About page links to.

- **`loadSavedState()` filters undefined values** before spreading into store defaults. When adding a new persisted appState field, add it to the `KEYS` array in `loadSavedState`, otherwise an unset value will spread `undefined` and clobber the default.

## Conventions

- `bun` for package management (per global CLAUDE.md). The lockfile is `bun.lock` (text format); do not regenerate as `bun.lockb` (binary) — bun 1.2.x on the CF Pages image can't parse it.
- TypeScript-first (per global CLAUDE.md). `bun x astro check` is the source of truth for type errors; editor diagnostics are sometimes stale.
- The 1.17MB main bundle is on the lazy-load short list — `Trends.tsx` (ECharts is the bulk) can be `lazy()`'d so it doesn't ship for Globe-only sessions.
