#!/usr/bin/env node
/**
 * Trend Radar Briefing Validator & Publisher (Zero external npm dependencies, Node 22+)
 *
 * Validates a curated briefing JSON file against the exact /api/ingest contract
 * and either prints a dry-run summary table or publishes to TREND_RADAR_URL/api/ingest.
 *
 * Usage:
 *   node pipeline/validate-and-publish.mjs --file pipeline/sample-briefing.json --dry-run
 *   TREND_RADAR_URL=https://trend-radar.vercel.app INGEST_API_SECRET=... \
 *     node pipeline/validate-and-publish.mjs --file /tmp/briefing.json
 */

import fs from "node:fs/promises";
import path from "node:path";

const VALID_SLOTS = new Set(["morning", "midday", "evening", "night", "special"]);
const VALID_CATEGORIES = new Set([
  "ai-models",
  "agents",
  "dev-tools",
  "infra",
  "product",
  "open-source",
  "industry",
]);
const VALID_SIGNALS = new Set(["breaking", "trending", "notable", "deep-read"]);
const VALID_PLATFORMS = new Set(["geeknews", "hackernews", "x", "threads", "web"]);
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseArgs(argv) {
  const opts = {
    file: null,
    dryRun: false,
    url: process.env.TREND_RADAR_URL?.trim() || null,
    forceDraft: false,
    forcePublish: false,
    skipWarm: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--file" && argv[i + 1]) {
      opts.file = argv[++i];
    } else if (arg === "--dry-run") {
      opts.dryRun = true;
    } else if (arg === "--url" && argv[i + 1]) {
      opts.url = argv[++i];
    } else if (arg === "--draft") {
      opts.forceDraft = true;
    } else if (arg === "--publish") {
      opts.forcePublish = true;
    } else if (arg === "--no-warm") {
      opts.skipWarm = true;
    }
  }
  return opts;
}

