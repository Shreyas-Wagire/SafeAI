# OpsMonitor — Service Usage & Operations Dashboard

OpsMonitor is a full-stack service usage and operations dashboard built for rapid morning health checks across 8 production services over a 30-day window (`2026-10-01` to `2026-10-30`).

## Architecture & Project Structure

```text
├── service-usage.json          # Original raw dataset (kept untouched)
├── package.json                # Root workspace scripts (one-command dev/build/test)
├── backend/                    # Express + TypeScript REST API & data processing
│   ├── src/
│   │   ├── app.ts              # Express app factory & health/error middleware
│   │   ├── index.ts            # HTTP server entrypoint (port 3001)
│   │   ├── routes/usage.ts     # /api/usage, /api/usage/summary, /api/usage/services
│   │   ├── services/
│   │   │   ├── dataCleaner.ts  # Data normalization, deduplication & quality audit
│   │   │   └── analytics.ts    # KPIs, service health, daily trends & insights
│   │   └── types/usage.ts      # TypeScript domain models
│   └── tests/
│       └── usage.test.ts       # Vitest unit & Supertest API integration tests
└── frontend/                   # React + TypeScript + Vite + Tailwind + Recharts
    └── src/
        ├── api/client.ts       # Typed API client
        ├── components/         # Header, FilterBar, KpiCards, Insights, Table, Charts
        ├── types/dashboard.ts  # Frontend API response types
        └── utils/formatters.ts # Number, currency, and date formatters
```

## Installation

Install dependencies for the root runner, backend, and frontend:

```bash
npm run install:all
```

## One-Command Startup

Start both the backend API (`http://localhost:3001`) and frontend dev server (`http://localhost:5173`) concurrently:

```bash
npm run dev
```

Open `http://localhost:5173` in your browser. Vite proxies `/api/*` requests to `http://localhost:3001`.

## API Documentation

### `GET /api/health`
Returns API health status and loaded record count.

### `GET /api/usage`
Returns cleaned, chronologically sorted usage records and the data-quality audit summary.
- **Query params**: `service`, `startDate` (`YYYY-MM-DD`), `endDate` (`YYYY-MM-DD`), `search`
- **Validation**: Returns `400 Bad Request` for malformed dates or `startDate > endDate`.

### `GET /api/usage/summary`
Returns dynamically computed KPIs (Total Requests with period comparison, Overall Error Rate, Total Infrastructure Cost, Average P95 Latency), daily trend series, automated operational insights & attention cards, and data-quality metadata.
- **Query params**: `service`, `startDate`, `endDate`, `search`

### `GET /api/usage/services`
Returns service-level aggregated statistics (total requests, error rate, average P95 latency, total cost, and deterministic `Healthy` / `Warning` / `Critical` health classification).
- **Query params**: `service`, `startDate`, `endDate`, `search`

## Data-Cleaning Decisions

The original `service-usage.json` (241 raw rows) is never mutated. All normalization happens in `backend/src/services/dataCleaner.ts`:

1. **Service-name normalization**: Service names are trimmed and lowercased (e.g., `"Payments-API"` → `"payments-api"`).
2. **Deduplication**: Records are deduplicated using `date + "|" + normalized_service`, keeping the first occurrence and logging removed duplicates (2 duplicates removed: `2026-10-12|payments-api` and `2026-10-19|payments-api`).
3. **Null latency preservation**: Missing `p95_ms` values (`null`) are preserved as `null` rather than converted to `0`, and excluded from P95 latency averages (`2026-10-05` `media-resize`, `2026-10-15` `auth-api`).
4. **Negative cost flagging**: Negative `cost_usd` values (e.g., `-130.28` on `2026-10-09` for `search`) are flagged (`negativeCostFlagged: true`) and excluded from financial totals.
5. **Chronological sorting**: Out-of-order records (e.g., `2026-10-25` `ledger` appearing after `2026-10-26`) are sorted chronologically by `date` then `service`.
6. **Transparency**: A `DataQualitySummary` is returned by the API and viewable in the UI's **Data Quality** modal.

## Running Tests

Run the backend Vitest suite (data normalization, deduplication, KPI edge cases, and Supertest API integration):

```bash
npm test
```

## Known Limitation & Next Improvement

- **In-memory JSON loading per request**: Currently `loadAndCleanDataset()` reads and normalizes `service-usage.json` synchronously on API calls so live file edits are reflected immediately without a restart. With a larger dataset or production traffic, caching the cleaned dataset in memory with file-mtime invalidation (or moving to a time-series/SQL store with pre-aggregated daily rollups) would be the next improvement.
