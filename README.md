# MESID — Malaysia Economic & Strategic Intelligence Dashboard

An analytical dashboard for Malaysia's economy: macro performance, trade, investment, monetary & fiscal
conditions, social development, trade agreements, national strategies, outlook scenarios and external risks.

**Core rule: no figure is displayed unless it was ingested from a cited source.** Missing data show as
*Awaiting integration*. Nothing is simulated, interpolated or hard-coded. Scenario assumptions and registry
text are labelled as editorial/analytical, never as data.

## Run

```bash
npm install
npm run ingest        # pull configured sources -> public/data/*.json (needs network access to the source APIs)
npm run dev           # frontend on :5173
npm run build && npm run serve   # production build + API server on :8787 (optional assistant LLM synthesis)
```

## Test

```bash
npm test              # typecheck, summary/statistics tests, pipeline tests
```

## Publish (GitHub Pages)

Settings → Pages → Source: **GitHub Actions**. Serving the branch directly shows a blank page, because the source has to be built first.

## Architecture

| Layer | Where | Notes |
|---|---|---|
| Source registry | `pipeline/sources.json` | Declarative: World Bank indicators, OpenDOSM/data.gov.my datasets, BNM endpoints, CSV/Excel imports |
| Connectors | `pipeline/connectors/` | `worldbank`, `opendosm`, `files` (CSV/xlsx, optional `group_column`), `manual` |
| News | `pipeline/connectors/feeds.py` | Headline, date and link only. MOF by RSS (English, Malay); DOSM from its official release list, as it has no RSS. Headlines are kept apart from the statistics |
| Validation | `pipeline/common.py` | period format, numeric values, duplicates, source name + URL, status ∈ actual/estimate/projected. Missing values stay missing |
| Storage | `public/data/*.json`, `sql/schema.sql` | JSON for the static site; Postgres/Supabase schema (with revision vintages) for a DB deployment |
| Publishing | `.github/workflows/site.yml` | Tests, builds and publishes on every push to `main`; every night it ingests first. Failures in one source never overwrite another's data |
| API | `server/index.mjs` | `/api/datasets`, `/api/assistant`. API keys are read from server env only (`ANTHROPIC_API_KEY`) |
| Frontend | `src/` | React + TypeScript + Tailwind v4 + Recharts |
| Registries | `src/content/*.ts` | Trade agreements, strategies, researchers, scenarios, risks, source registry — each with "verify" notes |

### Adding data
* **API source** — add an entry to `pipeline/sources.json`; for OpenDOSM verify the catalogue id/columns, then set `"verified": true`.
* **CSV / Excel** — put the file in `data/imports/`, add a `files` entry (columns, unit, basis, source URL, publication date).
* **PDF-only publications** — `data/manual/*.json` (see `data/manual/README.md`); rejected unless `verified_by`, `verified_on`, `citation`, source URL are present.

## Data integrity features
Source name + direct link, latest period, source-updated date and retrieval date on every panel; actual / estimate / projected badges;
real vs nominal and annual vs y/y vs q/q stated per series; derived series labelled; correlation views carry a "not causation" warning;
CSV/PNG export per panel, whole-catalogue CSV, summary and reference export.

## Current status
See **Data Sources & Methodology** in the app for what is connected vs awaiting. World Bank (annual) and DOSM via OpenDOSM /
data.gov.my (monthly, quarterly and annual) are connected, as are official headlines from MOF and DOSM. BNM and MITI refuse automated requests
(bot check; closed connections), so their news is **awaiting integration**, as are BNM, MOF, MIDA, MATRADE, UNDP and IMF figures and state-level maps.

To add a feed, put an entry in `pipeline/sources.json` → `feeds` and run `python3 pipeline/ingest.py --only feeds`.
The analyst assistant is retrieval-grounded (facts / interpretations / limitations labelled); LLM synthesis is optional and untested without a server key.
