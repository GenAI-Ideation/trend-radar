# Trend Radar

**로컬 에이전트가 직접 읽고 골라낸 AI · 기술 트렌드 브리핑**

Trend Radar is a public Korean AI & tech trend editorial web service built with **Next.js App Router**, **Tailwind CSS**, **Neon Postgres**, and **Drizzle ORM**, deployed on **Vercel** and fed by a **local Mac mini agent pipeline** (`pipeline/`). Publishing a new briefing requires **zero rebuild or redeployment** — `POST /api/ingest` writes the edition, stories and run in one Neon Postgres transaction and immediately triggers Next.js on-demand cache revalidation.

## Architecture

- **Web App (`src/app/`)**:
  - `/` — Latest editorial briefing hero, Cross-Channel Signal Spotlight (`2+` platforms), interactive Trend Radar explorer (search, source/category/signal filters, sorting), and recent editions strip.
  - `/briefings/[slug]` — Full edition view with executive summary, key takeaways, source coverage breakdown, quick-jump TOC, and previous/next edition navigation.
  - `/trends/[slug]` — Deep-dive Markdown editorial analysis, "왜 주목해야 하나" callout, Community Pulse synthesis, linked platform/discussion cards, and related items.
  - `/lab` — Brainstorming lab with testable ideas, independent progress updates, results, comparison charts, and links back to the original story.
  - `/archive` — Chronological edition history grouped by date + radar telemetry stats (total briefings, trends, cross-channel count, source & category distributions).
  - `/rss.xml` — RSS 2.0 feed of published trends.
- **APIs (`src/app/api/`)**:
  - `POST /api/ingest` — Timing-safe Bearer-authenticated, Zod-validated atomic write of `briefings`, `trend_items`, and `ingest_runs` + on-demand `revalidateTag` / `revalidatePath`.
  - `GET /api/trends` — Public read-only filtered search API returning only `status = 'published'` items from `status = 'published'` briefings.
  - `GET /api/lab` and authenticated `POST /api/lab` — public experiment reports and revision-checked updates.
  - `GET /api/health` — Safe runtime/DB status check.
- **Observability**:
  - Low-cardinality Vercel Custom Metrics via `metric()` from `@vercel/functions` in `/api/ingest` (`ingest.request`, `ingest.duration_ms`, `ingest.items_upserted`) and `/api/trends` (`trends_api.request`, `trends_api.duration_ms`).
- **Local Pipeline (`pipeline/`)**:
  - [Orca editorial procedure](./pipeline/HOURLY.md) for hourly research across GeekNews, Hacker News, Reddit, Arca Live, X, and Threads. Experiments publish independently as they finish.
  - Hourly local curation with Node.js 22+ scripts (`collect.mjs`, `fetch-article.mjs`, `validate-and-publish.mjs`) for local curation and publishing. See [`pipeline/README.md`](./pipeline/README.md).

## Environment Variables

Copy `.env.example` to `.env.local` (never commit `.env.local`):

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Runtime / DB push | Neon Postgres pooled connection URL (`sslmode=require`) |
| `INGEST_API_SECRET` | Publish API | Shared Bearer secret for `POST /api/ingest` and `POST /api/lab` (`openssl rand -hex 32`) |
| `NEXT_PUBLIC_SITE_URL` | Optional | Canonical public URL for metadata & RSS links |
| `TREND_RADAR_URL` | Local pipeline | Target site base URL used by `pipeline/validate-and-publish.mjs` |

> **Build-time safety**: `src/db/index.ts` initializes the Neon HTTP client lazily via `getDb()` and never connects at module import time. `npm run build` succeeds cleanly without `DATABASE_URL`, and public pages render a standby edition view until the first briefing is published.

## Development & Database Commands

```bash
# Install dependencies
npm install

# Run local dev server
npm run dev

# Push Drizzle schema to Neon Postgres
npm run db:push

# Generate SQL migration files
npm run db:generate

# Typecheck, lint, and production build
npm run typecheck
npm run lint
npm run build
```

## Local Pipeline Smoke Tests

```bash
# Collect live candidates from GeekNews RSS + Hacker News APIs
node pipeline/collect.mjs --out /tmp/candidates.json

# Read a primary article or discussion page cleanly
node pipeline/fetch-article.mjs --url "https://news.hada.io/rss/news" --max-chars 2000

# Validate a briefing payload without publishing
node pipeline/validate-and-publish.mjs --file pipeline/sample-briefing.json --dry-run
node pipeline/validate-and-publish.mjs --lab --file pipeline/sample-experiment.json --dry-run
node --test pipeline/*.test.mjs
```
