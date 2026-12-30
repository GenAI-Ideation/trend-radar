#!/usr/bin/env node
/**
 * Zero-dependency Trend Radar 3D cover uploader (Node 22+).
 *
 * Uploads rendered JPEG/WebP/PNG covers from batch_render.py manifest.json
 * to POST /api/media with per-item fault isolation and transient retry, then either:
 *   1) Patches --briefing <path/to/briefing.json> with coverImageUrl & coverAccentColor
 *      before validate-and-publish.mjs runs, OR
 *   2) Updates live articles directly via --patch-live (PATCH /api/trends/[slug]/cover)
 *      for zero-redeploy backfills.
 */

import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  MEDIA_MAX_BYTES,
  detectImageMagic,
  isValidCoverAccentColor,
  isValidMediaSlug,
} from "../src/lib/media-validation.mjs";

function parseArgs(argv) {
  const opts = {
    manifest: null,
    briefing: null,
    patchLive: false,
    dryRun: false,
    url: process.env.TREND_RADAR_URL?.trim() || null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--manifest" && argv[i + 1]) opts.manifest = argv[++i];
    else if (arg === "--briefing" && argv[i + 1]) opts.briefing = argv[++i];
    else if (arg === "--patch-live") opts.patchLive = true;
    else if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--url" && argv[i + 1]) opts.url = argv[++i];
  }
  return opts;
}

function isTransientStatus(status) {
  return status === 408 || status === 429 || status >= 500;
}

async function fetchWithRetry(fetchFn, url, init, maxAttempts = 2) {
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetchFn(url, init);
      if (attempt < maxAttempts && isTransientStatus(res.status)) {
        await res.arrayBuffer().catch(() => {});
        await new Promise((r) => setTimeout(r, 400 * attempt));
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
  }
  throw lastError ?? new Error(`Request failed: ${url}`);
}

/**
 * Core uploader logic (exported for unit tests).
 * One failed item never aborts subsequent items or prevents already-uploaded
 * covers from patching briefing.json.
 */
