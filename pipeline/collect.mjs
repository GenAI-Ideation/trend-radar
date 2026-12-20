#!/usr/bin/env node
/**
 * Trend Radar Local Candidate Collector (Zero external npm dependencies, Node 22+)
 *
 * Collects fresh candidates from:
 *  1. GeekNews RSS/Atom feed (https://news.hada.io/rss/news)
 *  2. Hacker News Firebase API (topstories + beststories)
 *  3. Hacker News Algolia Search API (recent stories with points > 50)
 *
 *  4. Verified community links from the local agent's public searches
 *
 * Deduplicates canonical URLs across sources and recent editions, flags overlap,
 * scores AI/tech relevance + community velocity, and outputs structured JSON.
 *
 * Usage:
 *   node pipeline/collect.mjs --out /tmp/candidates.json
 *   node pipeline/collect.mjs --limit 40
 */

import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { communitySearches, discussionChannel } from "../src/lib/communities.mjs";

const USER_AGENT =
  "TrendRadarCollector/1.0 (+https://github.com/GenAI-Ideation/trend-radar)";
const REQUEST_TIMEOUT_MS = 12_000;

const AI_TECH_KEYWORDS = [
  "ai",
  "llm",
  "agent",
  "agents",
  "claude",
  "openai",
  "gpt",
  "gemini",
  "anthropic",
  "deepmind",
  "mcp",
  "model",
  "models",
  "inference",
  "gpu",
  "cuda",
  "triton",
  "transformer",
  "reasoning",
  "coding",
  "cursor",
  "copilot",
  "rag",
  "embedding",
  "vector",
  "open source",
  "open-source",
  "opensource",
  "rust",
  "typescript",
  "next.js",
  "nextjs",
  "react",
  "python",
  "postgres",
  "postgresql",
  "sqlite",
  "kubernetes",
  "docker",
  "wasm",
  "webassembly",
  "compiler",
  "database",
  "distributed",
  "security",
  "benchmark",
  "vllm",
  "ollama",
  "llama",
  "qwen",
  "deepseek",
  "mistral",
  "vercel",
  "cloudflare",
  "에이전트",
  "모델",
  "인공지능",
  "오픈소스",
  "개발",
  "quantization",
  "diffusion",
  "workflow",
  "vram",
  "추론",
  "코딩",
  "인프라",
  "데이터베이스",
];

function parseArgs(argv) {
  const opts = {
    out: null,
    limit: 50,
    hnTopLimit: 35,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--site" && argv[i + 1]) {
      opts.site = argv[++i].replace(/\/+$/, "");
    } else if (arg === "--community-file" && argv[i + 1]) {
      opts.communityFile = argv[++i];
    } else if (arg === "--out" && argv[i + 1]) {
      opts.out = argv[++i];
    } else if (arg === "--limit" && argv[i + 1]) {
      opts.limit = Math.max(1, Math.min(200, Number(argv[++i]) || 50));
    } else if (arg === "--hn-limit" && argv[i + 1]) {
      opts.hnTopLimit = Math.max(5, Math.min(80, Number(argv[++i]) || 35));
    }
  }
  return opts;
}

function decodeHtmlEntities(str) {
  if (!str) return "";
  return str
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&apos;", "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number(num)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    );
}

function stripHtml(html) {
  if (!html) return "";
  return decodeHtmlEntities(
    html
      .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  );
}

function cleanTrackingUrl(rawUrl) {
  if (!rawUrl) return "";
  try {
    const url = new URL(rawUrl.trim());
    const dropParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "fbclid",
      "gclid",
    ];
    for (const p of dropParams) {
      url.searchParams.delete(p);
    }
    return url.toString();
  } catch {
    return rawUrl.trim();
  }
}

