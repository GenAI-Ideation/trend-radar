# Trend Radar Local Agent Pipeline

Zero-paid-API-key local tooling designed to run on the owner's Mac mini (invoked 4x/day via Orca automation: `08:00`, `12:00`, `18:00`, `22:00 KST`).

All scripts use Node.js 22+ built-in `fetch` and standard library modules with **zero external npm dependencies**.

## End-to-End Local Curation Workflow

1. **Collect structured candidates from GeekNews + Hacker News**:
   ```bash
   node pipeline/collect.mjs --out /tmp/trend-candidates.json --limit 50
   ```
   - Fetches GeekNews RSS/Atom (`https://news.hada.io/rss/news`).
   - Fetches Hacker News top + best stories (Firebase API) and recent high-score stories (`points > 50` via Algolia HN API).
   - Deduplicates canonical URLs across platforms, flags `crossChannel: true` overlaps, and scores AI/tech relevance.

2. **Supplement with X & Threads signals**:
   - The local agent runs web searches for trending AI/tech discussions on X (`site:x.com`) and Threads (`site:threads.net`), matching them against candidate topics or adding standalone high-signal items.

3. **Read primary articles and comment threads like a human browsing**:
   ```bash
   node pipeline/fetch-article.mjs --url "https://example.com/article" --max-chars 12000
   node pipeline/fetch-article.mjs --url "https://news.hada.io/topic?id=..." --json
   ```
   - Extracts readable article body and discussion context so summaries, `deepDive`, `whyItMatters`, and `communityPulse` reflect real content rather than headline-only paraphrasing.

4. **Author the curated Korean briefing JSON**:
   - Produce a briefing JSON conforming to the contract below (see `pipeline/sample-briefing.json` for a complete reference).

5. **Validate and publish with zero redeployment**:
   ```bash
   # Dry-run validation + summary table
   node pipeline/validate-and-publish.mjs --file /tmp/briefing.json --dry-run

   # Live publish to Vercel (/api/ingest -> Neon Postgres upsert -> on-demand cache revalidation)
   TREND_RADAR_URL="https://trend-radar.vercel.app" \
   INGEST_API_SECRET="your-secret" \
   node pipeline/validate-and-publish.mjs --file /tmp/briefing.json
   ```

## Payload Contract (`POST /api/ingest`)

- `publish`: `boolean` (default `false`; set `true` to publish immediately and trigger Next.js cache revalidation)
- `briefing`:
  - `slug`: lowercase kebab-case unique key (e.g. `2026-12-12-morning`)
  - `editionDate`: `YYYY-MM-DD`
  - `editionSlot`: `"morning" | "midday" | "evening" | "night" | "special"`
  - `title`: Korean editorial headline
  - `subtitle`: 1-2 sentence Korean deck
  - `executiveSummary`: 3-5 line Korean editorial overview
  - `keyTakeaways`: `string[]` (1..10 items)
  - `sourcesCovered` (optional): `string[]` (auto-derived from `items` if omitted)
- `items`: array (1..40) of trend items:
  - `slug`: unique lowercase kebab-case slug
  - `title`: Korean editorial title
  - `originalTitle` (optional): original source headline
  - `oneLiner`: concise 1-sentence Korean summary
  - `deepDive`: Markdown analysis (context, technical significance, practical takeaways)
  - `whyItMatters`: practical impact callout
  - `communityPulse` (optional): synthesis of GeekNews / HN / X / Threads reactions
  - `category`: `"ai-models" | "agents" | "dev-tools" | "infra" | "product" | "open-source" | "industry"`
  - `tags`: `string[]`
  - `importanceScore`: integer `1..100`
  - `signalStrength`: `"breaking" | "trending" | "notable" | "deep-read"`
  - `crossSourceCount` (optional): integer `1..10` (auto-derived from unique source platforms if omitted)
  - `primarySource`: `"geeknews" | "hackernews" | "x" | "threads" | "web"`
  - `primaryUrl`: valid `http(s)://` URL
  - `sources`: non-empty array of `{ platform, url, discussionUrl?, title?, author?, points?, comments?, excerpt? }`
- `run` (optional): `{ runKey, status, sourcesScanned, durationMs?, notes? }` for idempotent run telemetry.