export async function processManifestUploads({
  manifest,
  briefingPath = null,
  patchLive = false,
  dryRun = false,
  baseUrl = "",
  secret = "",
  fetchFn = globalThis.fetch,
}) {
  const entries = Array.isArray(manifest?.items) ? manifest.items : [];
  const uploadedBySlug = new Map();
  let uploaded = 0;
  let patched = 0;
  let skipped = 0;
  let failed = 0;

  for (const entry of entries) {
    if (!entry?.ok || !entry.imagePath || !isValidMediaSlug(entry.slug)) {
      skipped += 1;
      continue;
    }

    try {
      const bytes = new Uint8Array(await fs.readFile(entry.imagePath));
      if (bytes.byteLength === 0 || bytes.byteLength > MEDIA_MAX_BYTES) {
        console.warn(
          `[upload-covers] Skipping ${entry.slug}: invalid size (${bytes.byteLength} bytes, cap ${MEDIA_MAX_BYTES})`
        );
        skipped += 1;
        continue;
      }
      const detected = detectImageMagic(bytes);
      if (!detected) {
        console.warn(
          `[upload-covers] Skipping ${entry.slug}: unsupported or corrupt image bytes`
        );
        skipped += 1;
        continue;
      }

      const accentColor = isValidCoverAccentColor(entry.accentColor)
        ? entry.accentColor.toUpperCase()
        : null;

      if (dryRun) {
        const mockUrl = `/api/media/${entry.slug}?v=00000000`;
        uploadedBySlug.set(entry.slug, {
          coverImageUrl: mockUrl,
          coverAccentColor: accentColor,
        });
        uploaded += 1;
        console.log(
          `[upload-covers:dry-run] ${entry.slug} (${detected}, ${(bytes.byteLength / 1024).toFixed(1)} KB) -> ${mockUrl}`
        );
        continue;
      }

      const uploadUrl = `${baseUrl}/api/media?slug=${encodeURIComponent(entry.slug)}`;
      const res = await fetchWithRetry(fetchFn, uploadUrl, {
        method: "POST",
        redirect: "error",
        headers: {
          Authorization: `Bearer ${secret}`,
          "Content-Type": detected,
        },
        body: bytes,
        signal: AbortSignal.timeout(30_000),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok || typeof json?.url !== "string") {
        console.error(
          `[upload-covers] Upload failed for ${entry.slug} (HTTP ${res.status}):`,
          json
        );
        failed += 1;
        continue;
      }

      uploadedBySlug.set(entry.slug, {
        coverImageUrl: json.url,
        coverAccentColor: accentColor,
      });
      uploaded += 1;
      console.log(
        `[upload-covers] Uploaded ${entry.slug} (${(bytes.byteLength / 1024).toFixed(1)} KB) -> ${json.url}`
      );

      if (patchLive) {
        const patchUrl = `${baseUrl}/api/trends/${encodeURIComponent(entry.slug)}/cover`;
        const patchRes = await fetchWithRetry(fetchFn, patchUrl, {
          method: "PATCH",
          redirect: "error",
          headers: {
            Authorization: `Bearer ${secret}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            coverImageUrl: json.url,
            ...(accentColor ? { coverAccentColor: accentColor } : {}),
          }),
          signal: AbortSignal.timeout(20_000),
        });
        const patchJson = await patchRes.json().catch(() => ({}));
        if (!patchRes.ok || !patchJson?.ok) {
          console.error(
            `[upload-covers] Live cover patch failed for ${entry.slug} (HTTP ${patchRes.status}):`,
            patchJson
          );
          failed += 1;
        } else {
          patched += 1;
          console.log(`[upload-covers] Patched live cover for ${entry.slug}`);
        }
      }
    } catch (err) {
      console.error(
        `[upload-covers] Error processing ${entry.slug}:`,
        err instanceof Error ? err.message : String(err)
      );
      failed += 1;
    }
  }

  let briefingPatched = 0;
  if (briefingPath && uploadedBySlug.size > 0) {
    const resolvedBriefing = path.resolve(briefingPath);
    const briefingDoc = JSON.parse(await fs.readFile(resolvedBriefing, "utf8"));
    if (Array.isArray(briefingDoc?.items)) {
      for (const item of briefingDoc.items) {
        const meta = uploadedBySlug.get(item.slug);
        if (!meta) continue;
        item.coverImageUrl = meta.coverImageUrl;
        if (meta.coverAccentColor) {
          item.coverAccentColor = meta.coverAccentColor;
        }
        briefingPatched += 1;
      }
      await fs.writeFile(
        resolvedBriefing,
        `${JSON.stringify(briefingDoc, null, 2)}\n`,
        "utf8"
      );
      console.log(
        `[upload-covers] Patched ${briefingPatched} items in ${resolvedBriefing}`
      );
    }
  }

  console.log(
    `[upload-covers] Summary: uploaded=${uploaded}, patched=${patchLive ? patched : briefingPatched}, skipped=${skipped}, failed=${failed}.`
  );
  return { uploaded, patched: patchLive ? patched : briefingPatched, skipped, failed };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.manifest) {
    console.error(
      "Usage: node pipeline/upload-covers.mjs --manifest <manifest.json> [--briefing <briefing.json>] [--patch-live] [--dry-run] [--url <baseUrl>]"
    );
    process.exit(1);
  }

  const manifestPath = path.resolve(opts.manifest);
  const manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  const baseUrl = (opts.url || "").replace(/\/+$/, "");
  const secret = process.env.INGEST_API_SECRET?.trim() || "";

  if (!opts.dryRun) {
    if (!baseUrl) {
      console.error("[upload-covers] TREND_RADAR_URL (or --url) is required.");
      process.exit(1);
    }
    if (!secret) {
      console.error("[upload-covers] INGEST_API_SECRET env var is required.");
      process.exit(1);
    }
  }

  const summary = await processManifestUploads({
    manifest,
    briefingPath: opts.briefing,
    patchLive: opts.patchLive,
    dryRun: opts.dryRun,
    baseUrl,
    secret,
  });

  if (summary.failed > 0 && summary.uploaded === 0) {
    process.exit(1);
  }
}

const isMain =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((err) => {
    console.error("[upload-covers] Fatal error:", err);
    process.exit(1);
  });
}