export function canonicalizeUrl(rawUrl) {
  if (!rawUrl) return "";
  try {
    const url = new URL(rawUrl.trim());
    url.hash = "";
    url.hostname = url.hostname.toLowerCase().replace(/^www\./, "");
    const dropParams = [
      "utm_source",
      "utm_medium",
      "utm_campaign",
      "utm_term",
      "utm_content",
      "ref",
      "source",
      "fbclid",
      "gclid",
    ];
    for (const p of dropParams) {
      url.searchParams.delete(p);
    }
    if (url.hostname === "reddit.com") {
      const id = url.pathname.match(/^\/r\/[^/]+\/comments\/([a-z0-9]+)/i)?.[1];
      if (id) return `reddit.com/comments/${id.toLowerCase()}`;
    }
    if (url.hostname === "arca.live") url.search = "";
    url.searchParams.sort();
    const pathname = url.pathname.replace(/\/+$/, "") || "/";
    const search = url.searchParams.toString();
    return `${url.hostname}${pathname}${search ? `?${search}` : ""}`;
  } catch {
    return rawUrl.trim().toLowerCase();
  }
}

function extractTagValue(block, tagName) {
  const regex = new RegExp(
    `<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`,
    "i"
  );
  const match = regex.exec(block);
  if (!match) return "";
  return match[1].replace(/^<!\[CDATA\[([\s\S]*?)\]\]>$/s, "$1").trim();
}

function extractLinkHref(block) {
  // Atom style: <link rel="alternate" href="..." /> or <link href="..." />
  const altMatch =
    /<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["'][^>]*>/i.exec(
      block
    ) ||
    /<link[^>]*href=["']([^"']+)["'][^>]*rel=["']alternate["'][^>]*>/i.exec(
      block
    );
  if (altMatch) return decodeHtmlEntities(altMatch[1].trim());

  const hrefMatch = /<link[^>]*href=["']([^"']+)["'][^>]*>/i.exec(block);
  if (hrefMatch) return decodeHtmlEntities(hrefMatch[1].trim());

  // RSS style: <link>https://...</link>
  const rssLink = extractTagValue(block, "link");
  return decodeHtmlEntities(rssLink);
}

function extractFirstExternalUrlFromHtml(html) {
  if (!html) return null;
  const decoded = decodeHtmlEntities(html);
  const hrefRegex = /href=["'](https?:\/\/[^"']+)["']/gi;
  let match;
  while ((match = hrefRegex.exec(decoded)) !== null) {
    const candidate = match[1];
    if (!candidate.includes("news.hada.io")) {
      return candidate;
    }
  }
  return null;
}

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.json();
}

async function fetchText(url) {
  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/atom+xml, application/rss+xml, application/xml, text/xml",
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  return res.text();
}

async function collectGeekNews() {
  const feedUrl = "https://news.hada.io/rss/news";
  const xml = await fetchText(feedUrl);
  const entries = [];

  const atomMatches = [...xml.matchAll(/<entry[\s\S]*?<\/entry>/gi)];
  const rssMatches =
    atomMatches.length === 0
      ? [...xml.matchAll(/<item[\s\S]*?<\/item>/gi)]
      : [];

  const blocks = atomMatches.length > 0 ? atomMatches : rssMatches;

  for (const m of blocks) {
    const block = m[0];
    const title = stripHtml(extractTagValue(block, "title"));
    const primaryLink = extractLinkHref(block);
    const idLink = decodeHtmlEntities(extractTagValue(block, "id"));
    const contentRaw =
      extractTagValue(block, "content") ||
      extractTagValue(block, "summary") ||
      extractTagValue(block, "description");
    const publishedRaw =
      extractTagValue(block, "published") ||
      extractTagValue(block, "updated") ||
      extractTagValue(block, "pubDate");
    const author =
      stripHtml(extractTagValue(block, "name")) ||
      stripHtml(extractTagValue(block, "author")) ||
      undefined;

    const discussionUrl = cleanTrackingUrl(
      primaryLink.includes("news.hada.io")
        ? primaryLink
        : idLink.includes("news.hada.io")
          ? idLink
          : primaryLink
    );

    const externalFromContent = extractFirstExternalUrlFromHtml(contentRaw);
    const articleUrl = cleanTrackingUrl(
      primaryLink && !primaryLink.includes("news.hada.io")
        ? primaryLink
        : externalFromContent || discussionUrl
    );

    if (!title || !articleUrl) continue;

    const excerpt = stripHtml(contentRaw).slice(0, 420);
    const publishedAt = publishedRaw ? new Date(publishedRaw).toISOString() : null;

    entries.push({
      platform: "geeknews",
      title,
      url: articleUrl,
      discussionUrl,
      author,
      excerpt,
      publishedAt:
        publishedAt && !publishedAt.startsWith("Invalid") ? publishedAt : null,
    });
  }

  return entries;
}

