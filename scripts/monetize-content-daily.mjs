#!/usr/bin/env node
/**
 * Daily automated OSMU content studio runner for TREND RADAR.
 *
 * Fetches latest published briefings from TREND RADAR's public API (or an offline
 * JSON fixture via --input), deterministically picks Top 1 issue with duplicate
 * protection, transforms it into a v4 monetize-kit ContentBrief, verifies 0 QA
 * warnings (`monetize content qa --strict`), builds all 4 OSMU outputs
 * (6x 2160x2700 Retina PNGs, captions, SEO/Naver blog + SVG diagram, newsletter),
 * and writes an operator-ready `delivery-summary.md`.
 *
 * NOTE: Developer/automation CLI script only. Next.js production builds (`npm run build`)
 * never import or depend on local `monetize-kit`.
 *
 * Usage:
 *   npm run monetize:content:daily
 *   npm run monetize:content:daily -- --dry-run
 *   npm run monetize:content:daily -- --no-render --force
 *   npm run monetize:content:daily -- --slug <slug> --force
 *   npm run monetize:content:daily -- --input ./fixture.json --no-render
 */

import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_BASE_URL,
  buildContentBriefFromTrend,
  buildDeliverySummaryMarkdown,
  fetchTrendItemsFromPublicApi,
  getKstDateString,
  loadPublishedHistory,
  loadTrendItemsFromFile,
  recordPublishedHistory,
  selectTopTrendItem,
} from "./lib/monetize-content-helpers.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");
const defaultKitDir = "/Users/minyounglee/projects/monetize-kit";

function parseArgs(argv) {
  const flags = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token || !token.startsWith("--")) continue;
    const stripped = token.slice(2);
    const eqIdx = stripped.indexOf("=");
    if (eqIdx !== -1) {
      flags[stripped.slice(0, eqIdx)] = stripped.slice(eqIdx + 1);
    } else {
      const next = argv[i + 1];
      if (next && !next.startsWith("--")) {
        flags[stripped] = next;
        i += 1;
      } else {
        flags[stripped] = true;
      }
    }
  }
  return flags;
}

function getStringFlag(flags, key) {
  return typeof flags[key] === "string" ? flags[key] : undefined;
}

function printHelp() {
  console.log(`TREND RADAR Daily Content Studio Automation

Usage:
  node scripts/monetize-content-daily.mjs [options]

Options:
  --input <json>          Use offline JSON file instead of fetching live API
  --slug <slug>           Target a specific trend issue slug
  --force                 Allow re-generating an issue already in .published-history.json
  --no-render             Skip headless Chrome 2160x2700 PNG rendering (HTML/MD/SVG only)
  --dry-run               Select issue, generate brief, run strict QA in temp dir, write nothing
  --monetize-kit <path>   Path to monetize-kit repo (default: $MONETIZE_KIT_DIR or ${defaultKitDir})
  --config <path>         Path to monetize.config.json (default: ./monetize.config.json)
  --base-url <url>        Base URL of TREND RADAR public API/web (default from monetize.config.json)
  --out-dir <dir>         Base output directory (default: generated/daily-content)
  --history-file <path>   Published history JSON path (default: <out-dir>/.published-history.json)
  --date <YYYY-MM-DD>     Override run date prefix (default: KST today)
  --limit <number>        Number of recent issues to fetch from API (default: 24)
  --help                  Show this help message
`);
}

function ensureKitCli(kitDir) {
  const resolvedKit = path.resolve(kitDir);
  if (!fs.existsSync(resolvedKit)) {
    throw new Error(
      `monetize-kit directory not found at ${resolvedKit}.\n` +
        "Pass --monetize-kit <path> or set MONETIZE_KIT_DIR=/path/to/monetize-kit."
    );
  }
  const cliBinPath = path.join(resolvedKit, "packages/cli/dist/bin.js");
  if (!fs.existsSync(cliBinPath)) {
    console.log(`[monetize:content:daily] Building monetize-kit CLI in ${resolvedKit}...`);
    execFileSync("npm", ["run", "build"], { cwd: resolvedKit, stdio: "inherit" });
  }
  if (!fs.existsSync(cliBinPath)) {
    throw new Error(`Expected monetize-kit CLI binary at ${cliBinPath}.`);
  }
  return cliBinPath;
}

