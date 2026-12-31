# Trend Radar Local Agent Pipeline

The existing Orca job runs at the top of each hour in Asia/Seoul. See [the hourly editorial procedure](HOURLY.md). Use Node.js 22+ and install the project's dependencies with `npm ci`. Collection and article reading use built-in modules. The CLI and API share the same Zod publishing schemas.

## End-to-End Local Curation Workflow

1. **Review technical discussions and collect candidates**. Use `node pipeline/collect.mjs --searches` for the public search targets on Reddit (LocalLLaMA, StableDiffusion, MachineLearning) and Arca Live (AI 그림, AI 채팅). Check the original post and place only verified links in a JSON array as shown in [HOURLY.md](HOURLY.md). Exclude unavailable sources. Do not scrape or bypass restrictions. Then run
   ```bash
   node pipeline/collect.mjs --site "$TREND_RADAR_URL" --community-file /tmp/community.json --out /tmp/trend-candidates.json --limit 150
   ```
   - Fetches GeekNews RSS/Atom (`https://news.hada.io/rss/news`).
   - Fetches Hacker News top + best stories (Firebase API) and recent high-score stories (`points > 50` via Algolia HN API).
   - Both flags are optional for standalone collection. `--community-file` merges reviewed discussions into the same pool, counting one platform per network. `--site` excludes canonical URLs and discussion links found in the 50 most recent items and returns their titles for editorial comparison. Review related stories even when URLs differ.
   - If nothing new is verified, leave the last edition in place and still check the lab.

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
   node --env-file="$HOME/.config/trend-radar/env" pipeline/validate-and-publish.mjs --file /tmp/briefing.json
   ```

## Payload Contract (`POST /api/ingest`)

- `publish`: `boolean` (default `false`; set `true` to publish immediately and trigger Next.js cache revalidation)
- `briefing`:
  - `slug`: `YYYY-MM-DD-hHH` for an hourly edition (e.g. `2026-12-20-h09`). Every item slug must start with this key plus `-`. A second publish of that hour returns 409.
  - `editionDate`: `YYYY-MM-DD`
  - `editionSlot`: `h00` through `h23` in KST. Historical `morning`, `midday`, `evening`, `night` and `special` remain supported.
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
  - `communityPulse` (optional): synthesis of verified community reactions
  - `category`: `"ai-models" | "agents" | "dev-tools" | "infra" | "product" | "open-source" | "industry"`
  - `tags`: `string[]`
  - `importanceScore`: integer `1..100`
  - `signalStrength`: `"breaking" | "trending" | "notable" | "deep-read"`
  - `crossSourceCount` (optional): integer `1..10` (auto-derived from unique source platforms if omitted)
  - `primarySource`: `"geeknews" | "hackernews" | "reddit" | "arcalive" | "x" | "threads" | "web"`
  - Reddit and Arca Live sources require a direct HTTPS discussion URL on a monitored channel, in `discussionUrl` or `url`. Use `arcalive` for both Arca Live boards.
  - `primaryUrl`: valid `http(s)://` URL
  - `sources`: non-empty array of `{ platform, url, discussionUrl?, title?, author?, points?, comments?, excerpt? }`
  - `coverKicker` (optional, nullable): single-line Korean cover eyebrow/context tag (2..36 chars, recommended 10..22 chars, no backticks or control/invisible chars, non-overlapping with `coverHeadline`). Rendered verbatim when provided; pass `null` on re-ingest to explicitly clear.
  - `coverHeadline` (optional, nullable): intuitive 1–2 line Korean cover headline separated by `\n` (4..41 chars total, each line `<= 20` chars, recommended 8..15 chars/line, no backticks or control/invisible chars, 100% factual fidelity to `title`). Rendered verbatim when provided; pass `null` on re-ingest to explicitly clear.
  - `coverImageUrl` (optional): same-origin `/api/media/<slug>?v=<hash>` path
  - `coverAccentColor` (optional): 6-digit hex accent (`#RRGGBB`)
- `run` (optional): `{ runKey, status, sourcesScanned, durationMs?, notes? }` for idempotent run telemetry.

## Independent experiment updates

`POST /api/lab` uses the same bearer secret. Only published stories in published editions are eligible. One report per story, with a stable link at `/lab?trend=<trendSlug>`. See [sample-experiment.json](sample-experiment.json).

```sh
node pipeline/validate-and-publish.mjs --lab --file pipeline/sample-experiment.json --dry-run
node --env-file="$HOME/.config/trend-radar/env" pipeline/validate-and-publish.mjs --lab --file "$WORK/lab.json"
```

- Submit `{ trendSlug, revision, experiment }`. Use revision 0 for a new idea. For updates, read `GET /api/lab?trend=<trendSlug>` and pass the current revision. A stale write or reopening a completed report returns 409. Never republish the parent edition for lab updates.
- Each experiment includes `status`, `title`, `hypothesis`, `method` (one to eight steps), `criterion`. The `idea` status has no results. Both `running` and `blocked` require `progress`.
- For `completed`, remove `progress`, supply `result`, `limitations`, and a `verdict` of `supported`, `refuted` or `inconclusive`. Include actual conditions and sample size. Optional `comparison` is `{ metric, unit, baseline: { label, value }, variant: { label, value } }` using nonnegative numbers in the same unit. Optional `codeUrl` links to a script under this repo's `pipeline/experiments/`. No API executes code.
- `GET /api/lab?status=running&page=1` lists active experiments (12 per page, `hasMore` for the next page). Use the same endpoint to verify stored results. Only the experiment is updated. `GET /api/trends?source=reddit` also matches secondary sources.
- Reproduce the local JSX context experiment from the repository root with `node pipeline/experiments/jsx-context.mjs` (Git history through 7f295e3 required). Reproduce the numerical tile-boundary experiment with `node pipeline/experiments/tile-boundary.mjs`. Run regression tests with `node --test pipeline/*.test.mjs`.