async function collectHackerNewsFirebase(limit) {
  const [topIds, bestIds] = await Promise.all([
    fetchJson("https://hacker-news.firebaseio.com/v0/topstories.json"),
    fetchJson("https://hacker-news.firebaseio.com/v0/beststories.json"),
  ]);

  const combinedIds = Array.from(
    new Set([...topIds.slice(0, limit), ...bestIds.slice(0, Math.ceil(limit * 0.6))])
  ).slice(0, limit + 10);

  const items = [];
  const batchSize = 10;
  for (let i = 0; i < combinedIds.length; i += batchSize) {
    const chunk = combinedIds.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      chunk.map((id) =>
        fetchJson(`https://hacker-news.firebaseio.com/v0/item/${id}.json`)
      )
    );
    for (const r of results) {
      if (r.status !== "fulfilled" || !r.value) continue;
      const story = r.value;
      if (story.type !== "story" || story.dead || story.deleted || !story.title) {
        continue;
      }
      const discussionUrl = `https://news.ycombinator.com/item?id=${story.id}`;
      items.push({
        platform: "hackernews",
        title: String(story.title).trim(),
        url: story.url || discussionUrl,
        discussionUrl,
        author: story.by || undefined,
        points: typeof story.score === "number" ? story.score : 0,
        comments: typeof story.descendants === "number" ? story.descendants : 0,
        publishedAt: story.time
          ? new Date(story.time * 1000).toISOString()
          : null,
      });
    }
  }

  return items;
}

async function collectHackerNewsAlgolia() {
  const url =
    "https://hn.algolia.com/api/v1/search_by_date?tags=story&numericFilters=points>50&hitsPerPage=35";
  const data = await fetchJson(url);
  const hits = Array.isArray(data?.hits) ? data.hits : [];

  return hits
    .filter((hit) => hit.title && hit.objectID)
    .map((hit) => {
      const discussionUrl = `https://news.ycombinator.com/item?id=${hit.objectID}`;
      return {
        platform: "hackernews",
        title: String(hit.title).trim(),
        url: hit.url || discussionUrl,
        discussionUrl,
        author: hit.author || undefined,
        points: typeof hit.points === "number" ? hit.points : 0,
        comments: typeof hit.num_comments === "number" ? hit.num_comments : 0,
        publishedAt: hit.created_at
          ? new Date(hit.created_at).toISOString()
          : null,
      };
    });
}

function computeRelevanceScore(candidate) {
  const haystack = `${candidate.title} ${candidate.excerpt ?? ""}`.toLowerCase();
  let keywordHits = 0;
  const matchedKeywords = [];

  for (const kw of AI_TECH_KEYWORDS) {
    if (haystack.includes(kw)) {
      keywordHits += 1;
      if (matchedKeywords.length < 6) matchedKeywords.push(kw);
    }
  }

  const maxPoints = Math.max(
    0,
    ...candidate.sources.map((s) => (typeof s.points === "number" ? s.points : 0))
  );
  const maxComments = Math.max(
    0,
    ...candidate.sources.map((s) =>
      typeof s.comments === "number" ? s.comments : 0
    )
  );

  const crossBoost = candidate.crossSourceCount >= 2 ? 32 : 0;
  const geeknewsBoost = candidate.platforms.includes("geeknews") ? 12 : 0;
  const engagementScore = Math.min(
    35,
    Math.round(Math.log10(maxPoints + 10) * 10 + Math.log10(maxComments + 10) * 6)
  );
  const keywordScore = Math.min(28, keywordHits * 7);

  const score = Math.min(
    100,
    25 + crossBoost + geeknewsBoost + engagementScore + keywordScore
  );

  return { score, matchedKeywords };
}