function runKitCli(cliBinPath, args, { captureJson = false } = {}) {
  const result = spawnSync(process.execPath, [cliBinPath, ...args], {
    cwd: repoRoot,
    encoding: "utf8",
    stdio: captureJson ? ["ignore", "pipe", "pipe"] : "inherit",
  });

  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    const details = captureJson
      ? [result.stdout, result.stderr].filter(Boolean).join("\n").trim()
      : `exit code ${result.status}`;
    throw new Error(`monetize-kit CLI failed (${args.join(" ")}):\n${details}`);
  }
  if (captureJson) {
    return JSON.parse(result.stdout);
  }
  return null;
}

function resolveOutputFolderName(runDate, slug) {
  const safeSlug = String(slug || "brief")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (safeSlug.startsWith(`${runDate}-`)) {
    return safeSlug;
  }
  return `${runDate}-${safeSlug}`;
}

async function main() {
  const flags = parseArgs(process.argv.slice(2));
  if (flags.help || flags.h) {
    printHelp();
    return;
  }

  const configPath = path.resolve(getStringFlag(flags, "config") || path.join(repoRoot, "monetize.config.json"));
  if (!fs.existsSync(configPath)) {
    throw new Error(`Missing monetize.config.json at ${configPath}`);
  }
  const config = JSON.parse(fs.readFileSync(configPath, "utf8"));

  const kitDir = getStringFlag(flags, "monetize-kit") || process.env.MONETIZE_KIT_DIR || defaultKitDir;
  const cliBinPath = ensureKitCli(kitDir);

  const baseUrl = (
    getStringFlag(flags, "base-url") ||
    config?.app?.webUrl ||
    config?.content?.ctaUrl ||
    DEFAULT_BASE_URL
  ).replace(/\/+$/, "");

  const outBaseDir = path.resolve(
    getStringFlag(flags, "out-dir") || path.join(repoRoot, "generated/daily-content")
  );
  const historyPath = path.resolve(
    getStringFlag(flags, "history-file") || path.join(outBaseDir, ".published-history.json")
  );

  const inputPath = getStringFlag(flags, "input");
  const targetSlug = getStringFlag(flags, "slug");
  const force = Boolean(flags.force);
  const noRender = Boolean(flags["no-render"]);
  const dryRun = Boolean(flags["dry-run"]);
  const runDate = getStringFlag(flags, "date") || getKstDateString();
  const limit = Math.max(1, Math.min(50, Number(getStringFlag(flags, "limit")) || 24));

  // 1. Load trend items (offline JSON or public live API)
  let items;
  let dataSource;
  if (inputPath) {
    items = loadTrendItemsFromFile(inputPath);
    dataSource = `file:${path.resolve(inputPath)}`;
  } else {
    const fetched = await fetchTrendItemsFromPublicApi({
      baseUrl,
      limit,
      slug: targetSlug,
    });
    items = fetched.items;
    dataSource = fetched.source;
  }

  // 2. Select Top 1 issue with duplicate history protection
  const history = loadPublishedHistory(historyPath);
  const historySlugs = new Set(history.entries.map((entry) => entry.slug));
  const selection = selectTopTrendItem(items, {
    slug: targetSlug,
    historySlugs,
    force,
  });

  const { selected, score } = selection;
  console.log(
    `[monetize:content:daily] Selected Top 1 issue: "${selected.title}" (${selected.slug})`
  );
  console.log(
    `[monetize:content:daily] Score: ${score.totalScore}/100 (practicality ${score.practicality}/35, buzz ${score.buzz}/35, evidence ${score.evidenceDensity}/30; skipped ${selection.skippedCount} previously published)`
  );

  // 3. Transform into v4 ContentBrief
  const brief = buildContentBriefFromTrend(selected, config, { baseUrl, score });

  const folderName = resolveOutputFolderName(runDate, selected.slug);
  const outputDir = path.join(outBaseDir, folderName);

  // 4. Dry-run mode: validate via strict QA in temp dir and exit cleanly
  if (dryRun) {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "trend-radar-brief-"));
    const tmpBriefPath = path.join(tmpDir, "brief.json");
    try {
      fs.writeFileSync(tmpBriefPath, `${JSON.stringify(brief, null, 2)}\n`, "utf8");
      const qaResult = runKitCli(
        cliBinPath,
        ["content", "qa", "--brief", tmpBriefPath, "--strict", "--json"],
        { captureJson: true }
      );
      const summary = qaResult?.report?.summary || { errors: 0, warnings: 0 };
      console.log(
        `[monetize:content:daily] [DRY-RUN] QA strict PASSED (${summary.errors} errors, ${summary.warnings} warnings).`
      );
      console.log(`[monetize:content:daily] [DRY-RUN] Planned output directory: ${outputDir}`);
      for (const stat of qaResult?.report?.slideWordStats || []) {
        console.log(`  - ${stat.slide}: ${stat.wordCount} words (limit ${stat.limit})`);
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
    return;
  }

  // 5. Write brief.json & run strict QA
  fs.mkdirSync(outputDir, { recursive: true });
  const briefPath = path.join(outputDir, "brief.json");
  fs.writeFileSync(briefPath, `${JSON.stringify(brief, null, 2)}\n`, "utf8");

  console.log(`[monetize:content:daily] Running monetize content qa --strict...`);
  const qaResult = runKitCli(
    cliBinPath,
    ["content", "qa", "--brief", briefPath, "--strict", "--json"],
    { captureJson: true }
  );
  const qaSummary = qaResult?.report?.summary || { errors: 0, warnings: 0 };
  console.log(
    `[monetize:content:daily] QA strict PASSED (${qaSummary.errors} errors, ${qaSummary.warnings} warnings).`
  );

  // 6. Build full OSMU pack via monetize-kit CLI
  const buildArgs = [
    "content",
    "build",
    "--brief",
    briefPath,
    "--config",
    configPath,
    "--out",
    outputDir,
    "--strict",
  ];
  if (noRender) {
    buildArgs.push("--no-render");
  }

  console.log(`[monetize:content:daily] Building OSMU content pack into ${outputDir}...`);
  runKitCli(cliBinPath, buildArgs);

  const renderedPngs =
    !noRender &&
    [1, 2, 3, 4, 5, 6].every((num) =>
      fs.existsSync(path.join(outputDir, "cardnews", `slide-0${num}.png`))
    );

  // 7. Write delivery-summary.md
  const summaryPath = path.join(outputDir, "delivery-summary.md");
  const summaryMd = buildDeliverySummaryMarkdown({
    item: selected,
    brief,
    score,
    runDate,
    outputDir,
    repoRoot,
    qaSummary,
    renderedPngs,
    dataSource,
    baseUrl,
  });
  fs.writeFileSync(summaryPath, summaryMd, "utf8");

  // 8. Record in .published-history.json
  recordPublishedHistory(historyPath, {
    slug: selected.slug,
    briefId: brief.id,
    title: selected.title,
    runDate,
    outputDir: path.relative(repoRoot, outputDir) || outputDir,
    score: score.totalScore,
    generatedAt: new Date().toISOString(),
  });

  console.log(`[monetize:content:daily] Delivery summary written to ${summaryPath}`);
  console.log(`[monetize:content:daily] Recorded "${selected.slug}" in ${historyPath}`);
}

main().catch((error) => {
  console.error(
    `[monetize:content:daily] Error: ${error instanceof Error ? error.message : String(error)}`
  );
  process.exit(1);
});
