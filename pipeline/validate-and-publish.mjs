#!/usr/bin/env node
/**
 * Trend Radar briefing and lab publisher (Node 22+, uses the app’s Zod schemas)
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

import { ingestPayloadSchema, labPayloadSchema } from "../src/lib/publish-schema.mjs";

function parseArgs(argv) {
  const opts = {
    file: null,
    lab: false,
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
    } else if (arg === "--lab") {
      opts.lab = true;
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
    Cover: item.coverImageUrl ? "3D" : "-",
    Kicker: item.coverKicker ?? "(auto)",
    Headline: item.coverHeadline ? item.coverHeadline.replace(/\n/g, " / ") : "(auto)",
    Title: item.title.slice(0, 44),
  }));
  console.table(rows);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.file) {
    console.error(
      "Usage: node pipeline/validate-and-publish.mjs --file <path.json> [--lab] [--dry-run] [--url <baseUrl>]"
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

  const parsed = (opts.lab ? labPayloadSchema : ingestPayloadSchema).safeParse(payload);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      console.error(`[validate] ${issue.path.join(".")}: ${issue.message}`);
    }
    process.exit(1);
  }
  payload = parsed.data;

  if (opts.lab) {
    console.log(`[lab] ${payload.trendSlug} · ${payload.experiment.status} · ${payload.experiment.title}`);
  } else {
    printSummaryTable(payload);
  }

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

  const endpoint = `${baseUrl}/api/${opts.lab ? "lab" : "ingest"}`;
  console.log(`[publish] Posting to ${endpoint} ...`);

  const res = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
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