export function mergeCandidates(rawEntries) {
  const byCanonicalUrl = new Map();

  for (const entry of rawEntries) {
    const key = canonicalizeUrl(entry.url);
    if (!key) continue;

    const existing = byCanonicalUrl.get(key);
    if (!existing) {
      byCanonicalUrl.set(key, {
        canonicalUrl: key,
        primaryUrl: entry.url,
        title: entry.title,
        excerpt: entry.excerpt || "",
        publishedAt: entry.publishedAt,
        platforms: [entry.platform],
        sources: [
          {
            platform: entry.platform,
            url: entry.url,
            discussionUrl: entry.discussionUrl,
            title: entry.title,
            author: entry.author,
            points: entry.points,
            comments: entry.comments,
            excerpt: entry.excerpt,
          },
        ],
      });
    } else {
      // Avoid duplicating identical platform+discussionUrl
      const sameSource = existing.sources.find(
        (s) =>
          s.platform === entry.platform &&
          s.discussionUrl === entry.discussionUrl
      );
      if (sameSource) {
        if ((entry.points ?? 0) > (sameSource.points ?? 0)) {
          sameSource.points = entry.points;
        }
        if ((entry.comments ?? 0) > (sameSource.comments ?? 0)) {
          sameSource.comments = entry.comments;
        }
      } else {
        existing.sources.push({
          platform: entry.platform,
          url: entry.url,
          discussionUrl: entry.discussionUrl,
          title: entry.title,
          author: entry.author,
          points: entry.points,
          comments: entry.comments,
          excerpt: entry.excerpt,
        });
      }

      if (!existing.platforms.includes(entry.platform)) {
        existing.platforms.push(entry.platform);
      }
      if (entry.platform === "geeknews" && entry.excerpt && !existing.excerpt) {
        existing.excerpt = entry.excerpt;
      }
      if (
        entry.publishedAt &&
        (!existing.publishedAt || entry.publishedAt > existing.publishedAt)
      ) {
        existing.publishedAt = entry.publishedAt;
      }
    }
  }

  return Array.from(byCanonicalUrl.values()).map((candidate) => {
    const crossSourceCount = candidate.platforms.length;
    const primarySource = candidate.platforms.includes("geeknews")
      ? "geeknews"
      : candidate.platforms[0];
    const { score, matchedKeywords } = computeRelevanceScore({
      ...candidate,
      crossSourceCount,
    });

    return {
      ...candidate,
      primarySource,
      crossSourceCount,
      crossChannel: crossSourceCount >= 2,
      relevanceScore: score,
      matchedKeywords,
    };
  });
}

export function hourlyEdition(now) {
  const [editionDate, hour] = new Date(now.getTime() + 9 * 3600_000)
    .toISOString().slice(0, 13).split("T");
  return { editionDate, editionSlot: `h${hour}`, slug: `${editionDate}-h${hour}` };
}

export function communityEntries(posts) {
  if (!Array.isArray(posts)) throw new Error("Community file must be an array");
  return posts.map(({ platform, url, discussionUrl = url, title, publishedAt }) => {
    if (!discussionChannel(platform, discussionUrl) || !/^https?:$/.test(new URL(url).protocol) ||
        !title?.trim() || !publishedAt || !Number.isFinite(Date.parse(publishedAt))) {
      throw new Error("Expected a verified community URL, title and publication date");
    }
    return { platform, url, discussionUrl, title: title.trim(), publishedAt: new Date(publishedAt).toISOString() };
  });
}