function isValidHttpUrl(val) {
  if (typeof val !== "string") return false;
  try {
    const u = new URL(val.trim());
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

function validatePayload(payload) {
  const errors = [];

  if (!payload || typeof payload !== "object") {
    return ["Root payload must be a JSON object."];
  }

  if (payload.publish !== undefined && typeof payload.publish !== "boolean") {
    errors.push("publish must be a boolean.");
  }

  const b = payload.briefing;
  if (!b || typeof b !== "object") {
    errors.push("briefing object is required.");
  } else {
    if (typeof b.slug !== "string" || !SLUG_REGEX.test(b.slug)) {
      errors.push("briefing.slug must be lowercase kebab-case (e.g. 2026-12-12-morning).");
    }
    if (typeof b.editionDate !== "string" || !DATE_REGEX.test(b.editionDate)) {
      errors.push("briefing.editionDate must be YYYY-MM-DD.");
    }
    if (!VALID_SLOTS.has(b.editionSlot)) {
      errors.push(
        `briefing.editionSlot must be one of: ${Array.from(VALID_SLOTS).join(", ")}`
      );
    }
    if (typeof b.title !== "string" || b.title.trim().length < 4) {
      errors.push("briefing.title must be a non-empty string (min 4 chars).");
    }
    if (typeof b.subtitle !== "string" || b.subtitle.trim().length < 8) {
      errors.push("briefing.subtitle must be a non-empty string (min 8 chars).");
    }
    if (
      typeof b.executiveSummary !== "string" ||
      b.executiveSummary.trim().length < 20
    ) {
      errors.push(
        "briefing.executiveSummary must be at least 20 characters."
      );
    }
    if (
      !Array.isArray(b.keyTakeaways) ||
      b.keyTakeaways.length === 0 ||
      b.keyTakeaways.some((t) => typeof t !== "string" || t.trim().length < 4)
    ) {
      errors.push(
        "briefing.keyTakeaways must be a non-empty array of strings (min 4 chars each)."
      );
    }
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    errors.push("items must be a non-empty array (1..40 items).");
  } else {
    if (payload.items.length > 40) {
      errors.push("items cannot exceed 40 entries per briefing.");
    }
    const seenSlugs = new Set();

    payload.items.forEach((item, idx) => {
      const prefix = `items[${idx}]`;
      if (!item || typeof item !== "object") {
        errors.push(`${prefix} must be an object.`);
        return;
      }
      if (typeof item.slug !== "string" || !SLUG_REGEX.test(item.slug)) {
        errors.push(`${prefix}.slug must be lowercase kebab-case.`);
      } else if (seenSlugs.has(item.slug)) {
        errors.push(`${prefix}.slug is duplicated: "${item.slug}".`);
      } else {
        seenSlugs.add(item.slug);
      }

      if (typeof item.title !== "string" || item.title.trim().length < 4) {
        errors.push(`${prefix}.title is required (min 4 chars).`);
      }
      if (typeof item.oneLiner !== "string" || item.oneLiner.trim().length < 10) {
        errors.push(`${prefix}.oneLiner is required (min 10 chars).`);
      }
      if (typeof item.deepDive !== "string" || item.deepDive.trim().length < 40) {
        errors.push(`${prefix}.deepDive is required (min 40 chars Markdown).`);
      }
      if (
        typeof item.whyItMatters !== "string" ||
        item.whyItMatters.trim().length < 10
      ) {
        errors.push(`${prefix}.whyItMatters is required (min 10 chars).`);
      }
      if (!VALID_CATEGORIES.has(item.category)) {
        errors.push(
          `${prefix}.category "${item.category}" is invalid. Allowed: ${Array.from(VALID_CATEGORIES).join(", ")}`
        );
      }
      if (
        item.signalStrength !== undefined &&
        !VALID_SIGNALS.has(item.signalStrength)
      ) {
        errors.push(
          `${prefix}.signalStrength "${item.signalStrength}" is invalid.`
        );
      }
      if (
        item.importanceScore !== undefined &&
        (!Number.isInteger(item.importanceScore) ||
          item.importanceScore < 1 ||
          item.importanceScore > 100)
      ) {
        errors.push(`${prefix}.importanceScore must be an integer 1..100.`);
      }
      if (!VALID_PLATFORMS.has(item.primarySource)) {
        errors.push(`${prefix}.primarySource "${item.primarySource}" is invalid.`);
      }
      if (!isValidHttpUrl(item.primaryUrl)) {
        errors.push(`${prefix}.primaryUrl must be a valid http(s) URL.`);
      }
      if (!Array.isArray(item.sources) || item.sources.length === 0) {
        errors.push(`${prefix}.sources must be a non-empty array.`);
      } else {
        item.sources.forEach((src, sIdx) => {
          const sp = `${prefix}.sources[${sIdx}]`;
          if (!src || typeof src !== "object") {
            errors.push(`${sp} must be an object.`);
            return;
          }
          if (!VALID_PLATFORMS.has(src.platform)) {
            errors.push(`${sp}.platform "${src.platform}" is invalid.`);
          }
          if (!isValidHttpUrl(src.url)) {
            errors.push(`${sp}.url must be a valid http(s) URL.`);
          }
          if (
            src.discussionUrl !== undefined &&
            !isValidHttpUrl(src.discussionUrl)
          ) {
            errors.push(`${sp}.discussionUrl must be a valid http(s) URL.`);
          }
        });
      }
    });
  }

  return errors;
}

function printSummaryTable(payload) {
  const { briefing, items, publish } = payload;
  console.log("\n=== Trend Radar Briefing Validation Passed ===");
  console.log(`Edition : ${briefing.slug} (${briefing.editionDate} · ${briefing.editionSlot})`);
  console.log(`Title   : ${briefing.title}`);
  console.log(`Mode    : ${publish ? "PUBLISH (live)" : "DRAFT"}`);
  console.log(`Items   : ${items.length}\n`);

  const rows = items.map((item, i) => ({
    "#": i + 1,
    Score: item.importanceScore ?? 70,
    Signal: item.signalStrength ?? "notable",
    Category: item.category,
    Source: item.primarySource,
    Cross:
      item.crossSourceCount ??
      new Set([item.primarySource, ...item.sources.map((s) => s.platform)]).size,
    Title: item.title.slice(0, 44),
  }));
  console.table(rows);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.file) {
    console.error(
      "Usage: node pipeline/validate-and-publish.mjs --file <path.json> [--dry-run] [--url <baseUrl>]"
    );
    process.exit(1);
  }

  const filePath = path.resolve(opts.file);
  const raw = await fs.readFile(filePath, "utf8");
  let payload;
  try {
    payload = JSON.parse(raw);
  } catch (err) {
    console.error(`[validate] Invalid JSON in ${filePath}: ${err.message}`);
    process.exit(1);
  }

  if (opts.forceDraft) payload.publish = false;
  if (opts.forcePublish) payload.publish = true;

  const errors = validatePayload(payload);
  if (errors.length > 0) {
    console.error(`[validate] Validation failed with ${errors.length} error(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  printSummaryTable(payload);

  if (opts.dryRun) {
    console.log("[dry-run] Validation succeeded. Skipping API upload.");
    return;
  }

  const baseUrl = (opts.url || "").replace(/\/+$/, "");
  const secret = process.env.INGEST_API_SECRET?.trim();

  if (!baseUrl) {
    console.error(
      "[publish] TREND_RADAR_URL (or --url) is required when not using --dry-run."
    );
    process.exit(1);
  }
  if (!secret) {
    console.error(
      "[publish] INGEST_API_SECRET environment variable is required when not using --dry-run."
    );
    process.exit(1);
  }

  const endpoint = `${baseUrl}/api/ingest`;
  console.log(`[publish] Posting to ${endpoint} ...`);

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${secret}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(30_000),
  });

  const bodyText = await res.text();
  let parsedBody;
  try {
    parsedBody = JSON.parse(bodyText);
  } catch {
    parsedBody = { raw: bodyText };
  }

  if (!res.ok) {
    console.error(`[publish] Failed (HTTP ${res.status}):`, parsedBody);
    process.exit(1);
  }

  console.log("[publish] Success:", JSON.stringify(parsedBody, null, 2));

  if (payload.publish && !opts.skipWarm) {
    await warmEdgeCache(baseUrl, payload);
  }
}

async function warmEdgeCache(baseUrl, payload) {
  const topTrendPaths = [...payload.items]
    .sort((a, b) => (b.importanceScore ?? 70) - (a.importanceScore ?? 70))
    .slice(0, 3)
    .map((item) => `/trends/${item.slug}`);

  const paths = [
    "/",
    `/briefings/${payload.briefing.slug}`,
    "/archive",
    "/rss.xml",
    ...topTrendPaths,
  ];

  async function fetchOnce(routePath) {
    const started = performance.now();
    try {
      const res = await fetch(`${baseUrl}${routePath}`, {
        headers: {
          "user-agent": "trend-radar-local-warmer/1.0",
        },
        signal: AbortSignal.timeout(20_000),
      });
      await res.arrayBuffer();
      const cacheStatus = res.headers.get("x-vercel-cache") || "unknown";
      const elapsedMs = Math.round(performance.now() - started);
      return { routePath, status: res.status, cacheStatus, elapsedMs };
    } catch (err) {
      return {
        routePath,
        status: 0,
        cacheStatus: "error",
        elapsedMs: Math.round(performance.now() - started),
        error: err.message,
      };
    }
  }

  console.log(`[warm] Warming ${paths.length} routes at ${baseUrl} ...`);
  // Pass 1: triggers ISR regeneration (if server after() hasn't finished yet) and fills regional edge
  const pass1 = await Promise.all(paths.map(fetchOnce));
  for (const r of pass1) {
    console.log(
      `[warm:1] ${r.routePath} -> HTTP ${r.status} (${r.cacheStatus}, ${r.elapsedMs}ms)${r.error ? ` ${r.error}` : ""}`
    );
  }

  // Pass 2: ensure key entry routes are locked as regional CDN HIT (e.g. Seoul icn1 PoP)
  const retryPaths = pass1
    .filter((r) => (r.routePath === "/" || r.routePath.startsWith("/briefings/")) && r.cacheStatus !== "HIT")
    .map((r) => r.routePath);

  if (retryPaths.length > 0) {
    const pass2 = await Promise.all(retryPaths.map(fetchOnce));
    for (const r of pass2) {
      console.log(
        `[warm:2] ${r.routePath} -> HTTP ${r.status} (${r.cacheStatus}, ${r.elapsedMs}ms)${r.error ? ` ${r.error}` : ""}`
      );
    }
  }
}

main().catch((err) => {
  console.error("[publish] Fatal error:", err);
  process.exit(1);
});