export function removePublished(candidates, recent) {
  const seen = new Set(recent.flatMap((item) => [
    item.primaryUrl,
    ...item.sources.flatMap((source) => [source.url, source.discussionUrl]),
  ]).filter(Boolean).map(canonicalizeUrl));
  return candidates.filter((item) =>
    !seen.has(item.canonicalUrl) &&
    !item.sources.some((source) => seen.has(canonicalizeUrl(source.discussionUrl)))
  );
}

async function main() {
  const startedAt = Date.now();
  const opts = parseArgs(process.argv.slice(2));
  if (process.argv.includes("--searches")) {
    console.log(JSON.stringify(communitySearches, null, 2));
    return;
  }
  const errors = [];
  const community = opts.communityFile
    ? communityEntries(JSON.parse(await fs.readFile(opts.communityFile, "utf8")))
    : [];
  // An hourly publisher must be able to check for duplicates before proceeding.
  const recent = opts.site
    ? (await fetchJson(`${opts.site}/api/trends?limit=50&sort=recent`)).items
    : [];

  const [gnRes, hnFbRes, hnAlgoliaRes] = await Promise.allSettled([
    collectGeekNews(),
    collectHackerNewsFirebase(opts.hnTopLimit),
    collectHackerNewsAlgolia(),
  ]);

  const geeknews = gnRes.status === "fulfilled" ? gnRes.value : [];
  if (gnRes.status === "rejected") {
    errors.push({ source: "geeknews", message: String(gnRes.reason) });
  }

  const hnFirebase = hnFbRes.status === "fulfilled" ? hnFbRes.value : [];
  if (hnFbRes.status === "rejected") {
    errors.push({ source: "hn_firebase", message: String(hnFbRes.reason) });
  }

  const hnAlgolia =
    hnAlgoliaRes.status === "fulfilled" ? hnAlgoliaRes.value : [];
  if (hnAlgoliaRes.status === "rejected") {
    errors.push({ source: "hn_algolia", message: String(hnAlgoliaRes.reason) });
  }

  const candidates = mergeCandidates([...geeknews, ...hnFirebase, ...hnAlgolia, ...community]);
  const fresh = removePublished(candidates, recent);
  const merged = fresh
    .sort((a, b) => {
      if (b.crossSourceCount !== a.crossSourceCount) {
        return b.crossSourceCount - a.crossSourceCount;
      }
      return b.relevanceScore - a.relevanceScore;
    })
    .slice(0, opts.limit);

  const output = {
    collectedAt: new Date().toISOString(),
    edition: hourlyEdition(new Date(startedAt)),
    communitySearches,
    recentTopics: recent.map(({ title, briefingSlug }) => ({ title, briefingSlug })),
    durationMs: Date.now() - startedAt,
    counts: {
      geeknewsRaw: geeknews.length,
      hnFirebaseRaw: hnFirebase.length,
      hnAlgoliaRaw: hnAlgolia.length,
      communityRaw: community.length,
      alreadyPublished: candidates.length - fresh.length,
      deduplicatedTotal: merged.length,
      crossChannelOverlap: merged.filter((c) => c.crossChannel).length,
    },
    errors,
    candidates: merged,
  };

  const jsonText = JSON.stringify(output, null, 2);

  if (opts.out) {
    const resolved = path.resolve(opts.out);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    await fs.writeFile(resolved, jsonText, "utf8");
    console.error(
      `[collect] Saved ${merged.length} candidates (GeekNews=${geeknews.length}, HN-FB=${hnFirebase.length}, HN-Algolia=${hnAlgolia.length}, communities=${community.length}, seen=${output.counts.alreadyPublished}, overlap=${output.counts.crossChannelOverlap}) -> ${resolved} in ${output.durationMs}ms`
    );
  } else {
    process.stdout.write(`${jsonText}\n`);
  }

  if (candidates.length === 0) {
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((err) => {
    console.error("[collect] Fatal error:", err);
    process.exit(1);
  });
}
